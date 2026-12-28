import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
const require = createRequire(import.meta.url);
const bundled = JSON.parse(await readFile("src/data/signals.json", "utf8"));
const env = { NODE_ENV: "development", ADMIN_PASSWORD: "test-only" };
const directory = await mkdtemp(join(tmpdir(), "admin-tests-"));
const modules = {};
const jar = new Map();
const cookies = {
  set: (key, value, options) => jar.set(key, { value, options }),
  get: (key) => jar.get(key),
};
const defaults = JSON.parse(await readFile("src/data/siteConfig.json", "utf8"));
const files = new Map();
class NotFound extends Error {}
class Conflict extends Error {}
let count = 0;
const blob = {
  BlobNotFoundError: NotFound,
  BlobPreconditionFailedError: Conflict,
  async head(path) {
    if (!files.has(path)) throw new NotFound();
    return files.get(path);
  },
  async put(path, content, opts) {
    assert.equal(opts.access, "public");
    if (opts.addRandomSuffix) path = path.replace(".webp", "-mock.webp");
    if (files.has(path)) {
      assert(opts.allowOverwrite);
      if (opts.ifMatch !== files.get(path).etag) throw new Conflict();
    }
    const file = {
      url: "https://test.public.blob.vercel-storage.com/" + path,
      etag: String(++count),
      content,
    };
    files.set(path, file);
    return file;
  },
};
const remote = new Map(
  [
    ["signals.json", bundled],
    ["siteConfig.json", defaults],
  ].map(([key, value]) => [
    key,
    {
      content: Buffer.from(JSON.stringify(value)).toString("base64"),
      sha: "old",
    },
  ]),
);
function fetchMock(url, init) {
  if (new URL(url).hostname === "api.github.com") {
    const key = new URL(url).pathname.split("/").at(-1);
    if (init.method === "GET") return Response.json(remote.get(key));
    const body = JSON.parse(init.body);
    assert.equal(body.sha, remote.get(key)?.sha);
    if (key.endsWith("siteConfig.json"))
      assert.equal(body.message, "cms: update footer config");
    remote.set(key, { content: body.content, sha: "next" });
    return Response.json({
      content: { sha: "next" },
      commit: { sha: "a".repeat(40) },
    });
  }
  const file = files.get(new URL(url).pathname.slice(1));
  return new Response(file.content);
}

for (const file of [
  "lib/adminAuth",
  "lib/ai/access",
  "app/api/chat/vip/handler",
  "lib/adminStorage",
  "lib/dataStore",
  "app/api/admin/handler",
]) {
  const mod = {};
  const js = ts.transpileModule(await readFile("src/" + file + ".ts", "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  }).outputText;
  new Function("exports", "require", "process", "fetch", js)(
    mod,
    (id) =>
      id === "@vercel/blob"
        ? blob
        : id === "next/cache"
          ? { revalidatePath: () => {} }
          : id.endsWith("siteConfig.json")
            ? defaults
            : id === "next/headers"
              ? { cookies: async () => cookies }
              : id.endsWith("signals.json")
                ? bundled
                : (modules[id.split("/").at(-1)] ?? require(id)),
    { env, cwd: () => directory },
    (...args) => fetchMock(...args),
  );
  modules[file.includes("/vip/") ? "vip" : file.split("/").at(-1)] = mod;
}
const request = (key, data, origin = "https://local.test") =>
  modules.handler.default(
    new Request("https://local.test/api/admin/" + key, {
      method: data ? "POST" : "GET",
      headers: {
        host: "local.test",
        origin,
        ...(data instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
      },
      body: data instanceof FormData ? data : JSON.stringify(data),
    }),
    key,
  );
try {
  await mkdir(join(directory, "src/data"), { recursive: true });
  await writeFile(
    join(directory, "src/data/signals.json"),
    JSON.stringify(bundled),
  );
  await writeFile(
    join(directory, "src/data/siteConfig.json"),
    JSON.stringify(defaults),
  );
  for (const route of ["signals", "upload-logo", "upload", "siteConfig"])
    assert.equal((await request(route, {})).status, 401);
  assert.equal((await request("login", { password: "wrong" })).status, 401);
  const unlock = (password, origin = "https://local.test") =>
    modules.vip.unlock(
      new Request("https://local.test/api/chat/vip", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      }),
    );
  env.GEMINI_API_KEY = "vip-test";
  assert.equal((await unlock("wrong")).status, 401);
  assert.equal(
    (await unlock(env.ADMIN_PASSWORD, "https://external.test")).status,
    403,
  );
  assert.equal((await unlock(env.ADMIN_PASSWORD)).status, 200);
  const vip = jar.get("thl_chat_vip");
  assert.equal(vip.options.path, "/api/chat");
  assert.equal(vip.options.sameSite, "strict");
  assert.equal(vip.options.maxAge, 1800);
  assert(vip.options.httpOnly);
  assert(await modules.adminAuth.authenticated("chat-vip"));
  assert.equal((await request("signals")).status, 401);
  jar.set("thl_admin_session", vip);
  assert.equal((await request("signals")).status, 401);
  await modules.vip.lock(
    new Request("https://local.test/api/chat/vip", { method: "DELETE" }),
  );
  assert.equal(await modules.adminAuth.authenticated("chat-vip"), false);
  assert.equal(
    (await request("login", { password: env.ADMIN_PASSWORD })).status,
    200,
  );
  const session = jar.get("thl_admin_session");
  jar.set("thl_chat_vip", session);
  assert.equal(await modules.adminAuth.authenticated("chat-vip"), false);
  jar.delete("thl_chat_vip");
  assert.equal(session.options.maxAge, 604800);
  assert(session.options.httpOnly);
  const value = session.value;
  session.value += "a";
  assert.equal((await request("signals")).status, 401);
  session.value = value;
  assert.equal(
    (await request("signals", {}, "https://other.test")).status,
    403,
  );
  const { revision, signals } = await (await request("signals")).json();
  assert.equal(signals.length, 63);
  const form = new FormData();
  form.set("id", "T01");
  form.set("file", new Blob(["fake"]), "fake.png");
  assert.equal((await request("upload", form)).status, 400);
  form.set(
    "file",
    new Blob([await readFile("public/icons/icon-192x192.png")]),
    "../../evil.png",
  );
  const { imageUrl } = await (await request("upload", form)).json();
  assert.match(imageUrl, /^\/images\/signals\/T01-[a-f0-9]+\.webp$/);
  const signal = { ...signals[0], name: "Test", imageUrl };
  assert.equal((await request("signals", { signal, revision })).status, 200);
  assert.equal((await request("signals", { signal, revision })).status, 409);
  assert.equal(
    (await (await request("signals")).json()).signals[0].name,
    "Test",
  );

  const logo = new FormData();
  const initialLogo = await (await request("signals")).json();
  logo.set("revision", initialLogo.siteRevision);
  logo.set("file", new Blob(["fake"]), "logo.jpg");
  assert.equal((await request("upload-logo", logo)).status, 400);
  logo.set("file", new Blob([Buffer.alloc(2097153)]), "large.png");
  assert.equal((await request("upload-logo", logo)).status, 413);
  logo.set(
    "file",
    new Blob([
      '<svg xmlns="http://www.w3.org/2000/svg" width="700" height="500"><circle cx="100" cy="100" r="80"/></svg>',
    ]),
    "x.svg",
  );
  const saved = await (await request("upload-logo", logo)).json();
  assert.match(saved.logoUrl, /^\/images\/branding\/logo-/);
  for (const [size, path] of [
    [512, saved.logoUrl],
    [192, saved.siteConfig.branding.icon192],
  ]) {
    const meta = await require("sharp")(
      join(directory, "public" + path),
    ).metadata();
    assert.deepEqual(
      [meta.width, meta.height, meta.format],
      [size, size, "png"],
    );
  }
  assert.equal((await request("upload-logo", logo)).status, 409);
  const local = await (await request("signals")).json();
  assert.equal(
    (
      await request("siteConfig", {
        revision: local.siteRevision,
        siteConfig: {
          ...defaults,
          footer: { ...defaults.footer, address: "Local" },
        },
      })
    ).status,
    200,
  );

  assert.equal(
    (await modules.dataStore.getSiteConfig()).branding.logoUrl,
    saved.logoUrl,
  );
  const reset = new FormData();
  reset.set("reset", "1");
  reset.set("revision", (await (await request("signals")).json()).siteRevision);
  assert.equal(
    (await (await request("upload-logo", reset)).json()).logoUrl,
    defaults.branding.logoUrl,
  );
  env.NODE_ENV = "production";
  assert.equal((await request("signals", { signal, revision })).status, 503);
  env.BLOB_READ_WRITE_TOKEN = "mock";
  const initial = await (await request("signals")).json();
  assert.equal(initial.revision, "initial");
  const photo = await (await request("upload", form)).json();
  assert.match(photo.imageUrl, /public.blob.vercel-storage.com/);
  const payload = {
    signal: { ...signal, imageUrl: photo.imageUrl },
    revision: initial.revision,
  };
  assert.equal((await request("signals", payload)).status, 200);
  assert.equal((await request("signals", payload)).status, 409);
  const result = await (await request("signals")).json();
  assert.equal(result.signals[0].name, "Test");
  assert.equal(
    (
      await request("signals", {
        signal: { ...result.signals[0], name: "Edited" },
        revision: result.revision,
      })
    ).status,
    200,
  );
  assert.equal((await modules.dataStore.getSignals())[0].name, "Edited");
  assert.equal(
    (
      await request("siteConfig", {
        siteConfig: {
          ...defaults,
          footer: { ...defaults.footer, address: "Blob" },
        },
        revision: initial.siteRevision,
      })
    ).status,
    200,
  );
  assert.equal(
    (await modules.dataStore.getSiteConfig()).footer.address,
    "Blob",
  );

  assert.equal(files.size, 3);
  logo.set("revision", (await (await request("signals")).json()).siteRevision);
  assert.match(
    (await (await request("upload-logo", logo)).json()).logoUrl,
    /cms\/branding/,
  );

  delete env.BLOB_READ_WRITE_TOKEN;
  Object.assign(env, {
    GITHUB_OWNER: "mock",
    GITHUB_REPO: "test",
    GITHUB_TOKEN: "test",
  });
  const backup = await (await request("signals")).json();
  assert.equal(backup.mode, "github");
  const uploaded = await (await request("upload", form)).json();
  assert.match(uploaded.imageUrl, /raw.githubusercontent.com/);
  assert.equal(
    (
      await request("signals", {
        revision: backup.revision,
        signal: { ...signal, imageUrl: uploaded.imageUrl },
      })
    ).status,
    200,
  );
  assert.equal((await modules.dataStore.getSignals())[0].name, "Test");
  assert.equal(
    (
      await request("siteConfig", {
        revision: backup.siteRevision,
        siteConfig: {
          footer: {
            ...defaults.footer,
            address: "Backup",
            brandName: "Test",
            brandHighlight: "",
            heroName: "Home",
            headerName: "Header",
            footerName: "Footer",
          },
        },
      })
    ).status,
    200,
  );
  const edited = (await modules.dataStore.getSiteConfig()).footer;
  assert.equal(edited.brandName, "Test");
  assert.equal(edited.brandHighlight, "");
  assert.equal(edited.heroName, "Home");
  assert.equal(edited.headerName, "Header");
  assert.equal(edited.footerName, "Footer");
  assert.equal(
    (await modules.dataStore.getSiteConfig()).footer.address,
    "Backup",
  );
  assert.equal(
    (
      await request("siteConfig", {
        footer: {
          ...defaults.footer,
          references: [{ label: "bad", url: "javascript:test" }],
        },
      })
    ).status,
    400,
  );
  await request("logout", {});
  assert.equal((await request("signals")).status, 401);
  console.log("Admin auth, local save, image, conflict and mocked Blob OK");
} finally {
  await rm(directory, { recursive: true, force: true });
}
