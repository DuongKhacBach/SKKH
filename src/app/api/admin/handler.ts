import sharp from "sharp";
import {
  authenticated,
  configured,
  login,
  setSession,
} from "../../../lib/adminAuth";
import {
  AdminError,
  catalog,
  mode,
  saveSignals,
  saveLogo,
  saveSiteConfig,
  uploadSignalImage,
} from "../../../lib/dataStore";
function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function handle(req: Request, action: string) {
  try {
    const read = req.method === "GET";
    const valid = await authenticated();
    if (action === "me" && read)
      return reply({ authenticated: valid, configured: configured() });
    if (!valid && action !== "login" && action !== "logout")
      throw new AdminError("Phiên đăng nhập đã hết hạn.", 401);
    if (!read) {
      const origin = req.headers.get("origin");
      if (
        (origin && new URL(origin).host !== req.headers.get("host")) ||
        req.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new AdminError("Nguồn yêu cầu không hợp lệ.", 403);
      if (action === "logout") {
        await setSession(false);
        await setSession(false, "chat-vip");
        return reply({ ok: true });
      }
      if (
        action !== "upload" &&
        action !== "upload-logo" &&
        !req.headers.get("content-type")?.startsWith("application/json")
      )
        throw new AdminError("Cần dữ liệu JSON.", 415);
      if (
        Number(req.headers.get("content-length")) >
        (action === "upload-logo"
          ? 2200000
          : action === "upload"
            ? 4300000
            : 64000)
      )
        throw new AdminError("Dữ liệu quá lớn.", 413);
      if (action === "login") {
        if (!configured())
          throw new AdminError("Chưa cấu hình ADMIN_PASSWORD.", 503);
        const status = login(req, (await req.json())?.password);
        if (status !== 200)
          throw new AdminError(
            status === 429 ? "Thử lại sau một phút." : "Mật khẩu không đúng.",
            status,
          );
        await setSession(true);
        return reply({ ok: true });
      }
      if (action !== "siteConfig" && mode() === "readonly")
        throw new AdminError(
          "Vui lòng bật Vercel Storage -> Blob và Connect to Project trong Vercel Dashboard để kích hoạt tính năng lưu trực tiếp.",
          503,
        );
      if (action === "upload-logo") {
        const form = await req.formData();
        const revision = String(form.get("revision") || "");
        if (form.get("reset") === "1") return reply(await saveLogo(revision));
        const file = form.get("file");
        if (!(file instanceof File) || !file.size || file.size > 2097152)
          throw new AdminError("Chọn ảnh tối đa 2 MB.", 413);
        let images: [Buffer, Buffer];
        try {
          const input = Buffer.from(await file.arrayBuffer());
          const image = sharp(input, { limitInputPixels: 24000000 });
          const meta = await image.metadata();
          if (
            !["jpeg", "webp", "png", "svg"].includes(meta.format) ||
            (meta.pages || 1) > 1
          )
            throw Error();
          const render = (n: number) =>
            image
              .clone()
              .rotate()
              .resize(n, n, { fit: "contain", background: "#ffffff" })
              .flatten({ background: "#033485" })
              .png()
              .toBuffer();
          images = await Promise.all([render(512), render(192)]);
        } catch {
          throw new AdminError(
            "Ảnh không hợp lệ. Chọn PNG, JPG, WebP hoặc SVG tĩnh.",
          );
        }
        return reply(await saveLogo(revision, images));
      }

      if (action === "upload") {
        const data = await req.formData();
        const file = data.get("file");
        if (!(file instanceof File) || !file.size || file.size > 4194304)
          throw new AdminError("Chọn ảnh tối đa 4 MB.");
        const input = Buffer.from(await file.arrayBuffer());
        let bytes: Buffer;
        try {
          const image = sharp(input, { limitInputPixels: 24000000 });
          const info = await image.metadata();
          if (
            !["jpeg", "png", "webp"].includes(info.format) ||
            (info.pages && info.pages > 1)
          )
            throw Error();
          bytes = await image
            .rotate()
            .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
            .webp({ quality: 92 })
            .toBuffer();
        } catch {
          throw new AdminError(
            "Ảnh không hợp lệ. Dùng JPG, PNG hoặc WebP tĩnh tối đa 24 megapixel.",
          );
        }
        return reply({
          imageUrl: await uploadSignalImage(String(data.get("id")), bytes),
        });
      }
    }
    if (action === "siteConfig") {
      const body = await req.json();
      const siteConfig = body?.siteConfig ?? body,
        revision = body?.revision;
      return reply(await saveSiteConfig(siteConfig, revision));
    }
    if (action === "signals") {
      if (read) return reply(await catalog());
      const { signal, revision } = await req.json();
      return reply(await saveSignals(signal, revision));
    }
    throw new AdminError("Không tìm thấy thao tác.", 404);
  } catch (e) {
    if (e instanceof AdminError) return reply({ error: e.message }, e.status);
    if (e instanceof SyntaxError)
      return reply({ error: "JSON không hợp lệ." }, 400);
    return reply(
      { error: "Không thể hoàn tất. Kiểm tra kết nối và quyền lưu dữ liệu." },
      500,
    );
  }
}
export default handle;
