import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { join, dirname } from "node:path";
import bundled from "../data/signals.json";
import type { DivingSignal as Signal } from "../types/signal";
import {
  head,
  put,
  BlobNotFoundError,
  BlobPreconditionFailedError,
} from "@vercel/blob";
import { revalidatePath } from "next/cache";
import defaults from "../data/siteConfig.json";
import type { SiteConfig } from "../types/siteConfig";
const hash = (content: Buffer) =>
  createHash("sha256").update(content).digest("hex");
import { github, AdminError } from "./adminStorage";
export { AdminError };
export function mode(key?: "signals" | "siteConfig") {
  if (
    key === "siteConfig" &&
    process.env.NODE_ENV === "production" &&
    process.env.GITHUB_TOKEN &&
    process.env.GITHUB_OWNER &&
    process.env.GITHUB_REPO
  )
    return "github";
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  if (process.env.NODE_ENV === "development") return "local";
  return process.env.GITHUB_TOKEN &&
    process.env.GITHUB_OWNER &&
    process.env.GITHUB_REPO
    ? "github"
    : "readonly";
}
const conflict = () =>
  new AdminError("Dữ liệu đã thay đổi. Tải lại để tránh ghi đè.", 409);
type Records = { signals: Signal[]; siteConfig: SiteConfig };
const fallback: Records = {
  signals: bundled as Signal[],
  siteConfig: defaults,
};
type Key = keyof Records;
type Snapshot<K extends Key> = { value: Records[K]; revision: string };
const memory = new Map<Key, { snapshot: Snapshot<Key>; until: number }>();
async function read<K extends Key>(key: K): Promise<Snapshot<K>> {
  if (mode(key) === "github") {
    const file = await github("src/data/" + key + ".json");
    if (!file?.content)
      throw new AdminError("Không đọc được dữ liệu CMS.", 502);
    return {
      value: JSON.parse(Buffer.from(file.content, "base64").toString()),
      revision: file.sha,
    };
  }
  const source = mode();
  if (source === "local") {
    const bytes = await readFile(
      join(process.cwd(), "src/data", key + ".json"),
    );
    return { value: JSON.parse(bytes.toString()), revision: hash(bytes) };
  }
  if (source === "blob") {
    const file = await head("cms/" + key + ".json", {
      abortSignal: AbortSignal.timeout(6000),
    }).catch((e) => {
      if (e instanceof BlobNotFoundError) return null;
      throw e;
    });
    if (file) {
      const cached = memory.get(key);
      if (
        cached &&
        cached.until > Date.now() &&
        cached.snapshot.revision === file.etag
      )
        return cached.snapshot as Snapshot<K>;
      const url = new URL(file.url);
      url.searchParams.set("v", file.etag);
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok)
        throw new AdminError("Không đọc được dữ liệu Blob.", 503);
      const snapshot = { value: await response.json(), revision: file.etag };
      memory.set(key, { snapshot, until: Date.now() + 60000 });
      return snapshot;
    }
  }
  return { value: fallback[key], revision: "initial" };
}
function check(rows: Signal[]) {
  if (
    !Array.isArray(rows) ||
    rows.length !== 63 ||
    !bundled.every((s) =>
      rows.some((x) => x.id === s.id && x.group === s.group),
    )
  )
    throw new AdminError("Danh mục phải có đủ 63 mã chuẩn.", 409);
  return rows;
}
export async function getSignals() {
  try {
    return check((await read("signals")).value);
  } catch {
    console.error("CMS signals unavailable, serving bundled data");
    return fallback.signals;
  }
}
export async function getSiteConfig() {
  try {
    const config = (await read("siteConfig")).value;
    return normalizeSite(config);
  } catch {
    console.error("CMS footer unavailable, serving defaults");
    return defaults;
  }
}
export async function catalog() {
  const [rows, site] = await Promise.all([
    read("signals"),
    read("siteConfig").catch(() => ({ value: defaults, revision: "" })),
  ]);
  return {
    signals: check(rows.value),
    revision: rows.revision,
    siteConfig: normalizeSite(site.value),
    siteMode: !site.revision ? "unavailable" : mode("siteConfig"),
    siteRevision: site.revision,
    mode: mode(),
  };
}
async function localWrite(path: string, bytes: Buffer) {
  const dest = join(process.cwd(), path);
  await mkdir(dirname(dest), { recursive: true });
  const tmp = dest + "." + randomUUID() + ".tmp";
  await writeFile(tmp, bytes);
  await rename(tmp, dest);
}
async function write<K extends Key>(
  key: K,
  value: Records[K],
  revision: string,
) {
  const content = JSON.stringify(value, null, 2) + "\n";
  let next: string;
  if (mode(key) === "github") {
    const result = await github("src/data/" + key + ".json", {
      branch: "main",
      message:
        key === "siteConfig"
          ? "cms: update footer config"
          : "cms: update signals",
      sha: revision,
      content: Buffer.from(content).toString("base64"),
    });
    next = result.content.sha;
  } else if (mode() === "blob") {
    try {
      const result = await put("cms/" + key + ".json", content, {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: revision !== "initial",
        ifMatch: revision === "initial" ? undefined : revision,
        contentType: "application/json",
        cacheControlMaxAge: 60,
      });
      next = result.etag;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) throw conflict();
      throw e;
    }
  } else if (mode() === "local") {
    const bytes = Buffer.from(content);
    await localWrite("src/data/" + key + ".json", bytes);
    next = hash(bytes);
  } else throw new AdminError("Chưa kết nối Vercel Blob.", 503);
  memory.delete(key);
  revalidatePath("/", "layout");
  return next;
}

function optionalText(value: unknown, max: number) {
  return value == null || value === "" ? "" : field(value, max);
}
function field(value: unknown, max = 2000) {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new AdminError("Kiểm tra nội dung trống hoặc vượt giới hạn.");
  return value.trim();
}
function validate(old: Signal, s: Signal): Signal {
  if (
    !Array.isArray(s.environment) ||
    !s.environment.length ||
    !s.environment.every((x) =>
      ["good_visibility", "low_visibility", "surface"].includes(x),
    ) ||
    !Array.isArray(s.keywords) ||
    s.keywords.length > 50 ||
    typeof s.isEmergency !== "boolean" ||
    !["proposed", "inherited"].includes(s.status) ||
    (["T20", "X01"].includes(old.id) && s.status !== "proposed") ||
    !bundled.some((x) => x.group === old.group && x.subGroup === s.subGroup)
  )
    throw new AdminError("Phân loại phiếu không hợp lệ.");
  if (old.id === "D13")
    return {
      ...old,
      imageUrl: s.imageUrl,
      keywords: s.keywords.map((v) => field(v, 150)),
      source: field(s.source),
    };
  const item = {
    ...old,
    name: field(s.name, 180),
    subGroup: s.subGroup,
    environment: [...new Set(s.environment)],
    status: s.status,
    isEmergency: s.isEmergency,
    howTo: field(s.howTo),
    meaning: field(s.meaning),
    response: field(s.response),
    warnings: field(s.warnings),
    source: field(s.source),
    imageUrl: s.imageUrl,
    keywords: s.keywords.map((v) => field(v, 150)),
  };
  if (old.group === "D")
    item.direction = {
      surfaceToDiver: field(s.direction?.surfaceToDiver),
      diverToSurface: field(s.direction?.diverToSurface),
    };
  return item;
}
let queue = Promise.resolve();
function serial<T>(fn: () => Promise<T>) {
  const task = queue.then(fn);
  queue = task.then(
    () => {},
    () => {},
  );
  return task;
}
export function saveSignals(s: Signal, revision: string) {
  return serial(async () => {
    const current = await catalog();
    if (current.revision !== revision) throw conflict();
    const i = current.signals.findIndex((x) => x.id === s?.id);
    if (i < 0) throw new AdminError("Mã không hợp lệ.");
    const old = current.signals[i],
      item = validate(old, s);
    if (item.imageUrl !== old.imageUrl) {
      const url = field(item.imageUrl);
      if (mode() === "github") {
        const base = photoBase();
        if (
          !url.startsWith(base) ||
          !new RegExp(
            "^[0-9a-f]{40}/public/images/signals/" +
              old.id +
              "-[0-9a-f-]{36}\\.webp$",
          ).test(url.slice(base.length))
        )
          throw new AdminError("Ảnh không thuộc kho dự phòng.");
      } else if (mode() === "blob") {
        const parsed = new URL(url);
        const path = parsed.pathname.slice(1);
        if (
          !new RegExp("^cms/images/" + old.id + "-[a-zA-Z0-9_-]+\\.webp$").test(
            path,
          ) ||
          (await head(path)).url !== url
        )
          throw new AdminError("Ảnh không thuộc kho này.");
      } else if (
        !new RegExp(
          "^/images/signals/" + old.id + "-[a-f0-9]{32}\\.webp$",
        ).test(url) ||
        !(await readFile(join(process.cwd(), "public" + url)).catch(() => null))
      )
        throw new AdminError("Ảnh chưa được tải lên.");
    }
    const signals = current.signals.slice();
    signals[i] = item;
    const next = await write("signals", signals, revision);
    return { ...current, signals, revision: next };
  });
}
export function saveSiteConfig(input: SiteConfig, revision?: string) {
  return serial(async () => {
    const f = input?.footer;
    if (!Array.isArray(f?.references) || f.references.length > 60)
      throw new AdminError("Kiểm tra danh sách tài liệu.");
    const nextFooter = {
      footer: {
        brandName: field(f.brandName, 100),
        brandHighlight: optionalText(f.brandHighlight, 100),
        headerName: optionalText(f.headerName, 100),
        footerName: optionalText(f.footerName, 100),
        heroName: optionalText(f.heroName, 100),
        heroBadge: optionalText(f.heroBadge ?? defaults.footer.heroBadge, 100),
        heroTitle: optionalText(f.heroTitle ?? defaults.footer.heroTitle, 200),
        heroDescription: optionalText(
          f.heroDescription ?? defaults.footer.heroDescription,
          400,
        ),
        description: field(f.description, 400),
        copyright: field(f.copyright, 300),
        disclaimer: field(f.disclaimer, 600),
        contactTitle: field(f.contactTitle, 100),
        address: field(f.address, 300),
        email: field(f.email, 160),
        phone: field(f.phone, 32),
        referencesTitle: field(f.referencesTitle, 100),
        references: f.references.map((r) => {
          const url = r?.url ?? "";
          if (
            typeof url !== "string" ||
            url.length > 2048 ||
            (url.trim() &&
              (!/^https?:\/\//i.test(url.trim()) || !URL.canParse(url)))
          )
            throw new AdminError(
              "Liên kết tài liệu phải dùng HTTP hoặc HTTPS.",
            );
          return { label: field(r?.label, 300), url: url.trim() };
        }),
      },
    };
    if (
      !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(nextFooter.footer.email) ||
      !/^\+?[\d ().-]{5,32}$/.test(nextFooter.footer.phone) ||
      !/\d/.test(f.phone)
    )
      throw new AdminError("Kiểm tra email và số điện thoại.");
    const current = await read("siteConfig");
    if (revision !== undefined && current.revision !== revision)
      throw conflict();
    const siteConfig = { ...normalizeSite(current.value), ...nextFooter };
    const siteRevision = await write(
      "siteConfig",
      siteConfig,
      current.revision,
    );
    return { siteConfig, siteRevision };
  });
}
function photoBase() {
  return (
    "https://raw.githubusercontent.com/" +
    process.env.GITHUB_OWNER +
    "/" +
    process.env.GITHUB_REPO +
    "/"
  );
}
export async function uploadSignalImage(id: string, bytes: Buffer) {
  if (!bundled.some((s) => s.id === id)) throw new AdminError("Sai mã phiếu.");
  if (mode() === "blob")
    return (
      await put("cms/images/" + id + ".webp", bytes, {
        access: "public",
        addRandomSuffix: true,
        contentType: "image/webp",
      })
    ).url;
  if (mode() === "github") {
    const path = "public/images/signals/" + id + "-" + randomUUID() + ".webp";
    const result = await github(path, {
      message: "cms: upload " + id,
      branch: "main",
      content: bytes.toString("base64"),
    });
    return photoBase() + result.commit.sha + "/" + path;
  }
  if (mode() !== "local") throw new AdminError("Chưa kết nối Blob.", 503);
  const path =
    "/images/signals/" + id + "-" + hash(bytes).slice(0, 32) + ".webp";
  await localWrite("public" + path, bytes);
  return path;
}

function normalizeSite(value: SiteConfig) {
  const config = value?.footer ? value : defaults;
  return {
    ...config,
    footer: { ...defaults.footer, ...config.footer },
    branding: config.branding?.logoUrl ? config.branding : defaults.branding,
  };
}
async function storeLogo(bytes: Buffer, size: number) {
  const name = "logo-" + randomUUID() + "-" + size + ".png";
  if (process.env.BLOB_READ_WRITE_TOKEN)
    return (
      await put("cms/branding/" + name, bytes, {
        access: "public",
        addRandomSuffix: false,
        contentType: "image/png",
      })
    ).url;
  const path = "public/images/branding/" + name;
  if (mode("siteConfig") === "github") {
    const result = await github(path, {
      message: "cms: upload logo " + size,
      branch: "main",
      content: bytes.toString("base64"),
    });
    return photoBase() + result.commit.sha + "/" + path;
  }
  if (mode() !== "local") throw new AdminError("Chưa kết nối kho lưu.", 503);
  await localWrite(path, bytes);
  return path.slice(6);
}
export function saveLogo(revision: string, images?: [Buffer, Buffer]) {
  return serial(async () => {
    const current = await read("siteConfig");
    if (!revision || revision !== current.revision) throw conflict();
    const branding = images
      ? {
          logoUrl: await storeLogo(images[0], 512),
          icon192: await storeLogo(images[1], 192),
          logoAlt: "Logo Tín Hiệu Lặn CNCH",
        }
      : defaults.branding;
    const siteConfig = { ...normalizeSite(current.value), branding };
    const siteRevision = await write("siteConfig", siteConfig, revision);
    return { logoUrl: branding.logoUrl, siteConfig, siteRevision };
  });
}
