import {
  Modality,
  type GoogleGenAI,
  type LiveConnectConfig,
  type Session,
} from "@google/genai";
import type { SpeechMode } from "./models";

// BidiGenerateContent is a WebSocket API. Conversational and translation
// models emit AUDIO; only their output transcripts are shown in text chat.
type Input =
  | { kind: "chat"; instruction: string; text: string }
  | { kind: SpeechMode; pcm: Buffer };

export async function* liveText(
  ai: GoogleGenAI,
  model: string,
  input: Input,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const transcribe = input.kind === "transcribe";
  const config: LiveConnectConfig = {
    abortSignal: signal,
    ...(transcribe
      ? {
          responseModalities: [Modality.TEXT],
          inputAudioTranscription: { languageCodes: [] },
        }
      : {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          ...(input.kind === "chat"
            ? { systemInstruction: input.instruction }
            : {
                inputAudioTranscription: {},
                translationConfig: {
                  targetLanguageCode: "vi",
                  echoTargetLanguage: true,
                },
              }),
        }),
  };
  let session: Session | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  let finished = false;
  let tail = "";
  let controller: ReadableStreamDefaultController<string>;
  const reader = new ReadableStream<string>({
    start(c) {
      controller = c;
    },
  }).getReader();
  function end(error?: Error) {
    if (finished) return;
    finished = true;
    clearTimeout(settle);
    if (error) controller.error(error);
    else controller.close();
    session?.close();
  }
  const abort = () => end(new DOMException("Live timed out", "AbortError"));
  signal.addEventListener("abort", abort, { once: true });
  function fail(reason = "") {
    const status = /quota|limit|resource.exhausted/i.test(reason) ? 429 : 502;
    end(Object.assign(Error("Live unavailable"), { status }));
  }
  async function connect() {
    session = await ai.live.connect({
      model,
      config,
      callbacks: {
        onerror: (e) => fail(e.message),
        onclose: (e) => fail(e.reason),
        onmessage: ({ serverContent: content }) => {
          if (!content || finished) return;
          const text = (
            transcribe
              ? content.inputTranscription
              : content.outputTranscription
          )?.text;
          if (text) {
            tail = (tail + text).slice(-64);
            controller.enqueue(text);
          }
          // Continuous transcription and translation don't send turnComplete.
          // Allow remaining speech and translated audio to finish before closing.
          if (
            input.kind !== "chat" &&
            (text || (settle && content.inputTranscription?.text))
          ) {
            clearTimeout(settle);
            settle = setTimeout(() => end(), transcribe ? 1300 : 2000);
          }
          if (input.kind === "chat") {
            if (content.interrupted) return fail();
            // Some Live sessions send the final transcription after turnComplete.
            if (content.turnComplete || (settle && text)) {
              clearTimeout(settle);
              settle = setTimeout(() => {
                if (
                  /(?:^|\s)(?:và|hoặc|khi|để|như|bằng|với|của|nếu|là|trong|mà|thì|theo|từ|do)\s*$/iu.test(
                    tail,
                  )
                )
                  fail();
                else end();
              }, 350);
            }
          }
        },
      },
    });
    if (finished) {
      session.close();
      return;
    }
    if (input.kind === "chat") {
      session.sendRealtimeInput({ text: input.text });
    } else {
      for (let offset = 0; offset < input.pcm.length; offset += 3200) {
        session.sendRealtimeInput({
          audio: {
            mimeType: "audio/pcm;rate=16000",
            data: input.pcm.subarray(offset, offset + 3200).toString("base64"),
          },
        });
      }
      // Flush the last spoken phrase through voice activity detection.
      if (input.kind === "translate") {
        const silence = Buffer.alloc(3200).toString("base64");
        for (let i = 0; i < 16; i++)
          session.sendRealtimeInput({
            audio: { mimeType: "audio/pcm;rate=16000", data: silence },
          });
      }
      session.sendRealtimeInput({ audioStreamEnd: true });
    }
  }
  void connect().catch(() => fail());
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      yield { text: value };
    }
    yield { text: "", candidates: [{ finishReason: "STOP" }] };
  } finally {
    signal.removeEventListener("abort", abort);
    end();
    reader.releaseLock();
  }
}
