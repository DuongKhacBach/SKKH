"use client";
import { useState, useEffect } from "react";
import { RotateCcw, Upload, Save } from "lucide-react";
import { BrandLogo } from "../../components/BrandLogo";
export function LogoEditor({
  current,
  disabled,
  save,
}: {
  current: string;
  disabled: boolean;
  save: (file: File | null) => Promise<void>;
}) {
  const [file, setFile] = useState<File>(),
    [url, setUrl] = useState(""),
    [preview, setPreview] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    queueMicrotask(() => setPreview(src));
    return () => URL.revokeObjectURL(src);
  }, [file]);
  function choose(value: File) {
    setError("");
    setUrl("");
    setFile(undefined);
    if (value.size > 2097152 || !value.size) {
      setError("Chọn ảnh tối đa 2 MB.");
      return;
    }
    setFile(value);
  }
  function manual() {
    try {
      const u = new URL(url, location.origin);
      if (
        (u.protocol === "https:" || u.origin === location.origin) &&
        !u.username &&
        !u.password
      )
        return u.href;
    } catch {}
    return "";
  }
  async function submit() {
    setLoading(true);
    setError("");
    try {
      let selected = file;
      if (!selected) {
        const src = manual();
        if (!src) throw Error("Nhập URL HTTPS hợp lệ.");
        const res = await fetch(src, {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok || !res.headers.get("content-type")?.startsWith("image/"))
          throw Error("URL không trả về ảnh.");
        if (Number(res.headers.get("content-length")) > 2097152)
          throw Error("Ảnh vượt quá 2 MB.");
        const bytes = await res.blob();
        if (bytes.size > 2097152) throw Error("Ảnh vượt quá 2 MB.");
        selected = new File([bytes], "logo", { type: bytes.type });
      }
      await save(selected);
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Máy chủ ảnh chặn tải trực tiếp. Hãy lưu ảnh về máy rồi chọn tệp."
          : e instanceof Error
            ? e.message
            : "Không tải được ảnh.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <form
      className="cmsEdit logoEditor"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h2>Logo hệ thống (Header, Footer, Web & App PWA)</h2>
      <p>
        Ưu tiên ảnh vuông từ 512 × 512 px. Hỗ trợ PNG, JPG, WebP và SVG, tối đa
        2 MB.
      </p>
      <div className="logoSamples">
        {(
          [
            ["Header / Footer", 40],
            ["Tab trình duyệt", 16],
            ["App điện thoại", 64],
          ] as const
        ).map(([label, size]) => (
          <div key={label}>
            <BrandLogo
              size={size}
              src={(file ? preview : url ? manual() : current) || current}
            />
            <small>{label}</small>
          </div>
        ))}
      </div>
      <fieldset disabled={disabled || loading}>
        <label
          className="logoUpload"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!disabled && !loading && e.dataTransfer.files[0])
              choose(e.dataTransfer.files[0]);
          }}
        >
          <Upload />
          {file?.name || "Tải ảnh logo mới"}
          <small>Kéo thả hoặc chọn từ máy</small>
          <input
            type="file"
            className="sr-only"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => {
              if (e.target.files?.[0]) choose(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
        <label>
          Hoặc nhập URL ảnh
          <input
            type="url"
            placeholder="https://…"
            value={url}
            onChange={(e) => {
              setError("");
              setFile(undefined);
              setUrl(e.target.value.trim());
            }}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="cmsSave" disabled={!file && !url}>
            <Save />
            {loading ? "Đang xử lý…" : "Lưu logo"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              void save(null);
            }}
          >
            <RotateCcw />
            Khôi phục logo mặc định
          </button>
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="cmsNotice">
          {error}
        </p>
      )}
    </form>
  );
}
