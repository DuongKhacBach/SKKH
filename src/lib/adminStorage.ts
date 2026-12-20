import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { join, dirname } from "node:path";
import bundled from "../data/signals.json";
import type { DivingSignal as Signal } from "../types/signal";
const db = "src/data/signals.json";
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
  const {
    GITHUB_OWNER: owner,
    GITHUB_REPO: repo,
    GITHUB_TOKEN: token,
  } = process.env;
  if (token && repo && owner) return "github";
  return process.env.NODE_ENV === "development" && !token
    ? "local"
    : "readonly";
}
async function github(path: string, body?: object) {
  const { GITHUB_OWNER, GITHUB_REPO, GITHUB_TOKEN } = process.env;
  const res = await fetch(
    "https://api.github.com/repos/" +
      encodeURIComponent(GITHUB_OWNER!) +
      "/" +
      encodeURIComponent(GITHUB_REPO!) +
      "/contents/" +
      path +
      (body ? "" : "?ref=main"),
    {
      method: body ? "PUT" : "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: "Bearer " + GITHUB_TOKEN,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!body && res.status === 404) return null;
  if ([409, 422].includes(res.status))
    throw new AdminError(
      "Dữ liệu đã thay đổi hoặc nhánh main hạn chế ghi. Hãy tải lại.",
      409,
    );
  if (!res.ok)
    throw new AdminError(
      "Không thể truy cập GitHub. Kiểm tra kho và quyền Contents của token.",
      502,
    );
  return res.json();
}
export async function catalog() {
  let bytes: Buffer, revision: string;
  if (mode() === "github") {
    const file = await github(db);
    if (!file?.content)
      throw new AdminError("Không đọc được signals.json trên nhánh main.", 502);
    bytes = Buffer.from(file.content, "base64");
    revision = file.sha;
  } else {
    bytes =
      mode() === "local"
        ? await readFile(join(process.cwd(), db))
        : Buffer.from(JSON.stringify(bundled));
    revision = hash(bytes);
  }
  const signals: Signal[] = JSON.parse(bytes.toString());
  if (
    signals.length !== 63 ||
    !bundled.every((s) =>
      signals.some((x) => x.id === s.id && x.group === s.group),
    )
  )
    throw new AdminError("Danh mục phải có đủ 63 mã chuẩn.", 409);
  return { signals, revision, mode: mode() };
}
async function write(
  path: string,
  bytes: Buffer,
  message: string,
  revision?: string,
) {
  if (mode() === "github") {
    const sha = revision ?? (await github(path))?.sha;
    const result = await github(path, {
      branch: "main",
      message,
      sha,
      content: bytes.toString("base64"),
    });
    return result.content.sha as string;
  }
  if (mode() !== "local")
    throw new AdminError("Chưa cấu hình GitHub để ghi dữ liệu.", 503);
  const dest = join(process.cwd(), path);
  await mkdir(dirname(dest), { recursive: true });
  const tmp = dest + "." + randomUUID() + ".tmp";
  await writeFile(tmp, bytes);
  await rename(tmp, dest);
  return hash(bytes);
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
  if (
    s.imageUrl !== old.imageUrl &&
    !new RegExp("^/images/signals/" + old.id + "-[a-f0-9]{32}\\.webp$").test(
      field(s.imageUrl),
    )
  )
    throw new AdminError("Đường dẫn ảnh không hợp lệ.");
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
export function save(s: Signal, revision: string) {
  const task = queue.then(async () => {
    const current = await catalog();
    if (current.revision !== revision)
      throw new AdminError("Phiếu đã thay đổi. Tải lại để tránh ghi đè.", 409);
    const i = current.signals.findIndex((x) => x.id === s?.id);
    if (i < 0) throw new AdminError("Mã không hợp lệ.");
    const item = validate(current.signals[i], s);
    if (item.imageUrl !== current.signals[i].imageUrl) {
      const path = "public" + item.imageUrl;
      if (
        mode() === "github"
          ? !(await github(path))
          : !(await readFile(join(process.cwd(), path)).catch(() => null))
      )
        throw new AdminError("Ảnh chưa được tải lên.");
    }
    current.signals[i] = item;
    current.revision = await write(
      db,
      Buffer.from(JSON.stringify(current.signals, null, 2) + "\n"),
      "cms: update signal " + item.id,
      current.revision,
    );
    return current;
  });
  queue = task.then(
    () => {},
    () => {},
  );
  return task;
}
export async function upload(id: string, bytes: Buffer) {
  if (!bundled.some((s) => s.id === id)) throw new AdminError("Sai mã phiếu.");
  const imageUrl =
    "/images/signals/" + id + "-" + hash(bytes).slice(0, 32) + ".webp";
  await write("public" + imageUrl, bytes, "cms: upload image " + id);
  return imageUrl;
}
