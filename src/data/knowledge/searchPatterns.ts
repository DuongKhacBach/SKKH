const knowledge = {
  id: "searchPatterns",
  summary:
    "Khoanh vùng LKP/PLS, đánh giá dòng chảy, chọn mẫu quét và giới hạn an toàn.",
  body: `Khoanh vùng trước khi tìm kiếm. Hỏi riêng nhân chứng về thời điểm, vị trí quan sát, hướng và mốc bờ. Phân biệt LKP (vị trí cuối biết được) với PLS (điểm cuối nhìn thấy). Đối chiếu độ tin cậy, đánh dấu bằng phao chuẩn khi an toàn. Tính đến dòng chảy, độ sâu, địa hình đáy, vật cản. Ghi vệt và độ phủ thực tế.
Vòng tròn quanh tâm cố định hoặc quạt cung do tender kiểm soát từ bờ/xuồng, tăng bán kính theo bề rộng quét có chồng lấn. Phù hợp nước đục, tầm nhìn bằng không nếu ít vật cản, tránh mắc dây.
Song song theo dây dẫn đường (jackstay) cho vùng chữ nhật, kênh mương, lòng sông đã đánh giá an toàn. Quét hai bên trục theo tầm với hữu hiệu. Lưới quét lại vuông góc tại vùng nghi vấn, không bảo đảm tuyệt đối.
Theo dòng chảy (drift/sweep) chỉ cho đội chuyên trách có phương án kiểm soát dây, xuồng hỗ trợ và điểm thu hồi. Dừng nếu không kiểm soát được dòng, dây hoặc xuồng.
Không lặn đơn độc không bảo đảm trong nước đục. Dự trữ khí theo phương án của đơn vị, quy tắc phần ba chỉ khi thích hợp và đã phê duyệt. Chuyển cứu người (rescue) sang trục vớt (recovery) theo chỉ huy và đánh giá tổng hợp, không dựa duy nhất vào thời gian chìm.`,
  pattern:
    /\b(?:tim kiem|tim nguoi|tim nan nhan|lkp|pls|nhan chung|khoanh vung|tim vong tron|kiem vong tron|quet vong tron|quat cung|song song|jackstay|quet luoi|tim theo luoi|grid search|dong chay|drift|sweep|circular|arc search|parallel|day dan duong|diem cuoi|diem nhin thay|vung nghi van|quy tac phan ba|rescue|recovery|do phu|doi hinh quet)\b/g,
};
export default knowledge;

export function searchBrief(q: string) {
  const points = /\b(lkp|pls)\b/.test(q);
  const circle =
    /(tim kiem|quet|doi hinh|tim) (theo )?(vong tron|quat cung)/.test(q);
  if (!points && !circle) return;
  const sections = knowledge.body.split("\n");
  return [
    "(1) Nguyên tắc / Quy trình thực hiện",
    sections[0],
    circle ? sections[1] : "",
    "(2) Tín hiệu liên lạc áp dụng",
    "Không có mã riêng cho LKP, PLS hoặc đội hình tìm kiếm. Báo vị trí và hướng quét qua kênh đã thống nhất với chỉ huy.",
    "(3) Cảnh báo an toàn & Giới hạn",
    sections.at(-1),
  ]
    .filter(Boolean)
    .join("\n");
}
