"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LockKeyhole, LockKeyholeOpen, Mic, ArrowRight, X } from "lucide-react";
import { choices, type ChatModel } from "../lib/ai/models";
import { SpeechInput } from "./SpeechInput";

interface Props {
  model: ChatModel;
  select: (model: ChatModel) => void;
  vip: boolean;
  setVipUntil: (until: number) => void;
  busy: boolean;
  onText: (text: string) => void;
}

export function ChatControls({
  model,
  select,
  vip,
  setVipUntil,
  busy,
  onText,
}: Props) {
  const [panel, open] = useState<"password" | "speech" | null>(null);
  const [message, notify] = useState("");
  const [pending, wait] = useState(false);
  const password = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (panel === "password") password.current?.focus();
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
      open(null);
    } catch {
      notify("Không thể đổi chế độ. Kiểm tra kết nối và thử lại.");
    } finally {
      active.current = null;
      wait(false);
    }
  }
  return (
    <div className="chatControls">
      <div className="chatOptions">
        <div className="chatModels" role="group" aria-label="Chọn mô hình">
          {choices.map((c) => (
            <button
              type="button"
              key={c.id}
              disabled={busy || pending}
              aria-pressed={model === c.id}
              title={c.title}
              onClick={() => select(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="chatAccess"
          aria-pressed={vip}
          aria-label={vip ? "Tắt VIP" : "Mở VIP"}
          title={
            vip
              ? "Đang dùng VIP · Bấm để tắt"
              : "Dùng VIP bằng mật khẩu quản trị"
          }
          disabled={busy || pending}
          onClick={() => {
            notify("");
            if (vip) {
              open(null);
              void changeAccess();
            } else open(panel === "password" ? null : "password");
          }}
        >
          {vip ? <LockKeyholeOpen /> : <LockKeyhole />} VIP
        </button>
        <button
          className="voiceToggle"
          type="button"
          title="Nhập bằng giọng nói"
          aria-label="Nhập bằng giọng nói"
          aria-expanded={panel === "speech"}
          disabled={busy || pending}
          onClick={() => {
            notify("");
            open(panel === "speech" ? null : "speech");
          }}
        >
          <Mic />
        </button>
      </div>
      {panel === "password" && (
        <form className="vipForm" onSubmit={changeAccess}>
          <p>Mở VIP trong 30 phút</p>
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
            <button disabled={busy || pending} aria-label="Xác nhận VIP">
              {pending ? "…" : <ArrowRight />}
            </button>
            <button
              type="button"
              disabled={pending}
              aria-label="Hủy mở VIP"
              onClick={() => {
                open(null);
                notify("");
              }}
            >
              <X />
            </button>
          </div>
        </form>
      )}
      {panel === "speech" && !busy && (
        <SpeechInput
          vip={vip}
          expired={() => setVipUntil(0)}
          onText={(text, label) => {
            onText(text);
            notify(label);
            open(null);
          }}
        />
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
