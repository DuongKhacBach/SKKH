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

// Concise briefings use the unit's procedure even when generation is unavailable.
export function communicationBrief(q: string) {
  if (
    !/\b(lien lac|truyen tin|truyen tin hieu)\b/.test(q) ||
    !/\b(doi lan|tho lan|to lan|truoc khi (xuong|lan)|truoc lan|khi lan|duoi nuoc|lan cuu ho)\b/.test(
      q,
    ) ||
    /\b(dang|het khi|mat khi|mat lien lac|mac ket|vuong|khan cap|cap cuu|nguy hiem|so sanh|phan tich|chi tiet|phap ly|tieu chuan|vi du|tinh huong)\b/.test(
      q,
    )
  )
    return;
  if (
    /\b(du phong|thay the|backup)\b/.test(q) &&
    /\b(vi sao|tai sao|ly do|muc dich|de lam gi|co can|can thiet|tam quan trong)\b/.test(
      q,
    )
  )
    return "Kênh dự phòng giúp tổ lặn duy trì liên lạc khi tầm nhìn giảm hoặc thiết bị chính gặp sự cố. Thống nhất trước cách chuyển kênh và thử liên lạc hai chiều giúp thợ lặn và người hỗ trợ mặt nước hiểu đúng thông điệp, phối hợp ứng cứu kịp thời.";
  if (
    /\b(truoc khi|truoc lan)\b/.test(q) &&
    /\b(kiem tra|chuan bi|thu lien lac|thong nhat nhung gi)\b/.test(q)
  )
    return "Trước khi xuống nước, thống nhất kênh chính, kênh dự phòng, điều kiện chuyển kênh và cách xác nhận thông điệp. Thử liên lạc hai chiều với người hỗ trợ mặt nước, rà soát phương án khi mất liên lạc và tiêu chí dừng nhiệm vụ. Chỉ dùng một hệ tín hiệu dây đã thống nhất theo phương án của đơn vị.";
}
