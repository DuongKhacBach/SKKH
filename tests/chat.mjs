import { tsImport } from "tsx/esm/api";
const { searchBrief } = await tsImport(
  "../src/data/knowledge/searchPatterns.ts",
  import.meta.url,
);
const router = await tsImport("../src/lib/knowledgeRouter.ts", import.meta.url);
const { communicationBrief } = await tsImport(
  "../src/data/knowledge/legalAndTeamOps.ts",
  import.meta.url,
);
import {
  publicSafety,
  emergencyGuidance,
  referenceGuidance,
  safetyContext,
} from "../src/data/publicSafety.ts";
import {
  scenarioRules,
  scenario,
  refusal,
  procedures,
} from "../src/data/divingProcedures.ts";
import assert from "node:assert/strict";
import data from "../src/data/signals.json" with { type: "json" };
const { knowledgeBase, directAnswer } = buildKnowledge(data);
import { buildKnowledge } from "../src/data/knowledgeBase.ts";
import { readFileSync } from "node:fs";
import ts from "typescript";
assert(!/imageUrl|keywords/.test(knowledgeBase));
assert.match(
  directAnswer("D10"),
  /Gửi xuống: Di chuyển sang trái\.\n↑ Gửi lên/,
);
for (const q of ["G01", "D13", "B05", "T99", "X09", "D13 có nghĩa là gì?"])
  assert.equal(directAnswer(q), refusal);
const source = readFileSync("src/app/api/chat/handler.ts", "utf8");
const code = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const aiModules = Object.assign(
  {},
  ...(await Promise.all(
    [
      "retriever",
      "systemPrompt",
      "citations",
      "conversation",
      "shopping",
      "models",
    ].map((name) => tsImport("../src/lib/ai/" + name + ".ts", import.meta.url)),
  )),
);
const calls = [];
let usedKey;
let version;
let unlocked = false;
let observed;
let mode = "success";
class GoogleGenAI {
  constructor({ apiKey, httpOptions }) {
    usedKey = apiKey;
    this.apiVersion = httpOptions?.apiVersion;
  }
  models = {
    async generateContent(options) {
      observed = options;
      if (mode === "slow" && options.model === "gemini-helium") {
        throw new DOMException("Model took too long", "TimeoutError");
      }
      if (mode === "search404" && options.config.tools) {
        throw Object.assign(new Error("model not found"), { status: 404 });
      }
      if (options.config.tools)
        return {
          text: "Theo nguồn y tế",
          candidates: [
            {
              groundingMetadata: {
                groundingChunks: [
                  { web: { title: "WHO", uri: "https://www.who.int/" } },
                  { web: { title: "WHO", uri: "https://www.who.int/" } },
                  { web: { title: "x", uri: "javascript:alert(1)" } },
                ],
              },
            },
          ],
        };
      return { text: "Trả lời dự phòng" };
    },
    generateContentStream: async ({ model, config, contents }) => {
      version = this.apiVersion;
      observed = { model, config, contents };
      assert(
        config.systemInstruction.includes("VÙNG 3") ||
          config.systemInstruction.includes("đa lĩnh vực"),
      );
      if (typeof mode === "number")
        throw Object.assign(Error(), { status: mode });
      calls.push(model);
      if (calls.length === 1)
        throw Object.assign(new Error("model not found"), { status: 404 });
      return (async function* () {
        if (calls.length === 2)
          throw Object.assign(new Error("rate limit"), { status: 429 });
        if (mode === "empty") return;
        yield { text: "Một " };
        if (mode === "stall" && model === "gemini-helium")
          throw new DOMException("slow", "TimeoutError");
        if (mode === "interrupt") throw Error();
        yield { text: "hai", candidates: [{ finishReason: "STOP" }] };
      })();
    },
  };
}
const route = {},
  env = { GEMINI_API_KEY: "vip-test" };
const access = {};
new Function(
  "exports",
  "require",
  "process",
  ts.transpileModule(readFileSync("src/lib/ai/access.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText,
)(
  access,
  () => ({ authenticated: async (scope) => unlocked && scope === "chat-vip" }),
  { env },
);
new Function("exports", "require", "process", code)(
  route,
  (mod) =>
    mod === "@google/genai"
      ? { GoogleGenAI }
      : {
          ...router,
          ...aiModules,
          verifyReference: async () => false,
          ...access,
          async *liveText(ai, model) {
            if (typeof mode === "number")
              throw Object.assign(Error(), { status: mode });
            version = ai.apiVersion;
            observed = { model };
            yield { text: "Live OK", candidates: [{ finishReason: "STOP" }] };
          },
          searchBrief,
          communicationBrief,
          publicSafety,
          emergencyGuidance,
          referenceGuidance,
          safetyContext,
          buildKnowledge,
          getSignals: async () => data,
          directAnswer,
          scenarioRules,
          scenario,
          refusal,
        },
  { env },
);
const post = (body = "So sánh tay và dây") =>
  route.POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      body,
    }),
  );
assert.equal(
  await (await post("bóp tay mấy lần báo nạn nhân")).text(),
  aiModules.unknown,
);
const missing = await post();
assert.equal(missing.status, 500);
assert.match((await missing.json()).error, /mặc định/);
env.GEMINI_DEFAULT_API_KEY = "default-test";

assert.equal(await (await post()).text(), "Một hai");
assert.deepEqual(calls, [
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
]);
assert.equal(usedKey, "default-test");
const selected = (model, vip = false, origin = "https://chat.test") =>
  route.POST(
    new Request("https://chat.test/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-chat-mode": "stream",
        origin,
      },
      body: JSON.stringify({
        message: "Thủ đô Nhật Bản là gì?",
        history: [],
        model,
        vip,
      }),
    }),
  );
assert.equal((await selected("flash", true)).status, 401);
assert.equal((await selected("gemini-4-carbon")).status, 400);
assert.equal((await selected("flash", "true")).status, 400);
unlocked = true;
assert.equal((await selected("flash", true, "https://other.test")).status, 401);
for (const [model, id] of [
  ["flash", "gemini-3-flash-preview"],
  ["helium", "gemini-helium"],
  ["gemini4", "gemini-4-live"],
]) {
  const authorized = await selected(model, true);
  assert.equal(version, "v1beta");
  assert.equal(authorized.headers.get("x-chat-model"), id);
  assert.match(await authorized.text(), /CHAT_DONE/);
  assert.equal(usedKey, "vip-test");
  const regular = await selected(model);
  assert.match(await regular.text(), /CHAT_DONE/);
  assert.equal(usedKey, "default-test");
}
mode = "stall";
assert.match(
  await (await selected("helium")).text(),
  /\[CHAT_RESET\]\[CHAT_MODEL=gemini-3-flash-preview\]Một hai\[CHAT_DONE\]/,
);
assert.equal(usedKey, "default-test");
unlocked = false;
console.log(
  "Explicit model selection, server VIP checks and mid-stream timeout passed",
);

mode = "empty";
assert.equal(await (await post()).text(), "Trả lời dự phòng");
mode = "interrupt";
assert.match(await (await post()).text(), /CHAT_RESET.*Trả lời dự phòng/);
for (const n of [403, 429, 404]) {
  mode = n;
  const r = await post();
  assert.equal(r.status, n);
  assert((await r.json()).error);
}
for (const [q, id] of [
  ["Gặp nguy hiểm dưới nước cần làm gì?", "T06"],
  ["Tôi bị chuột rút dưới nước phải xử lý và báo hiệu thế nào?", "T05"],
  ["Dưới nước tối muốn báo quay lại dùng đèn thế nào?", "A08"],
  ["Bị mắc kẹt dưới nước báo dây thế nào?", "D08"],
  ["hết khí", "T31"],
  ["đau tai", "T28"],
  ["tôi bị lạnh", "T29"],
  ["hỗ trợ trên mặt nước", "T35"],

  ["nước tối không thấy đường", "A04"],
]) {
  const text = await (await post(q)).text();
  assert(
    text.includes("[" + id + "]") &&
      text.includes("3. Lưu ý") &&
      text.includes("đơn vị."),
    q + text,
  );
}
assert.equal(await (await post("G01")).text(), aiModules.unknown);
mode = "success";
assert.equal(await (await post("dạy tôi nấu ăn")).text(), "Một hai");
assert.match(observed.config.systemInstruction, /đa lĩnh vực/);
const signals = JSON.parse(readFileSync("src/data/signals.json"));
for (const [, id] of JSON.stringify(procedures).matchAll(/\[([A-Z]\d+)\]/g))
  assert(signals.some((s) => s.id === id));
console.log(
  "All scenarios, refusals, model fallback, auth, quota and stream recovery passed",
);
for (const [question, expected] of [
  ["bị đuối nước thì sao", /114.*115/s],
  ["bi duoi nuoc thi sao", /phao/],
  ["phòng chống đuối nước", /Giám sát/],
  ["Nấu ăn bị cháy nhà", /114/],
  ["kẹt thang máy", /Không cạy/],
  ["điện giật", /ngắt điện/],
  ["bình chữa cháy", /PASS/],
  ["rò rỉ gas", /tia lửa/],
  ["lũ quét", /114/],
]) {
  const body = await (await post(question)).text();

  assert.match(body, expected);
  assert.match(body, /https:\/\//);
}
assert.equal(publicSafety("dưới nước", "duoi nuoc"), undefined);
assert.equal(
  publicSafety("gặp nguy hiểm dưới nước", "gap nguy hiem duoi nuoc"),
  undefined,
);

assert.equal(
  router.selectRelevantKnowledge("Tổng quan CNCH dưới nước").ids.length,
  4,
);
assert.deepEqual(
  new Set(
    router.selectRelevantKnowledge("tim kiem vong tron trong nuoc duc").ids,
  ),
  new Set(["searchPatterns", "emergencyAndPhysiology"]),
);
mode = "success";
assert.match(
  await (await post("tim kiem duoi nuoc theo jackstay")).text(),
  /Một hai/,
);

assert.match(
  await (await post("Phân biệt LKP và PLS khi tìm kiếm dưới nước")).text(),
  /vị trí cuối/,
);
assert.match(
  await (await post("Tìm kiếm vòng tròn dưới nước như thế nào?")).text(),
  /bán kính/,
);

const askJSON = async (message, history = []) =>
  (
    await route.POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, history }),
      }),
    )
  ).text();
const prior = observed;
assert.match(await askJSON("D04 là gì?"), /\[D04\].*Gửi xuống.*Gửi lên/s);
assert.equal(observed, prior);
const trapped = await askJSON("Bị mắc kẹt dưới nước tối, báo dây thế nào?");
assert.match(trapped, /\[D08\].*không kéo mạnh/s);
assert.doesNotMatch(trapped, /\[T\d\d\]/);
const first = "Nước tối dùng đèn thế nào?";
const follow = await askJSON("Nếu đèn pin hỏng thì sao?", [
  { question: first, reply: await askJSON(first) },
]);
assert.match(follow, /\[D06\]/);
assert.doesNotMatch(follow, /\[[TA]\d\d\]/);
const web = aiModules.unpack(
  await askJSON(
    "Quy trình sơ cấp cứu nạn nhân ngạt nước mới nhất theo chuẩn PCCC/y tế",
  ),
);
assert.deepEqual(observed.config.tools, [{ googleSearch: {} }]);
mode = "slow";
const plainFallback = await route.POST(
  new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "x-chat-mode": "plain", "content-type": "application/json" },
    body: JSON.stringify({
      message: "Kể tên hai loại trái cây.",
      model: "helium",
      history: [],
    }),
  }),
);
assert.equal(
  plainFallback.headers.get("x-chat-model"),
  "gemini-3-flash-preview",
);
assert.equal(await plainFallback.text(), "Trả lời dự phòng");
mode = "search404";
const noSearch = aiModules.unpack(
  await askJSON("Tìm link mua máy ảnh tại Việt Nam"),
);
assert.match(noSearch.text, /chưa xác minh/);
assert.match(noSearch.links[0].uri, /www\.google\.com\/search/);
mode = "success";
assert.deepEqual(web.links, [{ title: "WHO", uri: "https://www.who.int/" }]);
assert(
  !aiModules.trusted({ title: "WHO", uri: "https://who.int.example.org/" }),
);
assert.equal(
  aiModules.formal("Bạn nên bảo vệ trẻ em và bạn lặn 😃").trim(),
  "Đồng chí nên bảo vệ trẻ em và bạn lặn",
);
const result = aiModules.retrieve(data, "Giải thích T23", []);
assert.equal(result.ids[0], "T23");
assert(result.ids.includes("T24"));
assert.match(result.context, /nửa bình/);
await askJSON(
  "Phân tích khác biệt hai kênh liên lạc",
  Array.from({ length: 7 }, (_, i) => ({
    question: "Lượt " + i,
    reply: "Trả lời",
  })),
);
assert.equal(observed.contents.length, 11);
assert.equal(observed.contents[0].parts[0].text, "Lượt 2");
assert.equal(observed.contents[1].role, "model");
assert.equal(observed.config.temperature, 0.15);
assert.equal(observed.config.topP, 0.85);
assert.equal(observed.config.tools, undefined);
assert.doesNotMatch(
  await askJSON("Tầm nhìn bằng 0, báo thế nào?"),
  /\[[TA]\d\d\]/,
);
assert.match(await askJSON("D13 là gì?"), /dự phòng chưa gán nghĩa/);
console.log(
  "AI retrieval, memory, tone, low visibility and grounded citations passed",
);

const beforeHello = observed;
assert.equal(
  await askJSON("Xin chào AI!"),
  "Xin chào đồng chí, tôi có thể giúp gì cho đồng chí hôm nay?",
);
assert.equal(observed, beforeHello);
for (const q of [
  "Hướng dẫn nấu phở",
  "Lập trình Python",
  "Vitamin B12 là gì?",
  "Nêu cách làm thơ lục bát",
  "Thủ đô Nhật Bản là gì?",
]) {
  assert.equal(await askJSON(q), "Một hai");
  assert.equal(observed.model, "gemini-3-flash-preview");
  assert.equal(observed.config.thinkingConfig.thinkingLevel, "MINIMAL");
  assert.match(observed.config.systemInstruction, /đa lĩnh vực/);
  assert.equal(observed.config.tools, undefined);
  assert.doesNotMatch(observed.config.systemInstruction, /D08/);
}
assert.equal(
  aiModules.chatIntent("Link mua áo phao rẻ nhất ở VN", []).rescueJacket,
  true,
);
assert.equal(
  aiModules.chatIntent("Tìm áo phao lông vũ mùa đông", []).rescueJacket,
  false,
);
assert.equal(
  aiModules.chatIntent("Trời mưa thì nên làm gì?", []).shopping,
  false,
);
assert.equal(
  aiModules.chatIntent("Còn loại rẻ hơn?", [
    { question: "mua áo phao", reply: "" },
  ]).rescueJacket,
  true,
);
const uri = aiModules.shopPages[0];
const product = {
  "@type": "Product",
  name: "Áo phao cứu sinh",
  offers: {
    price: "120000",
    priceCurrency: "VND",
    availability: "https://schema.org/InStock",
    url: uri,
  },
};
const price = () =>
  aiModules.readOffer(
    '<script type="application/ld+json">' +
      JSON.stringify(product) +
      "</script>",
    uri,
  );
const offer = price();
assert.equal(offer.price, 120000);
product.offers.availability = "https://schema.org/OutOfStock";
assert.equal(price(), undefined);
const comparison = aiModules.unpack(
  aiModules.searchReply("áo phao", true, [offer]),
);
assert.equal(comparison.links[0].uri, uri);
assert.match(comparison.links.at(-1).uri, /www.google.com\/search/);
assert.doesNotMatch(comparison.text, /rẻ nhất Việt Nam/);
assert.equal(
  aiModules.unpack(aiModules.searchReply("máy tính", true, [])).links.length,
  1,
);
assert.equal(
  aiModules.trusted({
    title: "evil",
    uri: "https://www.google.com.evil.com/search?q=x",
  }),
  false,
);
await askJSON("Giá vàng hôm nay tại Việt Nam?");
assert.equal(observed.model, "gemini-3.5-flash-lite");
assert.deepEqual(observed.config.tools, [{ googleSearch: {} }]);
console.log(
  "General conversation, greeting, vendor prices, search and fallback passed",
);

const previousCall = observed;
assert(aiModules.chains.helium.includes("gemini-3.1-flash-live-preview"));
assert(aiModules.chains.flash.includes("gemini-4-live"));
assert.match(
  await askJSON("Mục đích của kênh liên lạc dự phòng khi lặn là gì?"),
  /tầm nhìn.*hai chiều/s,
);
assert.match(
  await askJSON("Trước khi lặn cần kiểm tra liên lạc thế nào?"),
  /tiêu chí dừng/,
);
assert.equal(
  communicationBrief("Đang mất liên lạc dưới nước phải làm gì?"),
  undefined,
);
for (const [question, expected] of [
  [
    "Có nên dội nước khi chảo mỡ bốc cháy?",
    /Không dùng nước.*không di chuyển/is,
  ],
  ["Thiết bị điện bốc cháy", /Không dùng nước.*cầu dao/s],
  [
    "Cửa căn hộ nóng, hành lang đầy khói do cháy chung cư",
    /Không mở cửa nóng.*114/s,
  ],
  ["Sau khi lặn tê chân và đi loạng choạng", /115.*không lặn.*gần nhất/s],
  ["Không bị đuối nước. Báo quay lại bằng đèn thế nào?", /\[A08\]/],
  ["Hết khí khi bị quấn dây", /\[T32\].*\[D05\].*\[D08\]/s],
  ["D10 có mấy giật, mấy lắc?", /Hai giật rồi một lắc.*Gửi xuống.*Gửi lên/s],
  ["D08 gửi lên và gửi xuống khác gì?", /Gửi xuống.*Gửi lên/s],
  ["T24 có phải nửa bình?", /100 bar.*Không mặc định/s],
  ["X03 để báo OK được không?", /Không dùng \[X03\]/],
])
  assert.match(await askJSON(question), expected, question);
const zero = await askJSON("Tầm nhìn bằng 0, hết khí và vướng dây");
assert.match(zero, /gửi lên \[D05\]/);
assert.doesNotMatch(zero, /\[[TA]\d\d\]/);
const nextAid = await askJSON("Nếu bé không thở nữa thì sao?", [
  { question: "Đưa trẻ bị đuối nước lên bờ", reply: "" },
]);
assert.match(nextAid, /115.*hồi sức/s);
assert.doesNotMatch(nextAid, /đồng chí em|trẻ đồng chí|\[[TDAX]\d\d\]/);
assert.equal(observed, previousCall);
const required = aiModules.retrieve(data, "Hết khí và bị vướng dây", []).ids;
for (const code of ["T32", "D05", "D08", "X03"])
  assert(required.includes(code));
mode = "search404";
assert.match(
  await askJSON("Tìm trên Google hướng dẫn mới nhất về bệnh giảm áp của DAN"),
  /Chưa xác minh.*https:\/\/dan.org/s,
);
console.log(
  "Priority incidents, follow-ups, direct CMS lookups and official fallback passed",
);
