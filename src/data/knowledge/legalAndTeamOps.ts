const knowledge = {
  id: "legalAndTeamOps",
  summary:
    "Luật 55/2024/QH15 và phân công chỉ huy, dự phòng, quản lý dây, kênh dự phòng.",
  body: `Luật 55/2024/QH15 hiệu lực 01/07/2025 là bối cảnh nhiệm vụ CNCH, không quy định số nhịp hay động tác. OSHA 1910.422 (lặn thương mại Mỹ), NFPA 2500/1670 (năng lực tổ chức), ERDI, RSTC, PADI, DAN, 922н chỉ để đối chiếu, không thay thế quy trình đơn vị.
Phân công chức năng trước khi lặn, không suy ra định biên pháp lý. Chỉ huy hiện trường điều phối nguồn lực, giám sát lặn đánh giá rủi ro, duyệt kế hoạch và tiêu chí dừng. Thợ lặn chính báo tình trạng, khí, độ sâu. Thợ lặn dự phòng (standby/backup) đủ trang bị, sẵn sàng ứng cứu, không kiêm việc gây trì hoãn. Người quản lý dây (tender) theo dõi độ căng, xác nhận tín hiệu, ghi nhật ký và báo mất liên lạc. Bảo đảm khí, y tế, cảnh giới mặt nước, xuồng và đường sơ tán.
Thử liên lạc hai chiều, thống nhất một hệ trước khi xuống và kênh dự phòng khi tầm nhìn giảm. Không đổi giữa chừng, không trộn hệ dây Phụ lục 9 của 922н với ERDI hoặc Hải quân Mỹ.`,
  pattern:
    /\b(?:luat|55\/2024|phap ly|to lan|doi lan|chi huy|nhan su|bien che|tender|quan ly day|standby|backup|du phong|tho lan chinh|giam sat lan|he day|he quy uoc|kenh lien lac|osha|nfpa|erdi|rstc|padi|dan diving|922(?=н)|922n|nguon doi chieu|phap luat|dive supervisor|primary diver|canh gioi)\b/g,
};
export default knowledge;
