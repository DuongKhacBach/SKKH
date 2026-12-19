"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Waves,
  Sun,
  Moon,
  Search,
  Hand,
  Flashlight,
  Handshake,
  LayoutGrid,
  Cable,
  X,
  Layers,
  BookOpen,
  Sparkles,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  TriangleAlert,
  Send,
  Bookmark,
  Maximize2,
  RotateCw,
} from "lucide-react";
import Fuse from "fuse.js";
import { motion } from "framer-motion";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";
import raw from "../data/signals.json";
import type { DivingSignal as Signal } from "../types/signal";
const data = raw as Signal[];
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .trim();
const fuse = new Fuse(
  data.map((s) => ({
    s,
    id: s.id,
    name: norm(s.name),
    body: norm(
      [
        s.groupName,
        s.subGroup,
        s.meaning,
        s.howTo,
        s.response,
        ...s.keywords,
      ].join(" "),
    ),
  })),
  { keys: ["id", "name", "body"], ignoreLocation: true, threshold: 0.27 },
);
const find = (q: string) =>
  norm(q) ? fuse.search(norm(q)).map((v) => v.item.s) : data;
const groups = ["", "T", "D", "A", "X"];
function Art({ s }: { s: Signal }) {
  const [failed, fail] = useState("");
  return failed === s.id ? (
    <svg viewBox="0 0 200 160">
      <circle cx="100" cy="80" r="60" stroke="cyan" fill="none" />
      <path d="M10 80H60M140 80H190M100 0V40M100 120V160" stroke="cyan" />
      <text x="100" y="85" fill="cyan" textAnchor="middle">
        {s.id}
      </text>
    </svg>
  ) : (
    <Image
      unoptimized
      src={s.imageUrl}
      alt={"Minh họa " + s.id}
      width={480}
      height={480}
      onError={() => fail(s.id)}
    />
  );
}
function Info({ s }: { s: Signal }) {
  return (
    <div className="info">
      <code>
        {s.id} · {s.groupName}
      </code>
      <h2>{s.name}</h2>
      {s.status === "proposed" && <strong>Đề xuất cần thẩm định</strong>}
      {s.direction ? (
        <>
          <b>↓ Gửi xuống</b>
          {s.direction.surfaceToDiver}
          <b>↑ Gửi lên</b>
          {s.direction.diverToSurface}
        </>
      ) : (
        <>
          <b>Cách thực hiện</b>
          {s.howTo}
          <b>Ý nghĩa</b>
          {s.meaning}
        </>
      )}
      <b>Phản hồi</b>
      {s.response}
      <aside>
        <b>⚠ Lưu ý & điểm dễ nhầm</b>
        {s.warnings}
      </aside>
      <small>{s.source}</small>
    </div>
  );
}
export default function Home() {
  const [light, L] = useState(false),
    [tab, T] = useState(0),
    [group, G] = useState(""),
    [q, Q] = useState(""),
    [quick, K] = useState<string | null>(null),
    [detail, D] = useState<Signal | null>(null),
    [zoom, Z] = useState(false),
    [index, I] = useState(0),
    [back, B] = useState(false),
    [saved, S] = useState<string[]>([]),
    [ask, A] = useState(""),
    [reply, R] = useState(""),
    [busy, U] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        Z(false);
        D(null);
        K("");
      }
    };
    window.addEventListener("keydown", key);
    queueMicrotask(() => {
      L(localStorage.mode === "day");
      S(JSON.parse(localStorage.saved || "[]"));
    });
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((r) =>
          r.active?.postMessage(
            performance
              .getEntriesByType("resource")
              .map((e) => e.name)
              .filter((x) => x.startsWith(location.origin + "/_next/static/")),
          ),
        );
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (detail || quick !== null) dialog.current?.showModal();
    else dialog.current?.close();
  }, [detail, quick]);
  const list = find(q).filter(
    (s) =>
      !group ||
      (group === "!"
        ? s.isEmergency
        : group === "*"
          ? saved.includes(s.id)
          : s.group === group),
  );
  const card = list[index % list.length];
  function close() {
    if (zoom) Z(false);
    else if (detail) D(null);
    else K(null);
  }
  async function chat() {
    if (!ask.trim() || busy) return;
    U(true);
    R("");
    try {
      const res = await fetch("/api/chat", { method: "POST", body: ask });
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        R((t) => t + value);
      }
    } catch {
      R("Cần kết nối mạng để dùng trợ lý.");
    } finally {
      U(false);
    }
  }
  return (
    <div className={twMerge(clsx("shell min-h-screen", light && "day"))}>
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="brand">
            <Waves />
            Tín hiệu lặn
          </div>
          <nav>
            {[BookOpen, Layers, Sparkles].map((Icon, i) => (
              <button
                key={i}
                className={tab === i ? "on" : ""}
                onClick={() => {
                  T(i);
                  B(false);
                }}
              >
                <Icon />
                {["Thư viện", "Flashcard", "Trợ lý AI"][i]}
              </button>
            ))}
          </nav>
          <section>
            <button aria-label="Tìm nhanh" onClick={() => K("")}>
              <Search />
              <kbd>Ctrl K</kbd>
            </button>
            <button
              aria-label="Đổi giao diện"
              onClick={() => {
                L(!light);
                localStorage.mode = light ? "night" : "day";
              }}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </section>
        </div>
      </header>
      <main className="wrap">
        <motion.div
          key={tab}
          initial={{ opacity: 0.6, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="hero">
            <code> PCCC & CNCH　 /　 HUẤN LUYỆN LẶN</code>
            <h1>
              {["Thư viện tín hiệu", "Ôn tập Flashcard", "Trợ lý AI"][tab]}
            </h1>
            <p>
              {
                [
                  "Tra cứu 63 tín hiệu lặn theo mã, thao tác hoặc tình huống.",
                  "Chọn nhóm, quan sát hình và lật thẻ để đối chiếu.",
                  "Hỏi về 63 phiếu trong thư viện. Bấm vào mã để xem bản gốc.",
                ][tab]
              }
            </p>
          </div>
          {tab !== 2 ? (
            <>
              <label>
                <Search />
                <input
                  value={q}
                  onChange={(e) => {
                    Q(e.target.value);
                    I(0);
                    B(false);
                  }}
                  placeholder="Tìm mã, tên hoặc tình huống…"
                />
                {q && (
                  <button onClick={() => Q("")}>
                    <X />
                  </button>
                )}
              </label>
              <div className="filters">
                {[
                  LayoutGrid,
                  Hand,
                  Cable,
                  Flashlight,
                  Handshake,
                  TriangleAlert,
                  Bookmark,
                ].map((Icon, i) => {
                  const g = [...groups, "!", "*"][i];
                  return (
                    <button
                      key={i}
                      className={clsx(group === g && "on", i === 5 && "danger")}
                      onClick={() => {
                        G(g);
                        I(0);
                        B(false);
                      }}
                    >
                      <Icon />
                      {
                        [
                          "Tất cả",
                          "Tay",
                          "Dây",
                          "Ánh sáng",
                          "Tiếp xúc",
                          "Khẩn cấp",
                          "Đã lưu",
                        ][i]
                      }
                      {i < 5 && <small>{[63, 35, 13, 10, 5][i]}</small>}
                    </button>
                  );
                })}
              </div>
              {!card ? (
                <p>
                  Không có thẻ phù hợp.{" "}
                  <button
                    onClick={() => {
                      G("");
                      Q("");
                    }}
                  >
                    Xem tất cả
                  </button>
                </p>
              ) : tab === 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
                  {list.map((s, i) => (
                    <motion.article
                      key={s.id}
                      initial={{ y: 6 }}
                      animate={{ y: 0 }}
                      transition={{ delay: Math.min(i, 8) * 0.025 }}
                    >
                      <button className="tile" onClick={() => D(s)}>
                        <div className="art">
                          <Art s={s} />
                          <code className={s.isEmergency ? "danger" : ""}>
                            {s.id}
                          </code>
                        </div>
                        <div className="caption">
                          <small>{s.groupName}</small>
                          <ArrowUpRight />
                          <h3>{s.name}</h3>
                          {s.status === "proposed" && (
                            <strong>Đề xuất cần thẩm định</strong>
                          )}
                          {s.isEmergency && (
                            <small className="danger">Khẩn cấp</small>
                          )}
                        </div>
                      </button>
                      <button
                        className="save"
                        aria-label={"Lưu " + s.id}
                        aria-pressed={saved.includes(s.id)}
                        onClick={() => {
                          const v = saved.includes(s.id)
                            ? saved.filter((x) => x !== s.id)
                            : [...saved, s.id];
                          S(v);
                          localStorage.saved = JSON.stringify(v);
                        }}
                      >
                        <Bookmark
                          fill={saved.includes(s.id) ? "currentColor" : "none"}
                        />
                      </button>
                    </motion.article>
                  ))}
                </div>
              ) : (
                <div className="deck">
                  <section>
                    {[-1, 0, 1].map((i) => (
                      <button
                        key={i}
                        onClick={() => {
                          if (i) {
                            I((index + i + list.length) % list.length);
                            B(false);
                          } else B(!back);
                        }}
                      >
                        {i < 0 ? (
                          <ChevronLeft />
                        ) : i ? (
                          <ChevronRight />
                        ) : (
                          <>
                            <RotateCw />
                            Lật thẻ · {(index % list.length) + 1}/{list.length}
                          </>
                        )}
                      </button>
                    ))}
                  </section>
                  <motion.article
                    key={card.id}
                    animate={{ rotateY: back ? 180 : 0 }}
                    transition={{ duration: 0.45 }}
                  >
                    <div
                      className="face"
                      style={{ transform: back ? "rotateY(180deg)" : "none" }}
                    >
                      {back ? (
                        <Info s={card} />
                      ) : (
                        <button onClick={() => B(true)}>
                          <Art s={card} />
                        </button>
                      )}
                    </div>
                  </motion.article>
                </div>
              )}
            </>
          ) : (
            <article className="chat">
              <Sparkles />
              <h2>Bạn muốn tra cứu tín hiệu nào?</h2>
              <div className="filters">
                {[
                  "D10 gửi xuống nghĩa là gì?",
                  "Phân biệt T18 và T24",
                  "Lưu ý khi dùng X03",
                ].map((x) => (
                  <button key={x} onClick={() => A(x)}>
                    {x}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  chat();
                }}
              >
                <label>
                  <input
                    placeholder="Nhập câu hỏi…"
                    maxLength={1200}
                    value={ask}
                    onChange={(e) => A(e.target.value)}
                  />
                  <button disabled={busy} aria-label="Gửi">
                    <Send />
                  </button>
                </label>
              </form>
              <div className="answer" aria-live="polite">
                {busy && !reply
                  ? "Đang tra cứu…"
                  : reply.split(/(\[[TDAX]\d\d\])/).map((x, i) => {
                      const s = data.find((y) => "[" + y.id + "]" === x);
                      return s ? (
                        <button key={i} onClick={() => D(s)}>
                          {x}
                        </button>
                      ) : (
                        x
                      );
                    })}
              </div>
            </article>
          )}
          <footer>
            Tài liệu huấn luyện · Bản rà soát 2026. Đối chiếu quy ước của tổ lặn
            trước khi thực hành.
          </footer>
        </motion.div>
      </main>
      <dialog
        ref={dialog}
        className={zoom ? "zoom" : detail ? "drawer" : ""}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <motion.div
          key={detail?.id || "search"}
          initial={{ opacity: 0.5, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <button className="exit" onClick={close} aria-label="Đóng">
            <X />
          </button>
          {detail ? (
            <>
              <button className="preview" onClick={() => Z(!zoom)}>
                <Art s={detail} />
                <Maximize2 />
              </button>
              {!zoom && <Info s={detail} />}
            </>
          ) : quick !== null ? (
            <div className="palette">
              <label>
                <Search />
                <input
                  autoFocus
                  value={quick}
                  placeholder="Tìm nhanh…"
                  onChange={(e) => K(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") D(find(quick)[0] || null);
                  }}
                />
              </label>
              {find(quick).map((s) => (
                <button key={s.id} onClick={() => D(s)}>
                  <code>{s.id}</code>
                  {s.name}
                </button>
              ))}
              {!find(quick).length && "Không tìm thấy"}
            </div>
          ) : null}
        </motion.div>
      </dialog>
    </div>
  );
}
