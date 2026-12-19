import { useState } from "react";
import Image from "next/image";
import { RopeRhythmBadge } from "../app/study";
import type { DivingSignal as Signal } from "../types/signal";
export function Art({ s }: { s: Signal }) {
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
export function Info({ s }: { s: Signal }) {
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
