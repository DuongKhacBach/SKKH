import type { DivingSignal } from "../../types/signal";
import { pairs } from "../../data/confusable";
import { normalize } from "../knowledgeRouter";
import { procedures, scenario } from "../../data/divingProcedures";
import { parseModel } from "./models";

export type Turn = { question: string; reply: string };
export function parseInput(text: string, json: boolean) {
  if (!json)
    return {
      message: text.trim(),
      history: [] as Turn[],
      choice: parseModel(),
      vip: false,
    };
  const raw = JSON.parse(text);
  if (typeof raw?.message !== "string" || !Array.isArray(raw.history))
    throw Error();
  const history: Turn[] = raw.history.slice(-5).map((item: Turn) => {
    if (typeof item?.question !== "string" || typeof item.reply !== "string")
      throw Error();
    return {
      question: item.question.slice(0, 1200),
      reply: item.reply.slice(0, 2500),
    };
  });
  if (raw.vip !== undefined && typeof raw.vip !== "boolean") throw Error();
  return {
    message: raw.message.trim(),
    history,
    choice: parseModel(raw.model),
    vip: raw.vip === true,
  };
}
const low =
  /mat tam nhin|dem toi|nuoc toi|troi toi|ban dem|lan dem|trong toi|nuoc duc|tam nhin (?:bang )?(?:0|khong|kem|han che)|khong thay duong|toi den/;
const blind =
  /mat tam nhin|tam nhin (?:bang )?(?:0|khong)|khong (?:nhin )?thay (?:gi|anh sang)|den (?:pin )?(?:bi )?(?:hong|tat|het pin)|mat den|hong den/;
function hazards(q: string) {
  const active = q.replace(
    /\b(?:khong|chua|chang) (?:phai )?(?:bi )?(het khi|mat khi|mac ket|vuong day|vuong luoi)\b/g,
    "",
  );
  return {
    gas: procedures[0].match.test(active),
    trapped: procedures[1].match.test(active),
  };
}
export function combinedEmergency(q: string) {
  const { gas, trapped } = hazards(q);
  if (!gas || !trapped) return;
  const dim = blind.test(q) || low.test(q);
  return [
    "1. Xử lý ưu tiên ngay lập tức",
    "Báo hết khí và nhận nguồn khí dự phòng từ đồng đội theo phương án đã tập ngay. Không chờ gỡ xong mới báo. Dừng vùng vẫy, ổn định độ nổi và nhờ đồng đội hỗ trợ gỡ vướng.",
    "2. Tín hiệu liên lạc áp dụng",
    dim
      ? "Không dựa vào ký hiệu tay khi không nhìn rõ."
      : "Nếu nhìn rõ, [T31] báo hết khí và [T32] yêu cầu chia sẻ khí.",
    "Khi tiếp xúc, [X03] bóp nhanh liên tiếp báo hết khí, không dùng làm OK.",
    "Nếu có dây liên lạc theo hệ 922н, ưu tiên gửi lên [D05] giật nhanh liên tiếp trên bốn lần để báo động. Mặt nước xử lý ngay, không chờ đếm, không phát mã này xuống.",
    "[D08] ba lắc gửi lên báo mắc kẹt không tự ra được, gửi xuống yêu cầu giữ vị trí khi người lặn thứ hai đang xuống. Không thay báo động bằng [D08].",
    "3. Lưu ý an toàn bắt buộc",
    procedures[1].safety,
    "Không cố nổi khi còn vướng, không nín thở. Khi đã có khí và thoát vướng, phối hợp đi lên có kiểm soát theo phương án của đơn vị.",
  ].join("\n");
}
export function needsSearch(q: string) {
  return (
    /so cap cuu|so cuu|hoi suc|ngat nuoc|duoi nuoc|dcs|giam ap|lan|cnch|cuu ho|cuu nan|dong chay xiet|erdi|padi|osha|nfpa|ssi|thiet bi chuyen dung/.test(
      q,
    ) &&
    /moi nhat|cap nhat|tieu chuan|quoc te|theo chuan|theo (?:padi|erdi|ssi|osha|nfpa)|thiet bi .*chuyen dung|dong chay xiet|huong dan y te|so cap cuu|so cuu|hoi suc|nghien cuu/.test(
      q,
    )
  );
}
export function retrieve(
  signals: DivingSignal[],
  query: string,
  history: Turn[],
) {
  const q = normalize(query);
  const follow =
    history.length > 0 &&
    /^(neu|con |vay|khi do|the |luc do|truong hop do|roi |sau do)|den (pin )?hong/.test(
      q,
    );
  const topic = follow ? normalize(history.at(-1)!.question) + " " + q : q;
  const dark = blind.test(topic),
    dim = dark || low.test(topic);
  const { gas, trapped } = hazards(topic);
  const mandatory = [
    ...(gas ? ["D05", "X03", ...(dim ? [] : ["T31", "T32"])] : []),
    ...(trapped ? ["D08", "D05"] : []),
  ];
  const exact = Array.from(
    q.matchAll(/\b([tdax])\s*(\d{1,2})\b/g),
    (m) => m[1].toUpperCase() + m[2].padStart(2, "0"),
  );
  const words = [...new Set(topic.match(/[a-z0-9]+/g))].filter(
    (w) =>
      w.length > 1 &&
      !/^(the|nao|khi|toi|la|gi|co|khong|thi|cach|duoi|nuoc)$/.test(w),
  );
  const hints = procedures
    .filter((p) => p.match.test(topic))
    .map((p) => p.signals)
    .join(" ");
  const ranked = signals
    .filter(
      (s) =>
        s.id !== "D13" &&
        !(dim && s.group === "T") &&
        !(dark && s.group === "A"),
    )
    .map((s) => {
      const fields = [
        s.name,
        s.keywords.join(" "),
        s.meaning + " " + Object.values(s.direction ?? {}).join(" "),
        s.howTo,
        s.subGroup,
      ].map(normalize);
      const score =
        fields.reduce(
          (n, f, i) =>
            n +
            words.filter((w) => f.split(/[^a-z0-9]+/).includes(w)).length *
              [6, 4, 3, 2, 1][i],
          0,
        ) + (hints.includes("[" + s.id + "]") ? 10 : 0);
      return { id: s.id, score };
    })
    .sort((a, b) => b.score - a.score);
  const ids = new Set(
    [
      ...new Set([
        ...exact,
        ...mandatory,
        ...ranked.filter((x) => x.score > 0).map((x) => x.id),
      ]),
    ].slice(0, Math.max(7, exact.length + mandatory.length)),
  );
  const comparisons = pairs.filter((row) =>
    row.some((x) => x.match(/[TDAX]\d\d/g)?.some((id) => ids.has(id))),
  );
  for (const row of comparisons)
    for (const id of row.join(" ").match(/[TDAX]\d\d/g) ?? [])
      if (!dim || !id.startsWith("T")) ids.add(id);
  const cards = Array.from(ids, (id) => signals.find((s) => s.id === id))
    .filter((s) => !!s)
    .map((s) => [
      s.id,
      s.name,
      s.howTo,
      s.meaning,
      s.direction,
      s.response,
      s.warnings,
      s.source,
      s.status,
    ]);
  return {
    topic,
    follow,
    dim,
    dark,
    exact,
    ids: [...ids],
    context: JSON.stringify({
      fields: [
        "id",
        "name",
        "howTo",
        "meaning",
        "direction",
        "response",
        "warnings",
        "source",
        "status",
      ],
      cards,
      comparisons,
      visibility: dark
        ? "Không dùng đèn hoặc tay"
        : dim
          ? "Không dùng tay độc lập"
          : "Theo câu hỏi",
    }),
  };
}
export function limitedAnswer(r: ReturnType<typeof retrieve>) {
  if (!r.dim || r.exact.length) return;
  const q = r.topic;
  if (
    !r.dark &&
    !/mac ket|vuong day|vuong luoi|het khi|can binh|mat khi|chuot rut|vop be|quay lai|khong thay duong|tam nhin|nuoc duc|nuoc toi|lan dem/.test(
      q,
    )
  )
    return;
  if (
    /dcs|giam ap|thuyen tac|o nhiem|dau tai|mat lien lac|lanh|tim kiem/.test(
      q,
    ) &&
    !/mac ket|het khi/.test(q)
  )
    return;
  const { trapped, gas } = hazards(q);
  const cramp = /chuot rut|vop be/.test(q);
  if (!r.dark && !trapped && !gas && !cramp && /quay lai/.test(q))
    return scenario("nuoc toi quay lai den")?.replace(
      " [T12]",
      " động tác quay lại",
    );
  if (!r.dark && !trapped && !gas && !cramp && !procedures[4].match.test(q))
    return;
  const steps = [
    gas ? procedures[0].priority : "",
    trapped ? procedures[1].priority : "",
    cramp ? procedures[2].priority : "",
  ].filter(Boolean);
  const report = [
    gas
      ? "[X03] Khi đang tiếp xúc, bóp nhanh liên tiếp báo sự cố hết khí."
      : "",
    trapped
      ? "[D08] Ba lần lắc. Gửi lên báo mắc kẹt không tự ra được. Gửi xuống yêu cầu giữ vị trí khi người lặn thứ hai đang xuống."
      : "",
    !gas && !trapped
      ? "[X02] Bóp để dừng khi đang tiếp xúc. [D06] Một lắc, gửi xuống để dừng di chuyển hoặc dừng lên/xuống, gửi lên để yêu cầu dừng lên/xuống."
      : "",
    !r.dark && !trapped && !gas
      ? "Nếu còn nhìn rõ ánh sáng, [A03] lia nhanh ngang báo sự cố. [A04] chỉ báo đi lên khi thấy rõ thao tác được chiếu sáng."
      : "",
    gas || trapped
      ? "Khi nguy cấp, gửi lên [D05] giật nhanh liên tiếp trên bốn lần. Mặt nước xử lý ngay, không chờ đếm và không phát mã này xuống."
      : "",
  ].filter(Boolean);
  return [
    "1. Xử lý ưu tiên ngay lập tức",
    steps.join(" ") ||
      "Dừng di chuyển, ổn định vị trí, chuyển sang kênh dự phòng đã thống nhất.",
    "2. Tín hiệu liên lạc áp dụng",
    ...report,
    "3. Lưu ý an toàn bắt buộc",
    trapped ? "Mặt nước không kéo mạnh dây để giải thoát." : "",
    gas ? "Không dùng [X03] để xác nhận OK." : "",
    cramp ? "Không có mã riêng cho chuột rút." : "",
    r.dark
      ? "Không dựa vào đèn hoặc ký hiệu tay. Không tự đặt nhịp thay thế."
      : "Không đoán động tác tay khi không nhìn rõ.",
    "Đồng chí tuân thủ phương án an toàn của đơn vị.",
  ]
    .filter(Boolean)
    .join("\n");
}
export function formal(text: string) {
  return text
    .replace(/thân mình/gi, "thân người")
    .replace(
      /^(?:bạn|mình|anh\/chị|em)(?= (?:hãy|nên|cần|có thể)\s)/gimu,
      "Đồng chí",
    )
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, "")
    .replace(/\[CHAT_/g, "")
    .replace(/\b([TDAX]\d{2})\b(?!\])/g, "[$1]");
}
