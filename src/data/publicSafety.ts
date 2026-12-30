export const sources = {
  oil: [
    "PC07 TP.HCM · Cháy dầu mỡ khi nấu ăn",
    "https://pccc-congan.hochiminhcity.gov.vn/w/cach-xu-ly-xang-dau-123",
  ],
  electricalFire: [
    "Học viện PCCC và CNCH · Cháy thiết bị điện",
    "https://hocvienpccc.bocongan.gov.vn/blog/quy-tac-xu-ly-tinh-huong-chay-can-ho-chung-cu_3555",
  ],
  apartment: [
    "Học viện PCCC và CNCH · Thoát nạn chung cư",
    "https://hocvienpccc.bocongan.gov.vn/blog/an-toan-phong-chay-chua-chay-va-thoat-nan-doi-voi-nha-chung-cu_7654",
  ],
  home: [
    "Học viện PCCC và CNCH · An toàn gia đình",
    "https://hocvienpccc.bocongan.gov.vn/blog/thanh-pho-ho-chi-minh-khuyen-nghi-13-bien-phap-pccc-trong-gia-dinh_5793",
  ],
  dcs: [
    "DAN · Sơ cứu và điều trị bệnh giảm áp",
    "https://dan.org/health-medicine/health-resource/dive-medical-reference-books/decompression-sickness/treating-dcs/",
  ],
  transport: [
    "DAN · Ưu tiên cấp cứu tại cơ sở gần nhất",
    "https://dan.org/safety-prevention/diver-safety/divers-blog/why-dan-does-not-share-chamber-location/",
  ],
  rescue: [
    "Cục Cảnh sát PCCC và CNCH",
    "https://canhsatpccc.gov.vn/vi/faq-contact/citizen-faq/284",
  ],
  fire: [
    "Phòng Cảnh sát PCCC và CNCH TP.HCM",
    "https://pccc-congan.hochiminhcity.gov.vn/w/phong-chay-tai-ho-gia-dinh-va-nha-o-ket-2608310201",
  ],
  gas: [
    "Cục Cảnh sát PCCC và CNCH · An toàn gas",
    "https://canhsatpccc.gov.vn/vi/news/huong-dan-cong-dong/bien-phap-bao-dam-an-toan-pccc-viec-su-dung-khi-gas-tai-cac-ho-gia-dinh-1722",
  ],
  water: [
    "Hội Chữ thập đỏ Hoa Kỳ",
    "https://www.redcross.org/get-help/how-to-prepare-for-emergencies/types-of-emergencies/water-safety.html",
  ],
  float: ["RNLI · Tự nổi khi gặp nạn", "https://rnli.org/water-safety/float"],
  child: [
    "Bệnh viện Nhi Trung ương",
    "https://benhviennhitrunguong.gov.vn/nhung-kien-co-ban-nhung-vo-cung-quan-trong-giup-cuu-song-tre-va-phong-tranh-tai-nan-duoi-nuoc.html",
  ],
  cpr: [
    "Hội đồng Hồi sức Anh · Hướng dẫn 2025",
    "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/first-aid-guidelines",
  ],
  extinguisher: [
    "Cơ quan Phòng cháy Hoa Kỳ",
    "https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/fire-extinguishers/",
  ],
  flood: [
    "Cổng thông tin phòng chống thiên tai",
    "https://phongchongthientai.mard.gov.vn/Pages/huong-dan-dam-bao-an-toan-khi-co-mua-lon-lu-ngap-lut-lu-quet-sat-lo-cho-khu-vuc--.aspx",
  ],
  power: [
    "Sở Y tế Lai Châu",
    "https://soyte.laichau.gov.vn/ttytphongtho/tin-tuc/cap-cuu-dien-giat-kip-thoi-trong-gio-vang-bai-hoc-tu-mot-tru.html",
  ],
  lift: [
    "Cục Cảnh sát PCCC và CNCH · Thang máy",
    "https://canhsatpccc.gov.vn/vi/news/huong-dan-cong-dong/ky-nang-thoat-nan-can-luu-y-khi-mac-ket-trong-thang-may-2302",
  ],
} as const;
type Source = keyof typeof sources;
function cite(body: string, ...keys: Source[]) {
  return (
    body +
    "\n\nNguồn tham khảo\n" +
    keys.map((k) => sources[k][0] + " — " + sources[k][1]).join("\n")
  );
}
const call =
  "Ở Việt Nam, gọi 114 để cứu nạn, 115 để cấp cứu y tế. Nêu vị trí, số người gặp nạn và tình trạng của họ.";
const floating =
  "Nếu chính đồng chí đang chới với, hãy ngửa đầu ra sau, giữ miệng và mũi trên mặt nước, dang tay chân để nổi, điều hòa nhịp thở và kêu cứu.";
const aid =
  "Khi đã đưa lên bờ an toàn, kiểm tra phản ứng và nhịp thở. Nếu bất tỉnh và không thở bình thường (kể cả chỉ thở ngáp), bật loa ngoài gọi 115 và hồi sức ngay. Nếu đã được huấn luyện, thổi ngạt 5 lần ban đầu rồi ép tim kết hợp thổi ngạt theo hướng dẫn hồi sức đuối nước của Hội đồng Hồi sức Anh. Nếu không thể thổi ngạt, ép tim ngay theo hướng dẫn của 115. Nhờ người lấy máy AED nếu có và làm theo lời máy sau khi lau khô ngực.";
const aftercare =
  "Nếu bất tỉnh nhưng thở bình thường và không nghi chấn thương, đặt nằm nghiêng an toàn. Theo dõi thở liên tục, giữ ấm và đưa đi cấp cứu kể cả khi đã tỉnh. Không dốc ngược hoặc vác chạy để xả nước.";
const drowning = cite(
  [
    call,
    floating,
    "Nếu chứng kiến, hô hoán, nhờ người gọi cứu hộ ngay. Từ chỗ đứng vững trên bờ, ném phao hoặc đưa sào cho người còn tỉnh bám. Không xuống nước nếu chưa được huấn luyện cứu hộ.",
    aid,
    aftercare,
  ].join("\n\n"),
  "child",
  "water",
  "float",
  "cpr",
);
const fire = cite(
  "Nếu đang cháy, hô báo động, đưa mọi người ra theo lối an toàn và gọi 114 ngay từ nơi an toàn. Báo địa chỉ, tầng cháy và người còn mắc kẹt. Gọi 115 nếu có người bị thương hoặc hít khói.\n\nDi chuyển thấp dưới khói, dùng cầu thang bộ còn an toàn, tránh thang máy. Không băng qua khói dày hay quay lại lấy đồ. Nếu bị chặn, đóng cửa ngăn khói, gọi 114 báo chính xác vị trí và ra hiệu từ cửa sổ hoặc ban công an toàn. Không nhảy xuống.",
  "fire",
);
const postDive = cite(
  "Gọi 115 ngay tại Việt Nam, báo rõ thời điểm kết thúc lặn và triệu chứng. Không chờ tự khỏi, không lặn trở xuống để tái tăng áp.\n\nĐây có thể là tai biến lặn. Ưu tiên cấp cứu tại cơ sở y tế gần nhất. Không trì hoãn để tự tìm buồng tăng áp. Đội cấp cứu sẽ phối hợp chuyển tuyến khi cần.\n\nTheo dõi ý thức và nhịp thở. Nếu bất tỉnh và không thở bình thường, hồi sức theo hướng dẫn của 115. Nếu có thiết bị và người được huấn luyện, cho thở oxy cấp cứu. Vẫn cần khám cấp cứu ngay cả khi triệu chứng đã giảm.",
  "transport",
  "dcs",
);
const kitchen = cite(
  "Không dùng nước để dập dầu mỡ đang cháy. Không di chuyển chảo. Báo động ngay và chỉ tắt bếp nếu có thể tiếp cận an toàn.\n\nRời khu vực nguy hiểm, cảnh báo mọi người và gọi 114 từ nơi an toàn. Nước có thể làm dầu nóng bắn ra và khiến lửa lan rộng.",
  "oil",
);
const blockedExit = cite(
  "Không mở cửa nóng hoặc có khói lùa vào. Không chạy qua khói dày. Gọi 114 ngay, báo địa chỉ, tầng, số căn hộ và số người bị mắc kẹt.\n\nNếu lối thoát bị chặn, đóng cửa ngăn khói, bịt khe cửa nếu an toàn và ra hiệu từ cửa sổ hoặc ban công an toàn. Không nhảy xuống. Chỉ dùng lối thoát không có khói lửa, không dùng thang máy.",
  "apartment",
);
const electric = cite(
  "Không dùng nước khi thiết bị còn mang điện hoặc chưa xác nhận đã ngắt điện. Báo động, tránh tiếp xúc thiết bị. Chỉ ngắt cầu dao nếu có thể làm an toàn, không đi qua vùng cháy.\n\nThoát ra nơi an toàn, gọi 114. Nếu có người bị điện giật, không chạm vào họ khi chưa cách ly nguồn điện và gọi 115.",
  "electricalFire",
  "power",
);

export function emergencyGuidance(q: string, prior = "") {
  const symptoms =
    /\b(te (bi|chan|tay|hai|ca|nua|dau ngon)|te\b.*\b(chan|tay)|loang choang|mat thang bang|yeu (chan|tay|liet)|liet|lu lan|choang vang|chong mat|kho tho|dau nguc|bat tinh|dau khop|ngat xiu|roi loan y thuc)\b/;
  const dive =
    /\b(sau (khi )?lan|lan (binh|xong|bien|sau)|tho lan|sau chuyen lan|vua lan|len khoi mat nuoc|dcs|benh giam ap|tai bien lan)\b/;
  if (
    (dive.test(q) || dive.test(prior)) &&
    (symptoms.test(q) ||
      (symptoms.test(prior) &&
        /\b(do hon|khoi|di vien|cap cuu|tai tang ap|lan lai|lam gi)\b/.test(q)))
  )
    return postDive;
  if (/\b(chay|boc lua|ben lua|phat lua|bat lua|bung lua|dap lua)\b/.test(q)) {
    if (
      /\b(chao dau|chao mo|dau an|dau mo|mo an|chao (dang )?(boc )?chay|chay (trong )?chao|noi dau|dau chien|dau ran)\b/.test(
        q,
      )
    )
      return kitchen;
    if (
      /\b(chay dien|chap dien|o (cam|dien)|day dien|tu dien|thiet bi dien|bang dien|phich cam|cau dao|may giat|tu lanh)\b/.test(
        q,
      )
    )
      return electric;
  }
  if (
    /\b(cua.{0,25}nong|khoi lua vao|hanh lang.{0,20}khoi|khoi day|day khoi)\b/.test(
      q,
    ) &&
    /\b(chay|khoi|lua|chung cu)\b/.test(q)
  )
    return blockedExit;
}

export function referenceGuidance(q: string) {
  if (/\b(dcs|giam ap|tai bien lan)\b/.test(q))
    return cite(
      "DAN khuyến cáo đánh giá y tế ngay khi nghi tai biến giảm áp, kể cả khi triệu chứng đã đỡ. Nếu đang xảy ra sự cố tại Việt Nam, gọi 115 ngay.",
      "dcs",
      "transport",
    );
  if (/\b(phong chay|pccc)\b/.test(q) && /\b(nha o|gia dinh|tai nha)\b/.test(q))
    return cite(
      "Tham khảo hướng dẫn an toàn phòng cháy tại hộ gia đình của Học viện PCCC và CNCH thuộc Bộ Công an.",
      "home",
      "fire",
    );
}
const topics: [RegExp, string][] = [
  [
    /\b(dien giat|dien giut|day dien dut)\b/,
    cite(
      "Không chạm vào người hoặc vật còn mang điện. Nếu an toàn, ngắt điện ở cầu dao. Tránh xa dây điện đứt, điện cao thế và vùng nước nghi nhiễm điện. " +
        call +
        " Chỉ tiếp cận sau khi đã bảo đảm mất điện. Nếu nạn nhân bất tỉnh và không thở bình thường, hồi sức ngay theo hướng dẫn 115.",
      "power",
    ),
  ],
  [
    /\b(lu quet|lu lut|ngap lut|nuoc lu|mua lu|nuoc ngap|sat lo)\b/,
    cite(
      "Rời vùng nguy hiểm đến nơi cao, an toàn theo hướng dẫn sơ tán của địa phương. Không đi bộ hay lái xe qua dòng nước lũ. Tránh xa dây điện và vùng sạt lở. Nếu bị cô lập, gọi 114 và báo vị trí cùng số người cần cứu.",
      "flood",
    ),
  ],
  [
    /\b(ro ri gas?|mui gas|xi gas?|ro gas?|binh gas|khi gas?|bep gas?)\b/,
    cite(
      "Nếu nghi rò gas, tránh mọi nguồn lửa và tia lửa. Không bật tắt thiết bị điện hay dùng điện thoại trong vùng có gas. Cảnh báo mọi người rời khu vực ngay. Từ nơi an toàn, gọi 114 và báo đơn vị cung cấp gas. Không quay vào khi chưa được xác nhận an toàn.",
      "gas",
    ),
  ],
  [
    /\b(nha toi chay|chay o nha|chay tai|chay lon|chay roi|dam chay|hoa hoan|chay nha|nha chay|bi chay|dang chay lon|boc chay|ngat khoi|thoat nan|thoat hiem khi chay|chay chung cu|chay dien|chay bep|chay xe|chay no|bao chay)\b/,
    fire,
  ],
  [
    /\b(thang may)\b/,
    cite(
      "Nếu kẹt trong thang máy, giữ bình tĩnh, nhấn chuông khẩn cấp hoặc nút liên lạc, báo ban quản lý và gọi 114 khi cần cứu nạn. Nêu địa chỉ và số thang. Không cạy cửa hay tự trèo ra, chờ lực lượng cứu hộ.",
      "lift",
    ),
  ],
  [
    /\b(binh chua chay|binh cuu hoa|binh bot|binh co2)\b/,
    cite(
      "Báo động và gọi 114 khi có cháy. Chỉ dùng bình phù hợp nếu đã được hướng dẫn, đám cháy còn nhỏ, không có khói nguy hiểm và luôn có đường rút sau lưng.\n\nVới bình xách tay vận hành theo PASS, rút chốt, hướng vòi vào gốc lửa, bóp cò và quét ngang. Tuân theo nhãn bình. Nếu không kiểm soát được ngay, rút ra ngoài.",
      "extinguisher",
    ),
  ],
  [
    /\b(phong chay tai nha|phong chay gia dinh|phong hoa hoan)\b/,
    cite(
      "Phòng cháy trong nhà ở\n• Kiểm tra thiết bị và dây điện, tránh quá tải ổ cắm.\n• Giữ vật dễ cháy xa bếp, không bỏ mặc bếp đang đun.\n• Giữ thông thoáng lối thoát, thống nhất điểm tập kết và tập thoát nạn cùng gia đình.\n• Nếu có cháy, báo động, thoát ra nơi an toàn và gọi 114.",
      "fire",
    ),
  ],
  [
    /^(cnch|cuu nan cuu ho|pccc va cnch|goi so nao|114|115)( la gi)?[?.!]*$/,
    cite(call, "rescue"),
  ],
];
export function publicSafety(raw: string, q: string, prior = "") {
  const original = raw
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/(?:không|chưa|chẳng) (?:phải )?(?:bị )?đuối nước/g, "");
  q = q.replace(/\b(khong|chua|chang) (phai )?(bi )?duoi nuoc\b/g, "");
  const water =
    (/\b(duoi nuoc|ngat nuoc|chet duoi|roi xuong nuoc)\b/.test(prior) &&
      /\b(ngung tho|khong (con )?tho|tho ngap|ngung tim|bat tinh|len bo|hoi suc|tinh lai|tho lai|doc nguoc)\b/.test(
        q,
      )) ||
    /[đd]uối\s*nước|đuối nuoc|drowning/.test(original) ||
    /\b(chet duoi|ngat nuoc|nga xuong (song|ao|ho|nuoc)|roi xuong (song|ao|ho|nuoc)|sap chim|choi voi|bi nuoc cuon|duoinuoc)\b/.test(
      q,
    ) ||
    (!/dưới nước/.test(original) &&
      /\bduoi nuoc\b/.test(q) &&
      (!/\b(lan|tin hieu|chuot rut|den|mac ket|nguy hiem|ky hieu|het khi|toi muon|lien lac|cong viec)\b/.test(
        q,
      ) ||
        /\b(bi|phong|chong|so cuu|cap cuu) duoi nuoc\b/.test(q)));
  if (water) {
    if (
      /\b(ngung tho|khong (con )?tho|tho ngap|ngung tim|bat tinh|len bo|hoi suc|tinh lai|tho lai|doc nguoc)\b/.test(
        q,
      )
    )
      return cite(
        "Gọi 115 ngay, bật loa ngoài và làm theo hướng dẫn. Nếu nạn nhân vẫn dưới nước, gọi 114 và không xuống cứu khi chưa được huấn luyện.\n\n" +
          aid +
          "\n\n" +
          aftercare,
        "cpr",
        "child",
      );
    if (
      /\b(phong tranh|phong chong|ngan ngua|phong duoi nuoc)\b/.test(q) &&
      !q.includes("dang bi")
    )
      return cite(
        "Giám sát trẻ liên tục khi gần nước, kể cả khi trẻ biết bơi. Rào kín hồ bơi và đậy giếng, bể nước. Mặc áo phao phù hợp khi đi thuyền. Bơi cùng người khác ở nơi có cứu hộ. Học kỹ năng nổi, cứu người từ bờ và hồi sức.",
        "child",
        "water",
      );
    return drowning;
  }
  if (
    /\bchay\b/.test(q) &&
    /\b(nau an|bep|khoi|thoat|chung cu|lua lan)\b/.test(q) &&
    !q.includes("phong chay")
  )
    return fire;
  if (/^(pccc|phong chay|phong chay chua chay)( la gi)?[?.!]*$/.test(q))
    return (
      "PCCC là phòng cháy và chữa cháy.\n" +
      topics.find(([re]) => re.test("phong chay tai nha"))?.[1]
    );
  return topics.find(([pattern]) => pattern.test(q))?.[1];
}
export const safetyContext = [
  drowning,
  postDive,
  kitchen,
  electric,
  blockedExit,
  ...topics.map(([, body]) => body),
].join("\n\n");
