import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const signals = JSON.parse(readFileSync("src/data/signals.json"));
const groups = [
  { name: "Thiết lập liên lạc và xác nhận", count: 5, start: "T01" },
  { name: "Điều khiển di chuyển", count: 7, start: "T06" },
  { name: "Phối hợp với đồng đội", count: 4, start: "T13" },
  { name: "Theo dõi thời gian và điều hành nhiệm vụ", count: 5, start: "T17" },
  { name: "Kiểm tra và thông báo áp suất khí", count: 5, start: "T22" },
  { name: "Tình trạng cơ thể và cân bằng áp suất", count: 3, start: "T27" },
  { name: "Cảnh báo nguy hiểm và sự cố khí thở", count: 3, start: "T30" },
  { name: "Liên lạc trên mặt nước", count: 3, start: "T33" },
  { name: "Tín hiệu giật cơ bản", count: 4, start: "D01" },
  { name: "Báo động khẩn cấp", count: 1, start: "D05" },
  { name: "Tín hiệu lắc", count: 3, start: "D06" },
  { name: "Tổ hợp giật – lắc (chuyển hướng)", count: 2, start: "D09" },
  { name: "Tổ hợp giật – kéo và mục dự phòng", count: 3, start: "D11" },
  { name: "Liên lạc cơ bản và cảnh báo bằng vệt sáng", count: 3, start: "A01" },
  { name: "Chiếu sáng ký hiệu tay điều hướng", count: 5, start: "A04" },
  { name: "Chiếu sáng chỉ đối tượng và trang bị", count: 2, start: "A09" },
  { name: "Thiết lập liên lạc (Đề xuất)", count: 1, start: "X01" },
  { name: "Dừng và cảnh báo sự cố khí thở", count: 2, start: "X02" },
  { name: "Truyền lực điều hướng", count: 2, start: "X04" },
];
let i = 0;
for (const { name, count, start } of groups) {
  assert.equal(signals[i].id, start);
  assert.equal(signals.filter((s) => s.subGroup === name).length, count);
  for (const s of signals.slice(i, i + count))
    assert.equal(s.subGroup, name, s.id);
  i += count;
}
assert.equal(i, 63);
console.log("19 categories verified across 63 signals");
