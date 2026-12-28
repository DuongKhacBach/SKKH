"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { modelLabel, type SpeechMode } from "../lib/ai/models";

// Convert the browser's recording (WebM or MP4) to 16 kHz mono PCM.
async function pcm16(blob: Blob) {
  const decoder = new OfflineAudioContext(1, 1, 16000);
  const audio = await decoder.decodeAudioData(await blob.arrayBuffer());
  const samples = audio.getChannelData(0);
  const pcm = new Int16Array(Math.min(samples.length, 15 * 16000));
  for (let i = 0; i < pcm.length; i++)
    pcm[i] = Math.max(-1, Math.min(1, samples[i])) * 32767;
  return pcm;
}
export function SpeechInput({
  vip,
  expired,
  onText,
}: {
  vip: boolean;
  expired: () => void;
  onText: (text: string, model: string) => void;
}) {
  const [mode, setMode] = useState<SpeechMode>("transcribe");
  const [phase, setPhase] = useState<
    "idle" | "starting" | "recording" | "sending"
  >("idle");
  const [error, report] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  async function start() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPhase("starting");
    report("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1 },
      });
      if (controller.signal.aborted) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const mic = new MediaRecorder(stream);
      recorder.current = mic;
      const blobs: Blob[] = [];
      mic.ondataavailable = (e) => {
        if (e.data.size) blobs.push(e.data);
      };
      mic.onstop = async () => {
        mic.stream.getTracks().forEach((track) => track.stop());
        if (controller.signal.aborted) return;
        setPhase("sending");
        try {
          const pcm = await pcm16(new Blob(blobs, { type: mic.mimeType }));
          const res = await fetch("/api/chat/speech", {
            method: "POST",
            headers: {
              "Content-Type": "audio/pcm",
              "x-chat-vip": vip ? "1" : "0",
              "x-speech-mode": mode,
            },
            body: pcm,
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(21000),
            ]),
          });
          const result = await res.json();
          if (controller.signal.aborted) return;
          if (res.status === 401) expired();
          if (res.ok && result.text)
            onText(result.text, modelLabel(result.model));
          else report(result.error || "Chưa nhận được lời nói.");
        } catch {
          report("Không đọc được âm thanh. Vui lòng thử lại.");
        } finally {
          active.current = null;
          setPhase("idle");
        }
      };
      mic.start();
      setPhase("recording");
      const timer = setTimeout(() => {
        if (mic.state === "recording") mic.stop();
      }, 15000);
      mic.addEventListener("stop", () => clearTimeout(timer), { once: true });
      controller.signal.addEventListener(
        "abort",
        () => {
          if (mic.state === "recording") mic.stop();
        },
        { once: true },
      );
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      active.current = null;
      setPhase("idle");
      report("Không mở được micro. Kiểm tra quyền ghi âm của trình duyệt.");
    }
  }
  return (
    <div className="speechInput">
      <p>
        Ghi tối đa 15 giây. Google xử lý âm thanh sau khi dừng. Kiểm tra nội
        dung trước khi gửi.
      </p>
      <div>
        <select
          aria-label="Xử lý giọng nói"
          disabled={phase !== "idle"}
          value={mode}
          onChange={(e) => setMode(e.target.value as SpeechMode)}
        >
          <option value="transcribe">Chép lời</option>
          <option value="translate">Dịch sang tiếng Việt</option>
        </select>
        <button
          type="button"
          disabled={phase === "starting" || phase === "sending"}
          onClick={() => {
            if (phase === "recording") recorder.current?.stop();
            else void start();
          }}
        >
          {phase === "recording" ? (
            <>
              <Square /> Dừng
            </>
          ) : phase === "idle" ? (
            <>
              <Mic /> Ghi âm
            </>
          ) : (
            "Đang xử lý…"
          )}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
