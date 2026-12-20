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
export class AdminError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function mode() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  return process.env.NODE_ENV === "development" ? "local" : "readonly";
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
    return (await read("siteConfig")).value;
  } catch {
    console.error("CMS footer unavailable, serving defaults");
    return defaults;
  }
}
export async function catalog() {
  const [rows, site] = await Promise.all([read("signals"), read("siteConfig")]);
  return {
    signals: check(rows.value),
    revision: rows.revision,
    siteConfig: site.value,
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
  if (mode() === "blob") {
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
      if (mode() === "blob") {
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
export function saveSiteConfig(input: SiteConfig, revision: string) {
  return serial(async () => {
    const current = await catalog();
    if (current.siteRevision !== revision) throw conflict();
    const siteConfig = {
      description: field(input?.description, 400),
      notice: field(input?.notice, 600),
      contact: String(input?.contact ?? "").trim(),
      email: String(input?.email ?? "").trim(),
      phone: String(input?.phone ?? "").trim(),
    };
    if (
      siteConfig.contact.length > 200 ||
      siteConfig.email.length > 160 ||
      (siteConfig.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(siteConfig.email)) ||
      !/^[+\d ().-]{0,32}$/.test(siteConfig.phone)
    )
      throw new AdminError("Kiểm tra thông tin liên hệ.");
    const siteRevision = await write("siteConfig", siteConfig, revision);
    return { ...current, siteConfig, siteRevision };
  });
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
  if (mode() !== "local") throw new AdminError("Chưa kết nối Blob.", 503);
  const path =
    "/images/signals/" + id + "-" + hash(bytes).slice(0, 32) + ".webp";
  await localWrite("public" + path, bytes);
  return path;
}
