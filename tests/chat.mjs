import { tsImport } from "tsx/esm/api";
const { searchBrief } = await tsImport(
  "../src/data/knowledge/searchPatterns.ts",
  import.meta.url,
);
const router = await tsImport("../src/lib/knowledgeRouter.ts", import.meta.url);
import { publicSafety, safetyContext } from "../src/data/publicSafety.ts";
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
const source = readFileSync("src/app/api/chat/route.ts", "utf8");
const code = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const calls = [];
let mode = "success";
class GoogleGenAI {
  models = {
    async generateContent() {
      return { text: "Trả lời dự phòng" };
    },
    async generateContentStream({ model, config }) {
      assert(config.systemInstruction.includes("VÙNG 3"));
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
        if (mode === "interrupt") throw Error();
        yield { text: "hai", candidates: [{ finishReason: "STOP" }] };
      })();
    },
  };
}
const route = {},
  env = {};
new Function("exports", "require", "process", code)(
  route,
  (mod) =>
    mod === "@google/genai"
      ? { GoogleGenAI }
      : {
          ...router,
          searchBrief,
          publicSafety,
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
  refusal,
);
const missing = await post();
assert.equal(missing.status, 500);
assert.match((await missing.json()).error, /GEMINI_API_KEY/);
env.GEMINI_API_KEY = "test";
env.GEMINI_MODEL = "custom";
assert.equal(await (await post()).text(), "Một hai");
assert.deepEqual(calls, [
  "custom",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
]);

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
assert.equal(await (await post("G01")).text(), refusal);
assert.match(await (await post("dạy tôi nấu ăn")).text(), /chỉ hỗ trợ/);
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
  if (!/duoi nuoc|đuối nước/.test(question)) {
    assert.equal(body, router.outsideScope);
    continue;
  }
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
