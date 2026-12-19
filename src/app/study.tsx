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

const pairs = [
  [
    "Áp suất khí",
    "T23 · 50 bar",
    "Một lần nắm tay biểu thị 50 bar.",
    "T24 · 100 bar",
    "Lặp tín hiệu 50 bar hai lần (×2), có khoảng ngắt rõ. Không mặc định là nửa bình.",
  ],
  [
    "Kết thúc nhiệm vụ",
    "T20 · Đề xuất cần thẩm định",
    "Bắt chéo cẳng tay hình chữ X, sau đó đưa ngón cái lên. Thống nhất trước khi lặn.",
    "Dấu X nguy hiểm (RSTC)",
    "Hai tay nắm và bắt chéo báo nguy hiểm. Không dùng dấu X đơn độc để kết thúc.",
  ],
  [
    "Chữ T",
    "T18 · Tạm dừng / Chờ",
    "Trong bộ này, chữ T chỉ yêu cầu tạm dừng để chờ chỉ dẫn.",
    "100 bar ở hệ khác",
    "Thống nhất một nghĩa trước khi lặn. Không dùng chữ T cho cả hai nghĩa. Trong bộ này dùng T24 để báo 100 bar.",
  ],
  [
    "Thứ tự tín hiệu dây",
    "D10 · Sang trái",
    "● ● 〰 Hai giật rồi một lắc. Chỉ gửi xuống, không có thông điệp độc lập gửi lên.",
    "Dễ nhầm thứ tự",
    "Một giật rồi hai lắc là sai. Không đảo số lần giật và lắc.",
  ],
  [
    "Điều hướng bằng đèn",
    "A07 / A08 · Chiếu sáng tay",
    "A07 tiếp tục theo hướng T11. A08 quay lại bằng T12. Chiếu sáng bàn tay đang ra ký hiệu.",
    "Nháy đèn 2–3 lần",
    "Không dùng số lần nháy để thay cho hai thao tác này. Tránh chiếu đèn vào mắt.",
  ],
  [
    "Tiếp xúc trực tiếp",
    "X03 · Sự cố hết khí",
    "Khi đang tiếp xúc, bóp nhanh liên tiếp để báo vấn đề hết khí, cần hỗ trợ ngay.",
    "Xác nhận OK / Nạn nhân",
    "Tuyệt đối không dùng kiểu bóp này để xác nhận OK hay báo phát hiện nạn nhân.",
  ],
];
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
