"use client";
import {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
} from "react";
import {
  ArrowRight,
  Sparkles,
  Send,
  RotateCw,
  X,
  Maximize2,
} from "lucide-react";
import raw from "../data/signals.json";
import type { DivingSignal as Signal } from "../types/signal";
import { Art, Info } from "./SignalInfo";
import { usePWAInstall } from "../hooks/usePWAInstall";
const data = raw as Signal[];
export const prompts = [
  "Gặp nguy hiểm dưới nước cần làm gì?",
  "Tôi bị chuột rút dưới nước phải xử lý và báo hiệu thế nào?",
  "Dưới nước tối muốn báo quay lại dùng đèn thế nào?",
  "Bị mắc kẹt dưới nước báo dây thế nào?",
];
function useApp() {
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
  useEffect(() => () => active.current?.abort(), []);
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
  return {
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
      <div className={"shell min-h-screen" + (value.light ? " day" : "")}>
        {children}
      </div>
    </Context.Provider>
  );
}
export function AIAssistantDrawer() {
  const { opened, show, ask, A, chat, busy, error, reply, question } =
    useAIModal();
  const chatScrollRef = useRef<HTMLDialogElement>(null);
  const [detail, D] = useState<Signal | null>(null);
  const [zoom, Z] = useState(false);

  const sheet = useRef<HTMLDialogElement>(null);
  const reading = useRef<{ scrollTop: number; scrollY: number } | null>(null);
  const storageKey = "thl_ai_reading";
  const closing = useRef(false);
  function inspect(s: Signal) {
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
      if (next && opened) {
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
  }, [opened]);
  useLayoutEffect(() => {
    const el = chatScrollRef.current;
    if (opened) el?.showModal();
    else el?.close();
  }, [opened]);
  useLayoutEffect(() => {
    const modal = sheet.current;
    if (!modal) return;
    if (detail) {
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
      if (position && chat?.open) {
        chat.scrollTop = position.scrollTop;
        window.scrollTo({ top: position.scrollY, behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [detail]);
  return (
    <>
      <dialog
        aria-label="Trợ lý AI"
        ref={chatScrollRef}
        className="drawer assistant"
        onCancel={(e) => {
          e.preventDefault();
          show(false);
        }}
        onClick={(e) => {
          if (e.target === chatScrollRef.current) show(false);
        }}
      >
        <div>
          <button
            className="exit"
            aria-label="Đóng trợ lý"
            onClick={() => show(false)}
          >
            <X />
          </button>
          <article className="chat">
            <Sparkles />
            <h2>Trợ lý AI Tín Hiệu Lặn</h2>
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
                        <button key={i} onClick={() => inspect(s)}>
                          {x}
                        </button>
                      ) : (
                        x
                      );
                    })}
            </div>
          </article>
        </div>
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
