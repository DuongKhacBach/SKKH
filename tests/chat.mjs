import assert from "node:assert/strict";
import { knowledgeBase, directAnswer } from "../src/data/knowledgeBase.ts";
import { readFileSync } from "node:fs";
import ts from "typescript";
assert(!/imageUrl|keywords/.test(knowledgeBase));
assert.match(
  directAnswer("D10"),
  /Gửi xuống: Di chuyển sang trái\.\n↑ Gửi lên/,
);
for (const q of ["G01", "D13", "Bóp tay mấy lần báo nạn nhân?"])
  assert.match(directAnswer(q), /^Chưa có quy ước/);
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
    async generateContentStream({ model }) {
      calls.push(model);
      if (calls.length === 1)
        throw Object.assign(new Error("model not found"), { status: 404 });
      return (async function* () {
        if (calls.length === 2)
          throw Object.assign(new Error("rate limit"), { status: 429 });
        if (mode === "empty") return;
        yield { text: "Một " };
        if (mode === "interrupt") throw Error();
        yield { text: "hai" };
      })();
    },
  };
}
const route = {},
  env = {};
new Function("exports", "require", "process", code)(
  route,
  (mod) =>
    mod === "@google/genai" ? { GoogleGenAI } : { knowledgeBase, directAnswer },
  { env },
);
const post = () =>
  route.POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      body: "So sánh tay và dây",
    }),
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
assert.match(await (await post()).text(), /CHAT_ERROR/);
mode = "interrupt";
assert.match(await (await post()).text(), /CHAT_ERROR/);
console.log("Chat fallback, missing key, empty and interrupted responses OK");
