"use client";
import { useEffect, useState } from "react";
import { FooterEditor } from "./FooterEditor";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, LogOut, Save, Upload, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { LogoEditor } from "./LogoEditor";
import { BrandLogo, BrandText } from "../../components/BrandLogo";
import type { DivingSignal as Signal } from "../../types/signal";
import "./admin.css";
import type { SiteConfig } from "../../types/siteConfig";
const success =
  "Đã lưu thành công! Thay đổi đã có hiệu lực ngay trên trang web.";
type Catalog = {
  siteConfig: SiteConfig;
  siteMode: "unavailable" | "github" | "local" | "blob" | "readonly";
  siteRevision: string;
  signals: Signal[];
  revision: string;
  mode: "readonly" | "local" | "blob" | "github";
};
const fields = {
  name: "Tên ký hiệu",
  howTo: "Cách thực hiện",
  meaning: "Ý nghĩa",
  response: "Phản hồi chuẩn",
  warnings: "Lưu ý và điểm dễ nhầm",
  source: "Nguồn đối chiếu",
};
const environments = {
  good_visibility: "Tầm nhìn tốt",
  low_visibility: "Tầm nhìn hạn chế",
  surface: "Mặt nước",
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
async function api(path: string, body?: object) {
  const res = await fetch(
    "/api/admin/" + path,
    body
      ? {
          method: path === "site-config" ? "PUT" : "POST",
          ...(body instanceof FormData
            ? { body }
            : {
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
              }),
        }
      : { cache: "no-store" },
  );
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Không thể thực hiện yêu cầu.");
  return data;
}
export default function Admin() {
  const router = useRouter();
  const [editing, edit] = useState(false),
    [footerDirty, setFooterDirty] = useState(false);
  const [user, auth] = useState<boolean | null>(null),
    [db, setDB] = useState<Catalog>(),
    [msg, notify] = useState(""),
    [busy, wait] = useState(false),
    [id, select] = useState("T01"),
    [q, search] = useState(""),
    [file, setFile] = useState<File>(),
    [preview, show] = useState(""),
    [dirty, mark] = useState(false),
    [version, reset] = useState(0);
  useEffect(() => {
    let live = true;
    api("me")
      .then(async (r) => {
        if (!live) return;
        auth(r.authenticated);
        if (!r.configured) notify("Chưa cấu hình ADMIN_PASSWORD.");
        if (r.authenticated) {
          const catalog = await api("signals");
          if (live) setDB(catalog);
        }
      })
      .catch((e) => {
        if (live) {
          auth(false);
          notify(e.message);
        }
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!dirty && !footerDirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, footerDirty]);
  async function run(fn: () => Promise<void>) {
    wait(true);
    notify("");
    try {
      await fn();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Vui lòng thử lại.");
    } finally {
      wait(false);
    }
  }
  function clear() {
    mark(false);
    setFile(undefined);
    show("");
    notify("");
    reset((n) => n + 1);
  }

  useEffect(() => {
    if (!editing || !msg) return;
    const timer = setTimeout(() => notify(""), 6000);
    return () => clearTimeout(timer);
  }, [editing, msg]);
  const current = db?.signals.find((x) => x.id === id);
  const filtered = db?.signals.filter((x) =>
    normalize([x.id, x.name, x.subGroup, ...x.keywords].join(" ")).includes(
      normalize(q.trim()),
    ),
  );
  const notice = msg && (
    <p className="cmsNotice" role="status">
      {msg}
    </p>
  );
  return (
    <main className="cms">
      <div className="cmsBar">
        <BrandLogo size={40} />
        <strong><BrandText /></strong>
        <Link
          href="/"
          onClick={(e) => {
            if ((dirty || footerDirty) && !confirm("Bỏ thay đổi chưa lưu?"))
              e.preventDefault();
          }}
        >
          <ArrowLeft />
          Trang chủ
        </Link>
        {user && (
          <button
            disabled={busy}
            onClick={() => {
              if ((!dirty && !footerDirty) || confirm("Bỏ thay đổi chưa lưu?"))
                run(async () => {
                  await api("logout", {});
                  edit(false);
                  setFooterDirty(false);
                  auth(false);
                  setDB(undefined);
                  clear();
                });
            }}
          >
            <LogOut />
            Đăng xuất
          </button>
        )}
      </div>
      {user === false ? (
        <form
          className="cmsLogin"
          onSubmit={(e) => {
            e.preventDefault();
            const password = new FormData(e.currentTarget).get("password");
            run(async () => {
              await api("login", { password });
              auth(true);
              setDB(await api("signals"));
            });
          }}
        >
          <BrandLogo size={62} />
          <h1>Đăng nhập quản trị</h1>
          <p>Quản lý nội dung và ảnh minh họa của 63 ký hiệu lặn.</p>
          <label>
            Mật khẩu
            <input
              name="password"
              required
              type="password"
              autoComplete="current-password"
            />
          </label>
          {notice}
          <button className="cmsSave" disabled={busy}>
            {busy ? "Đang xác thực…" : "Đăng nhập"}
          </button>
        </form>
      ) : !db || !current ? (
        <div className="cmsLogin">{notice || "Đang tải danh mục…"}</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 my-5">
            <button
              disabled={busy}
              aria-pressed={!editing}
              onClick={() => edit(false)}
            >
              Quản lý Ký hiệu ({db.signals.length})
            </button>
            <button
              disabled={busy}
              aria-pressed={editing}
              onClick={() => edit(true)}
            >
              Chỉnh sửa Footer & Thương hiệu
            </button>
          </div>
          <div hidden={!editing}>
            <LogoEditor
              key={db.siteRevision}
              current={
                db.siteConfig.branding?.logoUrl || "/icons/icon-512x512.png?v=academy1"
              }
              disabled={
                busy ||
                db.siteMode === "readonly" ||
                db.siteMode === "unavailable"
              }
              save={(file) =>
                run(async () => {
                  const form = new FormData();
                  form.set("revision", db.siteRevision);
                  if (file) form.set("file", file);
                  else form.set("reset", "1");
                  const result = await api("upload-logo", form);
                  setDB({
                    ...db,
                    siteConfig: result.siteConfig,
                    siteRevision: result.siteRevision,
                  });
                  router.refresh();
                  notify(
                    "Đã cập nhật logo đồng bộ cho Header, Footer, Web và App PWA.",
                  );
                })
              }
            />
            <FooterEditor
              initial={db.siteConfig.footer}
              disabled={
                busy ||
                db.siteMode === "readonly" ||
                db.siteMode === "unavailable"
              }
              changed={setFooterDirty}
              save={(footer) =>
                run(async () => {
                  const result = await api("site-config", {
                    siteConfig: { footer },
                    revision: db.siteRevision,
                  });
                  setDB({ ...db, ...result });
                  setFooterDirty(false);
                  notify(
                    db.siteMode === "github"
                      ? "Đã lưu chân trang và thương hiệu. Tải lại trang học liệu để xem thay đổi."
                      : "Đã lưu chân trang và thương hiệu.",
                  );
                })
              }
            />
            {db.siteMode === "unavailable" && (
              <p role="alert">
                Không đọc được cấu hình Footer. Kiểm tra quyền truy cập kho rồi
                tải lại trang.
              </p>
            )}
            {db.siteMode === "readonly" && <p>Chưa cấu hình lưu Footer.</p>}
            {editing && msg && (
              <div
                className="footerToast"
                role="status"
                onClick={() => notify("")}
              >
                {msg}
              </div>
            )}
          </div>
          <div hidden={editing}>
            <h1>Quản lý ký hiệu</h1>
            <p>
              {db.mode === "readonly"
                ? "Vui lòng bật Vercel Storage -> Blob và Connect to Project trong Vercel Dashboard để kích hoạt tính năng lưu trực tiếp."
                : db.mode === "github"
                  ? "Đang lưu qua GitHub dự phòng. Tải lại trang học liệu để xem thay đổi."
                  : db.mode === "blob"
                    ? "Vercel Blob · Hãy đối chiếu tài liệu nghiệp vụ trước khi xuất bản."
                    : "Bản cục bộ · Lưu trực tiếp trên máy phát triển."}
            </p>

            <div className="cmsGrid">
              <div className="cmsList">
                <label>
                  <Search />{" "}
                  <input
                    aria-label="Tìm phiếu"
                    placeholder="Tìm mã hoặc tên…"
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <small>{filtered?.length} / 63 ký hiệu</small>
                <div>
                  {filtered?.map((x) => (
                    <button
                      key={x.id}
                      disabled={busy}
                      aria-pressed={id === x.id}
                      onClick={() => {
                        if (
                          x.id !== id &&
                          (!dirty || confirm("Bỏ thay đổi chưa lưu?"))
                        ) {
                          clear();
                          select(x.id);
                        }
                      }}
                    >
                      <code>{x.id}</code>
                      {x.name}
                    </button>
                  ))}
                </div>
              </div>
              <form
                key={id + version}
                className="cmsEdit"
                onChange={() => mark(true)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const text = (key: string) => String(f.get(key) ?? "").trim();
                  const signal = {
                    ...current,
                    ...Object.fromEntries(
                      Object.keys(fields)
                        .filter((k) => f.has(k))
                        .map((k) => [k, text(k)]),
                    ),
                    keywords: text("keywords")
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean),
                  };
                  if (id !== "D13") {
                    signal.isEmergency = f.has("urgent");
                    signal.environment = f.getAll(
                      "env",
                    ) as Signal["environment"];
                    if (!signal.environment.length) {
                      notify("Chọn ít nhất một môi trường.");
                      return;
                    }
                    signal.subGroup = text("category");
                    if (f.has("status"))
                      signal.status = text("status") as Signal["status"];
                    if (current.direction)
                      signal.direction = {
                        surfaceToDiver: text("down"),
                        diverToSurface: text("up"),
                      };
                  }
                  run(async () => {
                    if (file) {
                      const body = new FormData();
                      body.set("file", file);
                      body.set("id", id);
                      signal.imageUrl = (await api("upload", body)).imageUrl;
                    }
                    const result = await api("signals", {
                      signal,
                      revision: db.revision,
                    });
                    setDB({
                      ...db,
                      revision: result.revision,
                      signals: result.signals,
                    });
                    clear();
                    notify(success);
                  });
                }}
              >
                <div className="cmsTitle">
                  <code>{id}</code>
                  <b>{current.groupName}</b>
                  {dirty && <small>Chưa lưu</small>}
                </div>
                <fieldset disabled={busy || db.mode === "readonly"}>
                  <div className="cmsPhoto">
                    <Image
                      src={preview || current.imageUrl}
                      width={160}
                      height={128}
                      alt={id}
                      unoptimized
                    />
                    <label>
                      <span>
                        <Upload />
                        Thay ảnh minh họa
                      </span>
                      <small>JPG, PNG hoặc WebP · tối đa 4 MB</small>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const next = e.target.files?.[0];
                          if (next && next.size > 4194304) {
                            notify("Ảnh vượt quá 4 MB.");
                            e.target.value = "";
                            setFile(undefined);
                            show("");
                            return;
                          }
                          notify("");
                          setFile(next);
                          if (!next) {
                            show("");
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = () => show(String(reader.result));
                          reader.readAsDataURL(next);
                        }}
                      />
                    </label>
                  </div>
                  {current.direction && (
                    <div className="cmsCols">
                      <label>
                        ↓ Gửi xuống
                        <textarea
                          name="down"
                          required
                          disabled={id === "D13"}
                          defaultValue={current.direction.surfaceToDiver}
                        />
                      </label>
                      <label>
                        ↑ Gửi lên
                        <textarea
                          name="up"
                          required
                          disabled={id === "D13"}
                          defaultValue={current.direction.diverToSurface}
                        />
                      </label>
                    </div>
                  )}
                  {Object.entries(fields).map(([key, title]) => (
                    <label key={key}>
                      {title}
                      <textarea
                        name={key}
                        required
                        maxLength={key === "name" ? 180 : 2000}
                        disabled={id === "D13" && key !== "source"}
                        defaultValue={current[key as keyof typeof fields]}
                      />
                    </label>
                  ))}
                  <label>
                    Từ khóa, phân cách bằng dấu phẩy
                    <textarea
                      name="keywords"
                      defaultValue={current.keywords.join(", ")}
                    />
                  </label>
                  <fieldset disabled={id === "D13"}>
                    <div className="cmsCols">
                      <label>
                        Danh mục
                        <select name="category" defaultValue={current.subGroup}>
                          {Array.from(
                            new Set(
                              db.signals
                                .filter((x) => x.group === current.group)
                                .map((x) => x.subGroup),
                            ),
                          ).map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Trạng thái
                        <select
                          name="status"
                          defaultValue={current.status}
                          disabled={["T20", "X01"].includes(id)}
                        >
                          <option value="inherited">Kế thừa</option>
                          <option value="proposed">
                            Đề xuất cần thẩm định
                          </option>
                        </select>
                      </label>
                    </div>
                    <div className="cmsChecks">
                      {Object.entries(environments).map(([key, title]) => (
                        <label key={key}>
                          <input
                            type="checkbox"
                            name="env"
                            value={key}
                            defaultChecked={current.environment.some(
                              (x) => x === key,
                            )}
                          />
                          {title}
                        </label>
                      ))}
                      <label>
                        <input
                          name="urgent"
                          type="checkbox"
                          defaultChecked={current.isEmergency}
                        />
                        Khẩn cấp
                      </label>
                    </div>
                  </fieldset>
                </fieldset>
                <div className="cmsActions">
                  {notice}
                  <button
                    type="button"
                    disabled={busy || !dirty}
                    onClick={clear}
                  >
                    Hủy sửa
                  </button>
                  <button
                    className="cmsSave"
                    disabled={!dirty || busy || db.mode === "readonly"}
                  >
                    <Save />
                    {busy ? "Đang lưu…" : "Lưu phiếu"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
