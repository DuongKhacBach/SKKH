"use client";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  LockKeyhole,
  LockKeyholeOpen,
  Mic,
  ArrowRight,
  ArrowUp,
  Square,
  Plus,
  ChevronDown,
  Check,
  Zap,
  Brain,
  AudioLines,
  X,
} from "lucide-react";
import { choices } from "../lib/ai/models";
import type { useAIModal } from "./AIAssistantDrawer";
import { SpeechInput } from "./SpeechInput";

type Panel = "models" | "tools" | "password" | "speech";
const icons = { flash: Zap, helium: Brain, gemini4: AudioLines };

interface Props {
  assistant: Pick<
    ReturnType<typeof useAIModal>,
    | "model"
    | "selectModel"
    | "vip"
    | "setVipUntil"
    | "busy"
    | "ask"
    | "A"
    | "chat"
    | "stop"
    | "desktop"
  >;
  onSend?: () => void;
}

export function ChatControls({ assistant, onSend }: Props) {
  const {
    model,
    selectModel,
    vip,
    setVipUntil,
    busy,
    ask,
    A,
    chat,
    stop,
    desktop,
  } = assistant;
  const quick = !!onSend;
  const [panel, open] = useState<Panel | null>(null);
  const popupId = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  const selected = choices.find((c) => c.id === model)!;
  const [message, notify] = useState("");
  const [pending, wait] = useState(false);
  const password = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  useLayoutEffect(() => {
    const field = input.current!;
    const resize = () => {
      field.style.height = "auto";
      field.style.height = Math.min(field.scrollHeight, 112) + "px";
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(field.parentElement!);
    return () => observer.disconnect();
  }, [ask]);

  function toggle(next: Panel, button: HTMLButtonElement) {
    notify("");
    trigger.current = button;
    open(panel === next ? null : next);
  }
  function close() {
    open(null);
    notify("");
    trigger.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!panel) return;
    const box = popup.current!;
    const rect = root.current!.getBoundingClientRect();
    const below =
      quick && rect.top < 270 && window.innerHeight - rect.bottom > rect.top;
    box.classList.toggle("below", below);
    const target =
      box.querySelector<HTMLElement>('input, [aria-checked="true"]') ??
      box.querySelector("button");
    target?.focus({ preventScroll: true });
  }, [panel, quick]);
  useEffect(() => {
    if (!panel) return;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) open(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [panel]);

  async function changeAccess(event?: FormEvent) {
    event?.preventDefault();
    if (pending || busy) return;
    const body = vip
      ? undefined
      : JSON.stringify({ password: password.current?.value });
    if (password.current) password.current.value = "";
    notify("");
    wait(true);
    const controller = new AbortController();
    active.current = controller;
    try {
      const response = await fetch("/api/chat/vip", {
        method: vip ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(10000),
        ]),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        notify(result.error || "Không thể đổi chế độ.");
        password.current?.focus();
        return;
      }
      setVipUntil(vip ? 0 : Date.now() + 30 * 60000);
      close();
    } catch {
      notify("Không thể đổi chế độ. Kiểm tra kết nối và thử lại.");
    } finally {
      active.current = null;
      wait(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!ask.trim() || busy || pending) return;
    open(null);
    notify("");
    onSend?.();
    void chat();
  }
  return (
    <div className="chatControls" ref={root}>
      <form className="chatBar" onSubmit={submit}>
        <button
          type="button"
          className="chatPlus"
          aria-label={vip ? "Công cụ, VIP đang bật" : "Công cụ"}
          title="Công cụ và VIP"
          disabled={busy || pending}
          aria-controls={panel === "tools" ? popupId : undefined}
          aria-expanded={panel === "tools"}
          onClick={(e) => toggle("tools", e.currentTarget)}
        >
          <Plus />
          {vip && <span>VIP</span>}
        </button>
        <textarea
          ref={input}
          rows={1}
          value={ask}
          maxLength={1200}
          aria-label={onSend ? "Câu hỏi nhanh" : "Câu hỏi"}
          placeholder="Nhập câu hỏi…"
          onFocus={() => {
            open(null);
            notify("");
          }}
          onPointerDown={() => open(null)}
          onChange={(e) => A(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              (desktop || e.ctrlKey || e.metaKey)
            ) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          className="modelTrigger"
          disabled={busy || pending}
          type="button"
          aria-label={"Chọn mô hình, hiện tại " + selected.label}
          title={selected.title}
          aria-haspopup="menu"
          aria-expanded={panel === "models"}
          aria-controls={panel === "models" ? popupId : undefined}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              toggle("models", e.currentTarget);
            }
          }}
          onClick={(e) => toggle("models", e.currentTarget)}
        >
          {selected.label}
          <ChevronDown />
        </button>
        {busy ? (
          <button
            key="stop"
            type="button"
            className="chatSend"
            aria-label="Dừng"
            onClick={stop}
          >
            <Square fill="currentColor" />
          </button>
        ) : ask.trim() ? (
          <button
            key="send"
            className="chatSend"
            type="submit"
            disabled={pending}
            aria-label={onSend ? "Gửi câu hỏi" : "Gửi"}
          >
            <ArrowUp />
          </button>
        ) : (
          <button
            key="mic"
            type="button"
            className="voiceToggle"
            aria-label="Nhập bằng giọng nói"
            title="Nhập bằng giọng nói"
            aria-expanded={panel === "speech"}
            disabled={pending}
            onClick={(e) => toggle("speech", e.currentTarget)}
          >
            <Mic />
          </button>
        )}
      </form>
      {panel && (
        <div ref={popup} id={popupId} className={"chatPopup " + panel}>
          {panel === "models" && (
            <div
              role="menu"
              aria-label="Chọn mô hình"
              onKeyDown={(e) => {
                const items = Array.from(
                  e.currentTarget.querySelectorAll("button"),
                );
                const i = items.indexOf(
                  document.activeElement as HTMLButtonElement,
                );
                const index = {
                  ArrowDown: (i + 1) % items.length,
                  ArrowUp: (i + items.length - 1) % items.length,
                  Home: 0,
                  End: items.length - 1,
                }[e.key];
                if (typeof index === "number") {
                  e.preventDefault();
                  items[index].focus();
                }
              }}
            >
              {choices.map((c) => {
                const Icon = icons[c.id];
                return (
                  <button
                    type="button"
                    key={c.id}
                    role="menuitemradio"
                    aria-checked={model === c.id}
                    aria-label={c.label}
                    disabled={busy}
                    tabIndex={model === c.id ? 0 : -1}
                    title={c.title}
                    onClick={() => {
                      selectModel(c.id);
                      close();
                    }}
                  >
                    <Icon />
                    <span>
                      {c.label}
                      <span>{c.title.split(" · ")[1]}</span>
                    </span>
                    {model === c.id && <Check aria-hidden />}
                  </button>
                );
              })}
            </div>
          )}
          {panel === "tools" && (
            <>
              <button
                type="button"
                disabled={busy || pending}
                onClick={() => (vip ? void changeAccess() : open("password"))}
              >
                {vip ? <LockKeyholeOpen /> : <LockKeyhole />}
                {vip ? "Tắt VIP" : "Mở VIP"}
              </button>
              <button
                type="button"
                disabled={busy || pending}
                onClick={() => open("speech")}
              >
                <Mic />
                Nhập bằng giọng nói
              </button>
            </>
          )}
          {panel === "password" && (
            <form className="vipForm" onSubmit={changeAccess}>
              <div className="panelTitle">
                Mở VIP trong 30 phút{" "}
                <button type="button" aria-label="Hủy mở VIP" onClick={close}>
                  <X />
                </button>
              </div>
              <div>
                <input
                  ref={password}
                  required
                  maxLength={256}
                  type="password"
                  autoComplete="off"
                  placeholder="Mật khẩu quản trị"
                  aria-label="Mật khẩu quản trị"
                />
                <button
                  type="submit"
                  disabled={busy || pending}
                  aria-label="Xác nhận VIP"
                >
                  {pending ? "…" : <ArrowRight />}
                </button>
              </div>
            </form>
          )}
          {panel === "speech" && !busy && (
            <>
              <div className="panelTitle">
                Nhập bằng giọng nói{" "}
                <button type="button" aria-label="Đóng ghi âm" onClick={close}>
                  <X />
                </button>
              </div>
              <SpeechInput
                vip={vip}
                expired={() => setVipUntil(0)}
                onText={(text, label) => {
                  A((current) =>
                    (current.trimEnd() + " " + text).trim().slice(0, 1200),
                  );
                  notify(label);
                  open(null);
                }}
              />
            </>
          )}
          {message && <p role="status">{message}</p>}
        </div>
      )}
      {!panel && message && <p role="status">{message}</p>}
    </div>
  );
}
