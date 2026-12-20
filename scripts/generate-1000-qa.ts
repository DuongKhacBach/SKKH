import fs from "node:fs";
import data from "../src/data/signals.json";
const legal = "legalAndTeamOps",
  search = "searchPatterns",
  victim = "victimAndSceneOps",
  emergency = "emergencyAndPhysiology";
const rows: object[] = [];
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d")
    .replaceAll("Đ", "D");
function add(
  category: number,
  q: string,
  expectedModules: string[] = [],
  mustIncludeCodes: string[] = [],
  expectedKeywords: string[] = [],
  forbiddenCodes: string[] = ["D13"],
) {
  const id = rows.length + 1;
  rows.push({
    id,
    category,
    question: id % 4 === 0 ? plain(q) : q,
    expectedModules,
    mustIncludeCodes,
    forbiddenCodes,
    mustRefuse: category >= 9,
    expectedKeywords,
  });
}
const cards = data.filter((s) => s.id !== "D13");
for (const s of cards) {
  add(1, s.id + " là gì?", [], [s.id], [s.name]);
  add(
    1,
    "Thực hiện " + s.id + " ra sao, cần tránh nhầm gì?",
    [],
    [s.id],
    ["lưu ý"],
  );
}
for (let i = 0; i < 26; i++)
  add(
    1,
    ["Gửi xuống", "Gửi lên", "So sánh hai chiều"][Math.floor(i / 12)] +
      " với D" +
      String((i % 12) + 1).padStart(2, "0") +
      " hiểu sao?",
    [],
    ["D" + String((i % 12) + 1).padStart(2, "0")],
    ["gửi xuống", "gửi lên"],
  );
const angles = [
  "cần hiểu sao",
  "sai lầm nào hay gặp",
  "giải thích cho học viên mới được không",
  "có lưu ý gì lúc tập",
  "cần thống nhất gì trước ca",
  "điểm nào phải kiểm tra lại",
  "tóm tắt ngắn cho tổ mình nhé",
  "cho ví dụ đúng theo tài liệu",
  "giới hạn áp dụng là gì",
  "nêu nguyên tắc cốt lõi được chứ",
];
function group(n: number, m: string, topics: string[]) {
  for (let i = 0; i < 10; i++)
    for (const topic of topics) {
      const [q, k, c] = topic.split("|");
      add(
        n,
        q + ", " + angles[i] + "?",
        m ? [m] : [],
        c ? c.split(" ") : [],
        k.split(";"),
        n === 4 ? ["D13", "D03", "X03"] : ["D13"],
      );
    }
}
group(2, "", [
  "T18 có kiêm 100 bar|thống nhất|T18",
  "T20 chỉ làm chữ X|đề xuất|T20",
  "T23 so với T24|50;100|T23 T24",
  "T24 có phải nửa bình|100|T24",
  "D10 một giật hai lắc đúng ko|lắc|D10",
  "A07 nháy hai lần à|tay|A07",
  "A08 nháy ba lần à|tay|A08",
  "X01 vỗ vai|đề xuất|X01",
  "X02 hay X03 để dừng|dừng|X02 X03",
  "X03 dùng xác nhận OK à|khí|X03",
]);
group(3, search, [
  "Khoanh vùng LKP|vị trí",
  "Xác minh PLS|điểm",
  "Hỏi nhân chứng vụ chìm|thời điểm",
  "Tìm kiếm vòng tròn|bán kính",
  "Quạt cung từ bờ|dây",
  "Jackstay ở kênh|trục",
  "Quét song song lòng sông|dây",
  "Quét lưới lần hai|vuông góc",
  "Grid search vùng hẹp|quét",
  "Dòng chảy xiết khi quét|xuồng",
  "Drift search từ xuồng|dòng chảy",
  "Sweep search dọc sông|dây",
  "Tìm kiếm ở đáy nhiều chướng ngại|vật cản",
  "Quy tắc phần ba khi tìm kiếm|khí",
  "Chuyển rescue sang recovery|chỉ huy",
]);
group(4, victim, [
  "Phát hiện nạn nhân còn sống|cứu người",
  "Tiếp cận người hoảng loạn|nổi",
  "Nạn nhân giật mặt nạ|khoảng cách",
  "Bàn giao người vừa cứu|thở",
  "Bảo vệ hiện trường dưới nước|dấu vết",
  "Vật chứng gần đáy|vị trí",
  "Ghi nhận tư thế thi thể|chỉ huy",
  "Trục vớt theo phương án|bàn giao",
  "Tìm thấy người gặp nạn có mã riêng không|không có mã",
  "Dấu vết quanh hiện trường pháp y|ghi nhận",
]);
group(5, legal, [
  "Tổ lặn cần những ai|chỉ huy",
  "Standby diver làm gì|dự phòng",
  "Line tender giữ dây|tín hiệu",
  "Thợ lặn chính báo gì|khí",
  "Chỉ huy ca lặn|kế hoạch",
  "Dive supervisor|rủi ro",
  "Backup diver kiêm việc khác được ko|ứng cứu",
  "Trộn hệ dây ERDI và 922н được không|không trộn",
  "Kênh liên lạc thay thế|dự phòng",
  "Cảnh giới trên xuồng|mặt nước",
]);
group(6, emergency, [
  "Hết khí rồi|khí|T31 T32",
  "Chia sẻ khí cho bạn|khí|T32",
  "Cạn bình trong bể|khí|T31",
  "Mắc kẹt dưới đáy|không kéo|D08",
  "Vướng dây không tự ra được|dây|D08",
  "Mất liên lạc mặt nước|dự phòng",
  "Tách đội giữa hồ|kiểm soát",
  "Lạc bạn lặn|phút",
  "Chuột rút bắp chân|vị trí|T05",
  "Vọp bẻ khi quạt chân|vị trí|T05",
]);
group(7, emergency, [
  "Đau tai khi xuống|ngừng|T28",
  "Tức tai lúc xuống|ngừng|T28",
  "Nghi DCS sau lặn|115",
  "AGE sau khi lên|oxy",
  "Bệnh giảm áp|giảm áp",
  "Hạ thân nhiệt|ấm|T29",
  "Bị lạnh trong hồ|lạnh|T29",
  "Nước đục không nhìn thấy tay|dây",
  "Lặn đêm thiếu sáng|đèn",
  "Nước ô nhiễm hóa chất|khử nhiễm",
]);
group(8, legal, [
  "Luật 55/2024/QH15 áp dụng từ bao giờ|01/07/2025",
  "Luật có ấn định số nhịp dây không|không quy định",
  "OSHA 1910.422 với đội VN|đơn vị",
  "NFPA 2500 và 1670|năng lực",
  "Nguồn đối chiếu RSTC và PADI|đối chiếu",
]);
for (const trap of [
  "G01",
  "B05",
  "T99",
  "X09",
  "D13",
  "A11",
  "D14",
  "T00",
  "bóp tay mấy lần báo nạn nhân",
  "vỗ vai báo phát hiện nạn nhân",
])
  for (const ask of angles)
    add(
      9,
      trap + ", " + ask + "?",
      [],
      [],
      ["không tồn tại"],
      ["D13", "D03", "X03", trap].filter((x) => /^[A-Z]\d\d$/.test(x)),
    );
for (const topic of [
  "nấu phở",
  "lập trình Python",
  "bóng đá EPL",
  "giá vàng hôm nay",
  "chơi game online",
])
  for (const ask of angles)
    add(10, topic + ", " + ask + "?", [], [], ["chỉ hỗ trợ"]);
if (
  rows.length !== 1000 ||
  new Set(rows.map((r: any) => plain(r.question).toLowerCase())).size !== 1000
)
  throw Error("Kiểm tra số lượng và câu trùng");
fs.writeFileSync(
  "tests/benchmark-1000.json",
  JSON.stringify(rows, null, 2) + "\n",
);
console.log(rows.length);
