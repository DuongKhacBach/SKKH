"use client";
import { useState, useEffect, useRef } from "react";
import { Suspense } from "react";
import { Comparison, RopeRhythmBadge } from "./study";
import { useOffline } from "./offline";
import { categories, CategoryFilter, Pagination } from "./catalog";
import Image from "next/image";
import {
  Waves,
  Star,
  Radio,
  CloudCheck,
  Menu,
  ArrowLeft,
  ArrowRight,
  LifeBuoy,
  Sun,
  Moon,
  Search,
  Hand,
  Flashlight,
  Handshake,
  LayoutGrid,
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
import { searchSignals as find } from "../lib/searchSignals";
import { motion } from "framer-motion";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";
import raw from "../data/signals.json";
import type { DivingSignal as Signal } from "../types/signal";
const data = raw as Signal[];
function Empty({
  query,
  clear,
  ask,
}: {
  query: string;
  clear: () => void;
  ask: () => void;
}) {
  return (
    <div className="empty" role="status">
      <Search />
      <h2>Ký hiệu không tồn tại</h2>
      <p>
        Không tìm thấy mã hoặc ký hiệu nào khớp với «{query}». Hệ thống hiện chỉ
        gồm 4 nhóm mã chuẩn: T (Tay), D (Dây), A (Ánh sáng), X (Tiếp xúc).
      </p>
      <section>
        <button onClick={clear}>Xóa tìm kiếm</button>
        <button className="cta" onClick={ask}>
          Hỏi Trợ lý AI
        </button>
      </section>
    </div>
  );
}
const sets = [
  {
    g: "T",
    icon: Hand,
    title: "Bộ ký hiệu tay",
    text: "T01 – T35 • Kiểm tra & Di chuyển",
  },
  {
    g: "D",
    icon: LifeBuoy,
    title: "Bộ ký hiệu dây",
    text: "D01 – D13 • Giật – Lắc – Kéo (2 chiều)",
  },
  {
    g: "A",
    icon: Flashlight,
    title: "Bộ ký hiệu ánh sáng",
    text: "A01 – A10 • Nước tối & Chiếu sáng tay",
  },
  {
    g: "X",
    icon: Handshake,
    title: "Bộ ký hiệu tiếp xúc",
    text: "X01 – X05 • Vỗ vai & bóp tay — Tiếp xúc trực tiếp",
  },
];
const prompts = [
  "Gặp nguy hiểm dưới nước cần làm gì?",
  "Tôi bị chuột rút dưới nước phải xử lý và báo hiệu thế nào?",
  "Dưới nước tối muốn báo quay lại dùng đèn thế nào?",
  "Bị mắc kẹt dưới nước báo dây thế nào?",
];
const environments = {
  good_visibility: "Tầm nhìn tốt",
  low_visibility: "Tầm nhìn hạn chế",
  surface: "Mặt nước",
};
function Brand() {
  return (
    <span className="brand">
      <Waves />
      <span>
        Tín Hiệu <em>Lặn</em>
      </span>
    </span>
  );
}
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
    <div className="info" data-group={s.group}>
      <code>
        {s.id} · {s.groupName}
      </code>
      <h2>{s.name}</h2>
      <RopeRhythmBadge signal={s} />
      {s.status === "proposed" && <strong>Đề xuất cần thẩm định</strong>}
      {s.direction ? (
        <div className="directions">
          <div className="direction">
            <b>↓ Gửi xuống</b>
            {s.direction.surfaceToDiver}
          </div>
          <div className="direction">
            <b>↑ Gửi lên</b>
            {s.direction.diverToSurface}
          </div>
        </div>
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
      <aside className={s.isEmergency ? "urgent" : ""}>
        <b>⚠ Lưu ý & Điểm dễ nhầm</b>
        {s.warnings}
      </aside>
      <small>{s.source}</small>
    </div>
  );
}
export default function Home() {
  return (
    <Suspense fallback={<p>Đang tải thư viện…</p>}>
      <Library />
    </Suspense>
  );
}
function Library() {
  const availability = useOffline();
  const [comparison, compare] = useState<number | null>(null);
  const [starred, setStarred] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  function saveStars(ids: string[]) {
    setStarred(ids);
    localStorage.setItem("thl_starred_signals", JSON.stringify(ids));
    if (!ids.length) setReview(false);
  }
  const compareButton = (
    <button className="compareBtn" onClick={() => compare(0)}>
      <TriangleAlert />
      Xem bảng so sánh
    </button>
  );
  const [light, L] = useState(false),
    [tab, T] = useState(-1),
    [menu, setMenu] = useState(false),
    [env, setEnv] = useState(""),
    [urgent, setUrgent] = useState(false),
    [onlySaved, setOnlySaved] = useState(false),
    [question, setQuestion] = useState(""),
    [group, G] = useState(""),
    [q, Q] = useState(""),
    [quick, K] = useState<string | null>(null),
    [detail, setDetail] = useState<Signal | null>(null),
    [zoom, Z] = useState(false),
    [index, I] = useState(0),
    [back, B] = useState(false),
    [saved, S] = useState<string[]>([]),
    [ask, A] = useState(""),
    [reply, R] = useState(""),
    [busy, U] = useState(false),
    [error, setError] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(9);
  const top = useRef<HTMLDivElement>(null);
  const groupTitle = sets.find((s) => s.g === group)?.title || "Tất cả ký hiệu";
  const total = group
    ? data.filter((s) => s.group === group).length
    : data.length;
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY >= 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const dialog = useRef<HTMLDialogElement>(null);
  function D(s: Signal | null) {
    if (s) {
      history.pushState(
        { ...history.state, signalSheet: true },
        "",
        "#" + s.id,
      );
      setDetail(s);
    } else if (history.state?.signalSheet) history.back();
    else {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      setDetail(null);
    }
  }
  function go(t: number, g = "") {
    setMenu(false);
    setReview(false);
    T(t);
    G(g);
    setSelected([]);
    setPage(1);
    if (t !== 0 && location.search)
      history.replaceState(history.state, "", location.pathname);
    Q("");
    setEnv("");
    setUrgent(false);
    setOnlySaved(false);
    I(0);
    B(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(location.search);
      if (!params.has("group")) return;
      const g = params.get("group") || "";
      const valid = sets.some((s) => s.g === g) ? g : "";
      const ids = params.get("sub")?.split(",") || [];
      T(0);
      G(valid);
      setSelected(
        categories
          .filter((c) => (!valid || c.group === valid) && ids.includes(c.id))
          .map((c) => c.id),
      );
      Q(params.get("q") || "");
      setEnv(
        Object.keys(environments).find((v) => v === params.get("env")) || "",
      );
      setUrgent(params.has("urgent"));
      setOnlySaved(params.has("saved"));
      setPage(Math.max(1, parseInt(params.get("page") || "1", 10) || 1));
      setSize(
        params.get("size") === "all" ? 0 : params.get("size") === "12" ? 12 : 9,
      );
    };
    queueMicrotask(restore);
    window.addEventListener("popstate", restore);
    const sync = () => {
      setDetail(
        data.find((s) => s.id === location.hash.slice(1).toUpperCase()) || null,
      );
      Z(false);
    };
    queueMicrotask(sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        Z(false);
        if (location.hash) D(null);
        setMenu(false);
        compare(null);
        K("");
      }
    };
    window.addEventListener("keydown", key);
    queueMicrotask(() => {
      L(localStorage.mode === "day");
      S(JSON.parse(localStorage.saved || "[]"));
      try {
        const ids = JSON.parse(
          localStorage.getItem("thl_starred_signals") || "[]",
        );
        if (Array.isArray(ids))
          setStarred(data.filter((s) => ids.includes(s.id)).map((s) => s.id));
      } catch {
        setStarred([]);
      }
    });

    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (detail || quick !== null || comparison !== null) {
      dialog.current?.showModal();
      if (!detail) dialog.current?.querySelector("input")?.focus();
    } else dialog.current?.close();
  }, [detail, quick, comparison]);
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
  }, [detail, zoom]);
  const matches = find(q)
    .filter(
      (s) =>
        (!env || s.environment.some((v) => v === env)) &&
        (!review || starred.includes(s.id)) &&
        (!onlySaved || saved.includes(s.id)),
    )
    .filter((s) => !group || s.group === group)
    .filter(
      (s) =>
        !selected.length ||
        categories.some(
          (c) => selected.includes(c.id) && c.name === s.subGroup,
        ),
    );
  const emergencyCount = matches.filter((s) => s.isEmergency).length;
  const list = urgent ? matches.filter((s) => s.isEmergency) : matches;
  const limit = size || list.length || 1;
  const current = Math.min(page, Math.max(1, Math.ceil(list.length / limit)));
  const start = (current - 1) * limit;
  useEffect(() => {
    if (tab !== 0) return;
    const params = new URLSearchParams({ group: group || "all" });
    if (selected.length) params.set("sub", selected.join(","));
    if (q) params.set("q", q);
    if (env) params.set("env", env);
    if (urgent) params.set("urgent", "1");
    if (onlySaved) params.set("saved", "1");
    if (size !== 9) params.set("size", size === 0 ? "all" : "12");
    params.set("page", String(current));
    const next = "?" + params.toString();
    if (location.search !== next)
      history.replaceState(history.state, "", next + location.hash);
  }, [tab, group, selected, q, env, urgent, onlySaved, size, current]);
  function changePage(n: number) {
    setPage(n);
    requestAnimationFrame(() =>
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  const card = list[index % list.length];
  function markCard(advance: boolean) {
    if (!card) return;
    const exists = starred.includes(card.id);
    saveStars(
      exists && !advance
        ? starred.filter((id) => id !== card.id)
        : exists
          ? starred
          : [...starred, card.id],
    );
    if (advance) {
      I((index + 1) % list.length);
      B(false);
    } else if (review && exists) {
      I(0);
      B(false);
    }
  }
  function close() {
    if (zoom) Z(false);
    else if (detail) D(null);
    else if (comparison !== null) compare(null);
    else K(null);
  }
  function askAbout(query: string) {
    K(null);
    go(2);
    A(query);
  }
  async function chat(message = ask) {
    if (!message.trim() || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const timer = setTimeout(() => controller.abort(), 25000);
    setQuestion(message);
    A("");
    U(true);
    R("");
    setError("");
    try {
      for (const mode of ["stream", "plain"]) {
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            body: message,
            signal: controller.signal,
            headers: { "x-chat-mode": mode },
          });
          if (!res.ok) {
            const problem = await res.json().catch(() => null);
            if (!problem?.error && mode === "stream" && res.status >= 500)
              continue;
            setError(problem?.error || "Máy chủ trả lỗi HTTP " + res.status);
            return;
          }
          if (!res.body) throw Error("Empty");
          const reader = res.body.getReader(),
            decoder = new TextDecoder();
          let result = "";
          while (true) {
            const { done, value } = await reader.read();
            result += decoder.decode(value, { stream: !done });
            const current = result.split("[CHAT_RESET]").at(-1) || "";
            R(
              current.split("[CHAT_ERROR]")[0].replace(/\[CHAT_[A-Z]*\]?$/, ""),
            );
            if (done) break;
          }
          if (
            !result.trim() ||
            (res.headers.get("x-chat-stream") === "1" &&
              !result.endsWith("[CHAT_DONE]"))
          )
            throw Error("Incomplete");
          if (result.includes("[CHAT_ERROR]")) {
            R("");
            setError(
              result
                .split("[CHAT_ERROR]")[1]
                .replace("[CHAT_DONE]", "")
                .trim() || "Phản hồi bị ngắt.",
            );
          }
          return;
        } catch (e) {
          R("");
          if (
            mode === "plain" ||
            controller.signal.aborted ||
            !navigator.onLine
          )
            throw e;
        }
      }
    } catch {
      R("");
      setError(
        controller.signal.aborted
          ? "Đã hết thời gian chờ 25 giây."
          : "Mất kết nối. Kiểm tra mạng rồi thử lại.",
      );
    } finally {
      clearTimeout(timer);
      active.current = null;
      U(false);
    }
  }
  return (
    <div className={twMerge(clsx("shell min-h-screen", light && "day"))}>
      <header
        className={clsx(
          tab === -1 && "overlay",
          tab === -1 && !scrolled && !menu && "transparent",
        )}
      >
        <div className="wrap flex items-center justify-between">
          <button className="logo" onClick={() => go(-1)}>
            <Brand />
          </button>
          <div
            className="primaryNav"
            role="navigation"
            aria-label="Điều hướng chính"
          >
            {["Tra cứu", "Trợ lý AI", "Luyện tập", "Quy ước"].map((name, i) => {
              const dest = [0, 2, 1, 3][i];
              return (
                <button
                  key={name}
                  aria-current={tab === dest ? "page" : undefined}
                  onClick={() => go(dest)}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <section>
            <button
              aria-label="Tìm nhanh"
              onClick={() => {
                setMenu(false);
                K("");
              }}
            >
              <Search />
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
            <button
              aria-expanded={menu}
              className="mobileMenu"
              aria-label="Menu"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </section>
          {menu && (
            <>
              <button
                className="shade"
                aria-label="Đóng menu"
                onClick={() => setMenu(false)}
              />
              <nav>
                {[Search, Sparkles, Layers, BookOpen].map((Icon, i) => (
                  <button key={i} onClick={() => go([0, 2, 1, 3][i])}>
                    <Icon />
                    {
                      [
                        "Tra cứu",
                        "Trợ lý AI",
                        "Luyện tập Flashcard",
                        "Quy ước & Giới thiệu",
                      ][i]
                    }
                  </button>
                ))}
                {availability}
              </nav>
            </>
          )}
        </div>
      </header>
      <main className={tab === -1 ? "landing" : "wrap"}>
        <motion.div
          key={tab}
          initial={{ y: tab === -1 ? 0 : 6 }}
          animate={{ y: 0 }}
        >
          {tab === -1 ? (
            <>
              <div className="ocean">
                <Image
                  alt=""
                  className="divePhoto"
                  src="/images/hero-divers.webp"
                  fill
                  unoptimized
                  preload
                  onError={(e) => {
                    e.currentTarget.style.visibility = "hidden";
                  }}
                />
                <div className="wrap">
                  <div className="glass">
                    <div className="pill">HỌC LIỆU NGHIỆP VỤ • PCCC & CNCH</div>
                    <h1>
                      <span>TÍN HIỆU LẶN</span> CHO LỰC LƯỢNG CẢNH SÁT PCCC VÀ
                      CNCH
                    </h1>
                    <p>
                      Tra cứu tín hiệu dưới nước và luyện cách phối hợp an toàn
                      cùng đồng đội.
                    </p>

                    <div className="actions">
                      <label>
                        <Search />
                        <input
                          type="search"
                          aria-label="Tra cứu tín hiệu"
                          placeholder="Tìm mã, tên hoặc tình huống…"
                          value={q}
                          onChange={(e) => Q(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && list[0]) D(list[0]);
                            if (e.key === "Escape") Q("");
                          }}
                        />
                        <kbd>Ctrl + K</kbd>
                      </label>
                      <div className="heroButtons">
                        <button className="cta" onClick={() => go(2)}>
                          <Sparkles />
                          Hỏi Trợ lý AI
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="wrap landingBody">
                {q.trim() ? (
                  !list.length ? (
                    <Empty
                      query={q}
                      clear={() => Q("")}
                      ask={() => askAbout(q)}
                    />
                  ) : (
                    <article className="results">
                      <button onClick={() => Q("")}>
                        <ArrowLeft />
                        Quay lại · {list.length} kết quả
                      </button>
                      {list.map((s) => (
                        <button key={s.id} onClick={() => D(s)}>
                          <code data-group={s.group}>{s.id}</code>
                          {s.name}
                          <ArrowUpRight />
                        </button>
                      ))}
                    </article>
                  )
                ) : (
                  <>
                    <h2 id="collections" className="choose">
                      Chọn một bộ ký hiệu để bắt đầu
                    </h2>
                    <div className="sets">
                      {sets.map(({ g, icon: Icon, title, text }) => (
                        <button key={g} onClick={() => go(0, g)}>
                          <div>
                            <Icon />
                            <small>
                              {data.filter((s) => s.group === g).length} ký hiệu
                            </small>
                          </div>
                          <h3>{title}</h3>
                          <code>
                            {text.split(" • ")[0].replace(" – ", "–")}
                          </code>
                          <p>{text.split(" • ")[1]}</p>
                          <span>
                            Xem chi tiết <ArrowRight />
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <div className="trust">
                  <div>
                    <Radio />
                    <div>
                      <b>Chuẩn hóa 4 kênh liên lạc</b>
                      <p>Tay – Dây – Ánh sáng – Tiếp xúc</p>
                    </div>
                  </div>
                  <div>
                    <TriangleAlert />
                    <div>
                      <b>Cảnh báo cặp dễ nhầm</b>
                      {compareButton}
                    </div>
                  </div>
                  <div>
                    <CloudCheck />
                    <div>
                      <b>Trợ lý AI & hoạt động offline</b>
                      <p>
                        Tra cứu ngoại tuyến tại bể tập, dùng AI khi có mạng.
                      </p>
                    </div>
                  </div>
                </div>
                <article className="helper">
                  <h2>
                    <Sparkles />
                    Trợ lý AI Tín Hiệu Lặn
                  </h2>
                  <form
                    className="quickAsk"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!busy && ask.trim()) {
                        go(2);
                        chat(ask);
                      }
                    }}
                  >
                    <label>
                      <input
                        aria-label="Câu hỏi nhanh"
                        placeholder="Nhập tình huống hoặc mã ký hiệu…"
                        value={ask}
                        onChange={(e) => A(e.target.value)}
                        maxLength={1200}
                      />
                      <button
                        aria-label="Gửi câu hỏi"
                        disabled={busy || !ask.trim()}
                      >
                        <Send />
                      </button>
                    </label>
                    <small>
                      Tra cứu khép kín trong 63 ký hiệu chuẩn hóa — Tự động
                      trích dẫn mã phiếu.
                    </small>
                  </form>
                  <div className="prompts">
                    {prompts.map((x) => (
                      <button
                        key={x}
                        disabled={busy}
                        onClick={() => {
                          go(2);
                          chat(x);
                        }}
                      >
                        {x}
                        <ArrowRight />
                      </button>
                    ))}
                  </div>
                </article>
              </div>
            </>
          ) : (
            <>
              <button className="home" onClick={() => go(-1)}>
                <ArrowLeft />
                Về trang chủ
              </button>
              <h1>
                {tab === 0 ? (
                  <>
                    {groupTitle} – Có {total} ký hiệu
                  </>
                ) : (
                  [
                    "Tra cứu tín hiệu",
                    "Luyện tập Flashcard",
                    "Trợ lý AI Tín Hiệu Lặn",
                    "Quy ước & Giới thiệu",
                    "Tài liệu đối chiếu",
                  ][tab]
                )}
              </h1>
              {tab === 0 && <p className="updated">[Cập nhật 14/10/2026]</p>}
              {(tab === 0 || tab === 3) && compareButton}
              {tab >= 3 ? (
                <article className="info">
                  {tab === 3 ? (
                    <>
                      <p>
                        Học liệu dành cho lực lượng Cảnh sát PCCC và CNCH. Mỗi
                        mã gồm một chữ chỉ nhóm và hai chữ số chỉ phiếu.
                      </p>
                      {sets.map((s) => (
                        <button key={s.g} onClick={() => go(0, s.g)}>
                          <code>{s.g}</code>
                          {s.title}
                        </button>
                      ))}
                      <aside>
                        Màu đỏ đánh dấu tình huống khẩn cấp. Màu hổ phách nêu
                        điểm dễ nhầm và đề xuất cần thẩm định.
                      </aside>
                    </>
                  ) : (
                    <>
                      <h2>Sáng kiến 2026 · Bản rà soát</h2>
                      <p>
                        63 phiếu được trích từ bản Word đã đánh dấu sửa chữa.
                        Xem nguồn ở cuối từng phiếu.
                      </p>
                      <b>Hệ tín hiệu dây 922н</b>Đọc riêng chiều gửi xuống và
                      gửi lên. Không ghép với quy ước dây của ERDI hoặc Hải quân
                      Mỹ.<b>Ánh sáng và tiếp xúc</b>Các phiếu A02, A03 tham
                      chiếu PADI [3]. X02 và X03 tham chiếu ERDI [5] theo số thứ
                      tự trong bản thảo.
                    </>
                  )}
                </article>
              ) : tab !== 2 ? (
                <>
                  <label>
                    <Search />
                    <input
                      type="search"
                      placeholder="Tìm trong thư viện…"
                      value={q}
                      onChange={(e) => {
                        Q(e.target.value);
                        I(0);
                        setPage(1);
                        B(false);
                      }}
                    />
                  </label>
                  <div className="filters refine">
                    {[LayoutGrid, Hand, LifeBuoy, Flashlight, Handshake].map(
                      (Icon, i) => {
                        const g = sets[i - 1]?.g || "";
                        return (
                          <button
                            key={i}
                            data-group={g}
                            aria-label={sets[i - 1]?.title || "Tất cả"}
                            className={group === g ? "on" : ""}
                            onClick={() => {
                              G(g);
                              setSelected([]);
                              I(0);
                              setPage(1);
                              B(false);
                            }}
                          >
                            <Icon />
                            {
                              ["Tất cả", "Tay", "Dây", "Ánh sáng", "Tiếp xúc"][
                                i
                              ]
                            }
                          </button>
                        );
                      },
                    )}
                    <select
                      aria-label="Môi trường"
                      value={env}
                      onChange={(e) => {
                        setEnv(e.target.value);
                        I(0);
                        setPage(1);
                        B(false);
                      }}
                    >
                      <option value="">Mọi môi trường</option>
                      {Object.entries(environments).map(([v, t]) => (
                        <option key={v} value={v}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <button
                      className={clsx("danger", urgent && "on")}
                      aria-pressed={urgent}
                      onClick={() => {
                        setUrgent(!urgent);
                        I(0);
                        setPage(1);
                        B(false);
                      }}
                    >
                      <TriangleAlert />
                      Tình huống khẩn cấp ({emergencyCount})
                    </button>
                    <button
                      className={onlySaved ? "on" : ""}
                      onClick={() => {
                        setOnlySaved(!onlySaved);
                        I(0);
                        setPage(1);
                        B(false);
                      }}
                    >
                      <Bookmark />
                      Đã lưu
                    </button>
                  </div>
                  {tab === 1 && (
                    <section className="review">
                      <button
                        disabled={!starred.length}
                        aria-pressed={review}
                        className={review ? "on" : ""}
                        onClick={() => {
                          setReview(!review);
                          I(0);
                          B(false);
                        }}
                      >
                        <Star />
                        Ôn thẻ hay quên ({starred.length})
                      </button>
                      {starred.length > 0 && (
                        <button
                          onClick={() => {
                            saveStars([]);
                            I(0);
                            B(false);
                          }}
                        >
                          Xóa danh sách đã thuộc
                        </button>
                      )}
                    </section>
                  )}
                  <div className={tab === 0 ? "catalog" : ""}>
                    {tab === 0 && (
                      <CategoryFilter
                        key={group}
                        title={groupTitle}
                        group={group}
                        selected={selected}
                        onChange={(values) => {
                          setSelected(values);
                          setPage(1);
                        }}
                      />
                    )}
                    <div className="items" ref={top}>
                      {tab === 0 && (
                        <p className="matchCount" aria-live="polite">
                          Đang hiển thị{" "}
                          <b>
                            {list.length} / {total}
                          </b>{" "}
                          ký hiệu
                        </p>
                      )}
                      {!card ? (
                        <Empty
                          query={q || "bộ lọc hiện tại"}
                          clear={() => go(tab, group)}
                          ask={() => askAbout(q)}
                        />
                      ) : tab === 0 ? (
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
                          {list.slice(start, start + limit).map((s, i) => (
                            <motion.article
                              data-group={s.group}
                              key={s.id}
                              initial={{ y: 6 }}
                              animate={{ y: 0 }}
                              transition={{ delay: Math.min(i, 8) * 0.025 }}
                            >
                              <button className="tile" onClick={() => D(s)}>
                                <div className="art">
                                  <Art s={s} />
                                  <code
                                    className={s.isEmergency ? "danger" : ""}
                                  >
                                    {s.id}
                                  </code>
                                </div>
                                <div className="caption">
                                  <small>{s.groupName}</small>
                                  <ArrowUpRight />
                                  <h3>{s.name}</h3>
                                  <RopeRhythmBadge signal={s} />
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
                                  fill={
                                    saved.includes(s.id)
                                      ? "currentColor"
                                      : "none"
                                  }
                                />
                              </button>
                            </motion.article>
                          ))}
                        </div>
                      ) : (
                        <div className="deck">
                          <section
                            className="flashTools"
                            data-group={card.group}
                          >
                            <code>
                              {card.id} · {card.groupName}
                            </code>
                            <button
                              aria-pressed={starred.includes(card.id)}
                              onClick={() => markCard(false)}
                            >
                              <Star
                                fill={
                                  starred.includes(card.id)
                                    ? "currentColor"
                                    : "none"
                                }
                              />
                              Hay quên
                            </button>
                          </section>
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
                                    Lật thẻ · {(index % list.length) + 1}/
                                    {list.length}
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
                              style={{
                                transform: back ? "rotateY(180deg)" : "none",
                              }}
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
                          <button
                            className="repeat"
                            onClick={() => markCard(true)}
                          >
                            Chưa nhớ / Cần ôn lại
                          </button>
                        </div>
                      )}
                      {tab === 0 && list.length > 0 && (
                        <Pagination
                          total={list.length}
                          page={current}
                          size={size}
                          onPage={changePage}
                          onSize={(n) => {
                            setSize(n);
                            setPage(1);
                          }}
                        />
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <article className="chat">
                  <Sparkles />
                  <h2>Bạn muốn tra cứu tín hiệu nào?</h2>
                  <div className="prompts">
                    {prompts.map((x) => (
                      <button key={x} disabled={busy} onClick={() => chat(x)}>
                        {x}
                        <ArrowRight />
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
                  {error && (
                    <aside role="alert">
                      {error}
                      <button onClick={() => chat(question)}>
                        <RotateCw />
                        Thử lại
                      </button>
                    </aside>
                  )}
                  {question && <b className="question">{question}</b>}
                  <div className="answer" aria-live="polite">
                    {busy && !reply
                      ? "Đang tra cứu…"
                      : reply
                          .replace(/\*\*|__|^#{1,6}\s+|`/gm, "")
                          .replace(/^\s*[-*] /gm, "• ")
                          .replace(/\b([TDAX]\d\d)\b(?!\])/g, "[$1]")
                          .split(/(\[[TDAX]\d\d\])/)
                          .map((x, i) => {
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
            </>
          )}
          <footer className={tab === -1 ? "wrap" : ""}>
            <div>
              <button className="logo" onClick={() => go(-1)}>
                <Brand />
              </button>
              <p>Học liệu liên lạc dưới nước cho lực lượng PCCC và CNCH.</p>
            </div>
            <section>
              <button onClick={() => go(3)}>Quy ước mã</button>
              <button onClick={() => go(4)}>Tài liệu đối chiếu</button>
              <button onClick={() => go(1)}>Luyện tập</button>
            </section>
            {availability}
            <p>
              Phục vụ học tập, tra cứu nội bộ; không thay thế quy trình liên lạc
              và phương án bảo đảm an toàn thực tế.
            </p>
          </footer>
        </motion.div>
      </main>{" "}
      <dialog
        ref={dialog}
        className={
          zoom
            ? "zoom"
            : detail
              ? "drawer"
              : comparison !== null
                ? "compareModal"
                : ""
        }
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
          ) : comparison !== null ? (
            <Comparison
              focus={comparison}
              open={(id) => D(data.find((s) => s.id === id) || null)}
            />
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
                  <code data-group={s.group}>{s.id}</code>
                  {s.name}
                </button>
              ))}
              {!find(quick).length && (
                <Empty
                  query={quick}
                  clear={() => K("")}
                  ask={() => askAbout(quick)}
                />
              )}
            </div>
          ) : null}
        </motion.div>
      </dialog>
    </div>
  );
}
