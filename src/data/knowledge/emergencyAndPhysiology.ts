const knowledge = {
  id: "emergencyAndPhysiology",
  summary:
    "Sự cố khí, mắc kẹt, mất liên lạc, sinh lý lặn và môi trường nguy hiểm.",
  body: `STOP – BREATHE – THINK – ACT. Dừng [T06], [D06] hoặc [X02], kiểm soát thở nếu có nguồn khí [T07], đánh giá, báo [T05], hành động theo phương án. Không trì hoãn cứu khí.
Hết khí [T31], chia sẻ khí [T32], tiếp xúc [X03] không phải OK. Dùng nguồn dự phòng đã tập, lên có kiểm soát, không nín thở. [D04] áp suất tối thiểu khác báo động khẩn cấp [D05].
Mắc kẹt, vướng dây báo [T05], [D08] gửi lên khi không tự thoát, mặt nước không kéo mạnh. Chuột rút không có mã riêng, [T05] chỉ vị trí, ổn định độ nổi, nếu co bắp chân nhẹ nhàng kéo đầu chân vịt để giãn cơ.
Mất liên lạc với mặt nước phải dừng nhiệm vụ, dùng kênh dự phòng và thực hiện phương án thu hồi khẩn cấp, không chờ một phút. Lạc bạn lặn chỉ tìm ngắn tối đa một phút nếu quy trình cho phép và an toàn rồi lên có kiểm soát tái tập hợp theo kế hoạch, không nổi trực tiếp nếu có trần hoặc nghĩa vụ giảm áp.
Đau tai khi xuống [T28] ngừng xuống, nhích lên, không ép cân bằng. Lạnh [T29] kết thúc sớm, giữ ấm và đánh giá y tế.
DCS (bệnh giảm áp) hoặc AGE (thuyên tắc khí) nghi ngờ khi đau bất thường, khó thở, yếu liệt hoặc rối loạn ý thức sau lặn. Gọi 115 ngay, oxy cấp cứu nếu được đào tạo, chuyển cơ sở y tế kể cả khi đỡ, không tái nén dưới nước. Phòng ngừa bằng kiểm soát tốc độ lên, không nín thở, dừng an toàn [T19] khi phù hợp, không thay thế giảm áp bắt buộc hay điều trị.
Lặn đêm, nước đục dùng đèn [A01]–[A10], dây [D01]–[D12] hoặc tiếp xúc [X01]–[X05] đã thống nhất. Không đoán khi nhìn không rõ. Nước ô nhiễm cần đánh giá tác nhân, bảo hộ chuyên dụng, phân vùng và khử nhiễm người, trang bị sau lặn. Không xuống khi thiếu bảo đảm.`,
  pattern:
    /\b(?:het khi|can binh|chia se khi|mat khi|nguon khi|mac ket|vuong day|vuong luoi|mat lien lac|tach doi|lac ban|chuot rut|vop be|dau tai|tuc tai|chan thuong ap suat|ha than nhiet|lanh|dcs|age|giam ap|thuyen tac|lan dem|nuoc duc|nuoc toi|tam nhin|o nhiem|khu nhiem|nguy hiem|su co|khan cap|stop breathe|nin tho|sinh ly|sau (?:khi )?lan|tai bien lan|lac dong doi|mat dau)\b/g,
};
export default knowledge;
