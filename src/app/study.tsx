import { useEffect, useRef } from "react";
import type { DivingSignal } from "../types/signal";

const patterns: Record<string, string> = {
  D01: "●",
  D02: "● ●",
  D03: "● ● ●",
  D04: "● ● ● ●",
  D05: "● ● ● ●+",
  D06: "〰",
  D07: "〰 〰",
  D08: "〰 〰 〰",
  D09: "● 〰",
  D10: "● ● 〰",
  D11: "● ━━",
  D12: "● ● ━━",
  D13: "Dự phòng • Chưa gán nghĩa",
};
export function RopeRhythmBadge({ signal: s }: { signal: DivingSignal }) {
  if (s.group !== "D") return null;
  return (
    <div className="rhythm" data-id={s.id}>
      <span>{patterns[s.id]}</span>
      {s.id !== "D13" && <small>● Giật · 〰 Lắc · ━━ Kéo</small>}
    </div>
  );
}

import {pairs} from "../data/confusable"
export function Comparison({
  focus,
  open,
}: {
  focus: number;
  open: (id: string) => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      target.current?.scrollIntoView({ block: "nearest" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [focus]);
  function links(text: string) {
    return text.split(/\b([TDAX]\d\d)\b/).map((part, i) =>
      /^[TDAX]\d\d$/.test(part) ? (
        <button key={i} data-group={part[0]} onClick={() => open(part)}>
          {part}
        </button>
      ) : (
        part
      ),
    );
  }
  return (
    <div className="comparison">
      <h2>So sánh 6 điểm dễ nhầm</h2>
      {pairs.map(([name, a, b, c, d], i) => (
        <div key={name} className="pair" ref={i === focus ? target : null}>
          <h3>
            {i + 1}. {name}
          </h3>
          <div>
            <div>
              <b>{links(a)}</b>
              <p>{links(b)}</p>
            </div>
            <div>
              <b>{links(c)}</b>
              <p>{links(d)}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
