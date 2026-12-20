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
let fetchMock;
for (const file of [
  "lib/adminAuth",
  "lib/adminStorage",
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
      id === "next/headers"
        ? { cookies: async () => cookies }
        : id.endsWith("signals.json")
          ? bundled
          : (modules[id.split("/").at(-1)] ?? require(id)),
    { env, cwd: () => directory },
    (...args) => fetchMock(...args),
  );
  modules[file.split("/").at(-1)] = mod;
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
  for (const route of ["signals", "upload"])
    assert.equal((await request(route, {})).status, 401);
  assert.equal((await request("login", { password: "wrong" })).status, 401);
  assert.equal(
    (await request("login", { password: env.ADMIN_PASSWORD })).status,
    200,
  );
  const session = jar.get("thl_admin_session");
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
  Object.assign(env, {
    NODE_ENV: "production",
    GITHUB_TOKEN: "stub",
    GITHUB_OWNER: "owner",
    GITHUB_REPO: "repo",
  });
  let writes = 0;
  fetchMock = (url, options) => {
    assert(url.startsWith("https://api.github.com/repos/owner/repo/contents/"));
    if (options.method === "GET")
      return Response.json({
        sha: "old",
        content: Buffer.from(JSON.stringify(bundled)).toString("base64"),
      });
    const body = JSON.parse(options.body);
    assert.equal(body.sha, "old");
    assert.equal(body.branch, "main");
    writes++;
    return Response.json({ content: { sha: "new" } });
  };
  assert.equal((await request("upload", form)).status, 200);
  assert.equal(
    (await request("signals", { signal, revision: "old" })).status,
    200,
  );
  assert.equal(writes, 2);
  await request("logout", {});
  assert.equal((await request("signals")).status, 401);
  console.log("Admin auth, local save, image, conflict and mocked GitHub OK");
} finally {
  await rm(directory, { recursive: true, force: true });
}
