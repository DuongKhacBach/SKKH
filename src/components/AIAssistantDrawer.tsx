"use client";
import { unpack } from "../lib/ai/citations";
import { disclaimer } from "../lib/ai/systemPrompt";
import { BrandLogo, BrandText } from "./BrandLogo";
import { ChatControls } from "./ChatControls";
import { modelLabel, type ChatModel } from "../lib/ai/models";
import { sources } from "../data/publicSafety";
import {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Square,
  ArrowRight,
  PanelRightClose,
  MessageSquarePlus,
  Send,
  RotateCw,
  X,
  Maximize2,
} from "lucide-react";
import type { DivingSignal as Signal } from "../types/signal";
import { Art, Info } from "./SignalInfo";
import { usePWAInstall } from "../hooks/usePWAInstall";
export const prompts = [
  "Gặp nguy hiểm dưới nước cần làm gì?",
  "Tôi bị chuột rút dưới nước phải xử lý và báo hiệu thế nào?",
  "Dưới nước tối muốn báo quay lại dùng đèn thế nào?",
  "Bị mắc kẹt dưới nước báo dây thế nào?",
];
const widthKey = "thl_ai_sidebar_width";
const clampWidth = (value: number) => Math.max(340, Math.min(560, value));
function useApp() {
  const [model, selectModel] = useState<ChatModel>("helium");
  const [vipUntil, setVipUntil] = useState(0);
  const [actual, answeredBy] = useState("");
  const vip = vipUntil > 0;
  useEffect(() => {
    if (!vipUntil) return;
    const timer = setTimeout(
      () => setVipUntil(0),
      Math.max(0, vipUntil - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [vipUntil]);
  const [desktop, setDesktop] = useState(false);
  const [width, setWidth] = useState(400);
  const [dragging, drag] = useState(false);
  const openSignal = useRef<(signal: Signal) => void>(() => {});
  const [past, archive] = useState<{ question: string; reply: string }[]>([]);
  const [turn, newTurn] = useState(0);
  const [opened, show] = useState(false);
  const [tab, T] = useState(-1);
  const navigate = useRef<(tab: number) => void>(() => {});
  const [light, L] = useState(false);
  const pwa = usePWAInstall();
  const [question, setQuestion] = useState(""),
    [ask, A] = useState(""),
    [reply, R] = useState(""),
    [busy, U] = useState(false),
    [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const media = matchMedia("(min-width: 1024px)");
    const sync = () => {
      setDesktop(media.matches);
      drag(false);
    };
    const shortcut = (e: KeyboardEvent) => {
      if (
        media.matches &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "i" &&
        !e.altKey &&
        !e.repeat
      ) {
        e.preventDefault();
        show((v) => !v);
      }
    };
    queueMicrotask(() => {
      sync();
      try {
        const saved = Number(localStorage.getItem(widthKey));
        if (saved && Number.isFinite(saved)) setWidth(clampWidth(saved));
      } catch {
        // Keep the default width when storage is blocked.
      }
    });
    media.addEventListener("change", sync);
    window.addEventListener("keydown", shortcut);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    if (!desktop || dragging) return;
    try {
      localStorage.setItem(widthKey, String(width));
    } catch {
      // The in-memory width still works in private browsing.
    }
  }, [desktop, dragging, width]);
  function resize(n: number) {
    setWidth(clampWidth(n));
  }
  function reset() {
    active.current?.abort();
    active.current = null;
    archive([]);
    answeredBy("");
    setQuestion("");
    A("");
    R("");
    U(false);
    setError("");
  }
  useEffect(() => () => active.current?.abort(), []);
  async function chat(message = ask) {
    if (!message.trim() || active.current) return;
    const history = [
      ...past,
      ...(question && reply ? [{ question, reply }] : []),
    ]
      .slice(-5)
      .map((h) => ({
        question: h.question,
        reply: unpack(h.reply).text.slice(0, 2500),
      }));
    if (question && reply) archive((items) => [...items, { question, reply }]);
    newTurn((t) => t + 1);
    const controller = new AbortController();
    active.current = controller;
    const timer = setTimeout(() => controller.abort(), 25000);
    answeredBy("");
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
            body: JSON.stringify({ message, history, model, vip }),
            signal: controller.signal,
            headers: {
              "x-chat-mode": mode,
              "Content-Type": "application/json",
            },
          });
          if (active.current !== controller) return;
          if (!res.ok) {
            if (res.status === 401 && vip) setVipUntil(0);
            const problem = await res.json().catch(() => null);
            if (!problem?.error && mode === "stream" && res.status >= 500)
              continue;
            if (active.current !== controller) return;
            setError(problem?.error || "Máy chủ trả lỗi HTTP " + res.status);
            return;
          }
          if (!res.body) throw Error("Empty");
          answeredBy(res.headers.get("x-chat-model") || "");
          const reader = res.body.getReader(),
            decoder = new TextDecoder();
          let result = "";
          while (true) {
            const { done, value } = await reader.read();
            if (active.current !== controller) return;
            result += decoder.decode(value, { stream: !done });
            let current = result.split("[CHAT_RESET]").at(-1) || "";
            const switched = current.match(/^\[CHAT_MODEL=([\w.-]+)\]/);
            if (switched) {
              answeredBy(switched[1]);
              current = current.slice(switched[0].length);
            } else if (current.startsWith("[CHAT_MODEL=")) continue;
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
          if (active.current !== controller) return;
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
      if (active.current !== controller) return;
      R("");
      setError(
        controller.signal.aborted
          ? "Đã hết thời gian chờ 25 giây."
          : "Mất kết nối. Kiểm tra mạng rồi thử lại.",
      );
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        U(false);
      }
    }
  }
  return {
    model,
    selectModel,
    vip,
    setVipUntil,
    actual,
    desktop,
    docked: desktop && opened,
    width,
    resize,
    dragging,
    drag,
    openSignal,
    past,
    turn,
    stop() {
      active.current?.abort();
      active.current = null;
      U(false);
    },
    reset,
    opened,
    show,
    ask,
    A,
    chat,
    busy,
    error,
    reply,
    question,
    tab,
    T,
    navigate,
    light,
    L,
    pwa,
  };
}
const Context = createContext<ReturnType<typeof useApp> | null>(null);
export function useAIModal() {
  const value = useContext(Context);
  if (!value) throw Error("Missing AIProvider");
  return value;
}
export function AIProvider({ children }: { children: React.ReactNode }) {
  const value = useApp();
  return (
    <Context.Provider value={value}>
      <div
        style={{ "--dock-width": value.width + "px" } as React.CSSProperties}
        className={[
          "shell min-h-screen",
          value.light ? "day" : "",
          value.docked ? "split" : "",
          value.dragging ? "resizing" : "",
        ].join(" ")}
      >
        {children}
      </div>
    </Context.Provider>
  );
}
export function AIAssistantDrawer({ data }: { data: Signal[] }) {
  const {
    model,
    selectModel,
    vip,
    setVipUntil,
    actual,
    opened,
    show,
    ask,
    A,
    chat,
    busy,
    error,
    reply,
    question,
    desktop,
    docked,
    width,
    resize,
    drag,
    openSignal,
    past,
    turn,
    stop,
    reset,
  } = useAIModal();
  const panel = useRef<HTMLDivElement>(null);
  const lastTurn = useRef(0);
  useLayoutEffect(() => {
    if (docked && turn !== lastTurn.current) {
      lastTurn.current = turn;
      const box = panel.current;
      if (box) box.scrollTop = box.scrollHeight;
    }
  }, [turn, docked]);
  const reading = useRef<{ scrollTop: number; scrollY: number } | null>(null);
  const mobileDialog = useRef<HTMLDialogElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const follow = useRef(true);
  const [above, setAbove] = useState(false);
  useLayoutEffect(() => {
    if (!opened || desktop) return;
    const el = mobileDialog.current!,
      v = window.visualViewport;
    function fit() {
      el.style.height = v ? v.height + "px" : "100dvh";
      el.style.top = (v?.offsetTop || 0) + "px";
    }
    fit();
    v?.addEventListener("resize", fit);
    v?.addEventListener("scroll", fit);
    return () => {
      v?.removeEventListener("resize", fit);
      v?.removeEventListener("scroll", fit);
    };
  }, [opened, desktop]);
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 112) + "px";
  }, [ask, opened, desktop]);
  useLayoutEffect(() => {
    const box = chatScrollRef.current;
    follow.current = true;
    if (box) box.scrollTop = box.scrollHeight;
  }, [turn]);
  useLayoutEffect(() => {
    const box = chatScrollRef.current;
    if (box && follow.current && !reading.current)
      box.scrollTop = box.scrollHeight;
  }, [reply]);

  const [detail, D] = useState<Signal | null>(null);
  const [zoom, Z] = useState(false);

  const sheet = useRef<HTMLDialogElement>(null);

  const storageKey = "thl_ai_reading";
  const closing = useRef(false);
  function inspect(s: Signal) {
    if (desktop) {
      openSignal.current(s);
      return;
    }
    const chat = chatScrollRef.current;
    if (!chat || sheet.current?.open) return;
    reading.current = { scrollTop: chat.scrollTop, scrollY: window.scrollY };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(reading.current));
    } catch {
      /* Private browsing can disable storage. */
    }
    history.pushState(
      { ...history.state, aiQuickView: s.id },
      "",
      location.href,
    );
    D(s);
  }
  function dismiss() {
    if (closing.current) return;
    if (history.state?.aiQuickView) {
      closing.current = true;
      history.back();
    } else D(null);
  }
  useEffect(() => {
    const onBack = (event: PopStateEvent) => {
      closing.current = false;
      const next = data.find((s) => s.id === event.state?.aiQuickView);
      if (next && opened && !desktop) {
        D(next);
        return;
      }
      if (sheet.current?.open) {
        Z(false);
        D(null);
      }
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [opened, desktop, data]);
  useLayoutEffect(() => {
    const el = mobileDialog.current;
    if (opened && !desktop) el?.showModal();
    else el?.close();
  }, [opened, desktop]);
  useLayoutEffect(() => {
    const modal = sheet.current;
    if (!modal) return;
    if (detail && !desktop) {
      modal.showModal();
      return;
    }
    if (!modal.open) return;
    modal.close();
    const frame = requestAnimationFrame(() => {
      let position = reading.current;
      try {
        if (!position)
          position = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        sessionStorage.removeItem(storageKey);
      } catch {
        /* In-memory position remains available. */
      }
      const chat = chatScrollRef.current;
      if (position && chat && mobileDialog.current?.open) {
        chat.scrollTop = position.scrollTop;
        window.scrollTo({ top: position.scrollY, behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [detail, desktop]);
  function answer(raw: string, pending = false) {
    const { text: reply, links } = unpack(raw);
    const cited = data.filter((s) =>
      new RegExp("\\b" + s.id + "\\b").test(reply),
    );
    const refs = [
      ...links,
      ...Object.values(sources)
        .filter(([, uri]) => reply.includes(uri))
        .map(([title, uri]) => ({ title, uri })),
    ];
    return (
      <div className="answer" aria-live="polite">
        {pending && !reply
          ? "Đang trả lời…"
          : reply
              .replace(/\*\*|__|^#{1,6}\s+|`/gm, "")
              .replace(/^\s*[-*] /gm, "• ")
              .replace(/\b([TDAX]\d\d)\b(?!\])/g, "[$1]")
              .split(/(https:\/\/[^\s)]+|\[[TDAX]\d\d\])/)
              .map((x, i) => {
                const source = Object.values(sources).find(
                  ([, url]) => url === x,
                );
                if (source)
                  return (
                    <a
                      key={i}
                      className="underline"
                      style={{ color: "var(--cyan)" }}
                      target="_blank"
                      rel="noopener noreferrer"
                      href={source[1]}
                      aria-label={"Đọc nguồn " + source[0]}
                    >
                      Đọc tài liệu ↗
                    </a>
                  );
                const s = data.find((y) => "[" + y.id + "]" === x);
                return s ? (
                  <button key={i} onClick={() => inspect(s)}>
                    {x}
                  </button>
                ) : (
                  x
                );
              })}
        {!pending && (cited.length > 0 || refs.length > 0) && (
          <div className="mt-3 border-t border-current/15 pt-2 text-sm whitespace-normal">
            <strong>
              {links.some((c) =>
                c.uri.startsWith("https://www.google.com/search?"),
              )
                ? "Liên kết tham khảo"
                : "Nguồn đối chiếu"}
            </strong>
            <div className="mt-1 flex flex-wrap gap-1">
              {cited.map((s) => (
                <button key={s.id} onClick={() => inspect(s)}>
                  [{s.id}]
                </button>
              ))}
            </div>
            {[...new Map(refs.map((c) => [c.uri, c])).values()].map((c) => (
              <a
                className="block break-words underline text-[var(--cyan)]"
                key={c.uri}
                href={c.uri}
                target="_blank"
                rel="noopener noreferrer"
              >
                {c.title} ↗
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }
  const controls = opened && (
    <ChatControls
      model={model}
      select={selectModel}
      vip={vip}
      setVipUntil={setVipUntil}
      busy={busy}
      onText={(text) =>
        A((current) => (current.trimEnd() + " " + text).trim().slice(0, 1200))
      }
    />
  );
  const promptsList = (
    <div className="prompts">
      {prompts.map((x) => (
        <button key={x} disabled={busy} onClick={() => chat(x)}>
          {x}
          <ArrowRight />
        </button>
      ))}
    </div>
  );
  const form = (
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
  );
  const transcript = (
    <>
      {past.map((item, i) => (
        <div key={i}>
          <b className="question">{item.question}</b>
          {answer(item.reply)}
        </div>
      ))}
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
      {actual && !error && (
        <small className="answerModel" role="status">
          {modelLabel(actual)}
        </small>
      )}
      {answer(reply, busy)}
    </>
  );
  return (
    <>
      {desktop && (
        <div
          role="complementary"
          aria-label="Trợ lý AI"
          className="aiDock"
          hidden={!opened}
        >
          <div
            className="resizeEdge"
            role="separator"
            aria-label="Độ rộng trợ lý"
            aria-orientation="vertical"
            tabIndex={0}
            aria-valuemin={340}
            aria-valuemax={560}
            aria-valuenow={width}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                resize(width + (e.key === "ArrowLeft" ? 10 : -10));
              }
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag(true);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(document.documentElement.clientWidth - e.clientX);
            }}
            onLostPointerCapture={() => drag(false)}
            onDoubleClick={() => resize(400)}
          />
          <div className="dockBar">
            <BrandLogo size={32} />
            <b>Trợ lý AI</b>
            <button
              title="Cuộc trò chuyện mới"
              aria-label="Cuộc trò chuyện mới"
              onClick={reset}
            >
              <MessageSquarePlus />
              Mới
            </button>
            <button
              title="Đóng trợ lý (Ctrl + I)"
              aria-label="Đóng trợ lý"
              onClick={() => show(false)}
            >
              <PanelRightClose />
            </button>
          </div>
          {controls}
          <div className="dockScroll" ref={panel}>
            {!question && (
              <>
                <h2>Tôi có thể giúp gì cho đồng chí hôm nay?</h2>
                {promptsList}
              </>
            )}
            {transcript}
          </div>
          {form}
          <p className="px-4 pb-2 text-xs text-center text-[var(--muted)]">
            {disclaimer}
          </p>
        </div>
      )}
      <dialog
        aria-label="Trợ lý AI"
        ref={mobileDialog}
        className="drawer assistant"
        onCancel={(e) => {
          e.preventDefault();
          show(false);
        }}
      >
        {!desktop && (
          <>
            <div className="mobileBar">
              <BrandLogo size={32} />
              <strong>Trợ lý AI</strong>
              <i aria-hidden="true" />
              <button
                title="Cuộc trò chuyện mới"
                aria-label="Cuộc trò chuyện mới"
                onClick={() => {
                  reset();
                  setAbove(false);
                  follow.current = true;
                  if (chatScrollRef.current)
                    chatScrollRef.current.scrollTop = 0;
                }}
              >
                <MessageSquarePlus />
              </button>
              <button aria-label="Đóng trợ lý" onClick={() => show(false)}>
                <X />
              </button>
            </div>
            {controls}
            <div
              className="mobileMessages"
              ref={chatScrollRef}
              onScroll={(e) => {
                const box = e.currentTarget;
                follow.current =
                  box.scrollHeight - box.clientHeight - box.scrollTop < 48;
                setAbove(!follow.current);
              }}
            >
              {!question ? (
                <div className="mobileWelcome">
                  <BrandLogo size={56} />
                  <h2>Tôi có thể giúp gì cho đồng chí hôm nay?</h2>
                  <p>
                    Trợ lý AI <BrandText />
                  </p>
                  {promptsList}
                </div>
              ) : (
                transcript
              )}
            </div>
            <form
              className="mobileComposer"
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy) chat();
              }}
            >
              {above && (
                <button
                  type="button"
                  className="latest"
                  aria-label="Cuộn xuống mới nhất"
                  onClick={() => {
                    const box = chatScrollRef.current;
                    if (box)
                      box.scrollTo({
                        top: box.scrollHeight,
                        behavior: "smooth",
                      });
                  }}
                >
                  <ArrowDown />
                </button>
              )}
              <div>
                <textarea
                  ref={input}
                  rows={1}
                  maxLength={1200}
                  aria-label="Câu hỏi"
                  placeholder="Nhập câu hỏi của đồng chí…"
                  value={ask}
                  onChange={(e) => A(e.target.value)}
                />
                {busy ? (
                  <button
                    key="stop"
                    type="button"
                    aria-label="Dừng"
                    onClick={stop}
                  >
                    <Square fill="currentColor" size={15} />
                  </button>
                ) : (
                  <button key="send" disabled={!ask.trim()} aria-label="Gửi">
                    <ArrowUp />
                  </button>
                )}
              </div>
              <p>{disclaimer}</p>
            </form>
          </>
        )}
      </dialog>
      <dialog
        className={zoom ? "zoom aiSheet" : "drawer aiSheet"}
        aria-label="Phiếu xem nhanh"
        ref={sheet}
        onClick={(e) => {
          if (e.target === sheet.current) dismiss();
        }}
        onCancel={(e) => {
          e.preventDefault();
          if (zoom) Z(false);
          else dismiss();
        }}
      >
        {detail && (
          <div>
            <button className="backToChat" onClick={dismiss}>
              <X />
              Quay lại câu trả lời
            </button>
            <button className="preview" onClick={() => Z(!zoom)}>
              <Art s={detail} />
              <Maximize2 />
            </button>
            {!zoom && <Info s={detail} />}
          </div>
        )}
      </dialog>
    </>
  );
}
