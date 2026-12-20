const knowledge = {
  id: "victimAndSceneOps",
  summary:
    "Ưu tiên cứu người, báo chỉ huy, không có mã riêng báo nạn nhân, bảo toàn dấu vết.",
  body: `Bộ 63 ký hiệu không có mã riêng báo phát hiện nạn nhân. Báo chỉ huy qua kênh đã thống nhất. Không dùng tín hiệu đi lên, mã dự phòng hoặc số lần bóp tay, vỗ vai để báo nạn nhân.
Ưu tiên cứu người. Gọi 114 và 115 khi khẩn cấp. Người chưa được huấn luyện ở nơi an toàn, đưa hoặc ném phương tiện nổi, không tự xuống nước. Đội được huấn luyện giữ khoảng cách với người hoảng loạn, dùng vật nổi, nếu phương án cho phép tiếp cận từ sau để giảm nguy cơ bị kéo chìm hoặc giật mặt nạ. Đưa lên có kiểm soát, bàn giao ngay trên bờ hoặc xuồng, đánh giá thở, hồi sức theo hướng dẫn cấp cứu, oxy bởi người được huấn luyện.
Không tự kết luận tử vong. Khi có chỉ lệnh xử lý hiện trường pháp y, đánh dấu vị trí bằng phao hoặc dây an toàn, ghi nhận tư thế, vật chứng, thời gian, tránh xáo trộn. Cố định và trục vớt theo phương án, bảo toàn dấu vết, ghi nhận bàn giao cho cơ quan điều tra.`,
  pattern:
    /\b(?:phat hien|tim thay|gap nan nhan|tiep can|nan nhan|hien truong phap y|tu vong|vat chung|dau vet|truc vot|thi the|bao ve hien truong|ban giao|cuu nguoi duoi|keo chim|drowning|chet duoi|choi voi|ngat nuoc)\b/g,
};
export default knowledge;
