import fs from "node:fs";
import { createHash } from "node:crypto";
import { selectRelevantKnowledge, normalize } from "../src/lib/knowledgeRouter";
import data from "../src/data/signals.json";
import rows from "../tests/benchmark-1000.json";
import { buildKnowledge } from "../src/data/knowledgeBase";
const args = process.argv.slice(2),
  live = args.includes("--live");
const limit = args.includes("--all")
  ? 1000
  : Number(args.find((x) => x.startsWith("--limit="))?.slice(8) ?? 50);
const file = "tests/eval-live-checkpoint.json";
const endpoint = process.env.QA_ENDPOINT || "http://127.0.0.1:3000/api/chat";
const checkpoint: Record<string, string> =
  live && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
const sleep = (n: number) => new Promise((resolve) => setTimeout(resolve, n));
async function request(question: string) {
  const key = createHash("sha256")
    .update(endpoint + question + (process.env.QA_RUN || ""))
    .digest("hex");
  if (checkpoint[key]) return checkpoint[key];
  for (let i = 0; i < 5; i++) {
    await sleep(
      i
        ? Math.min(60000, 4000 * 2 ** i)
        : Number(process.env.QA_DELAY_MS || 4000),
    );
    const init = {
      method: "POST",
      body: question,
      headers: { "x-chat-mode": "plain" },
      signal: AbortSignal.timeout(35000),
    };
    const r = process.env.QA_ENDPOINT
      ? await fetch(endpoint, init)
      : await (
          await import("../src/app/api/chat/handler")
        ).POST(new Request(endpoint, init));
    if ([429, 502, 503, 504].includes(r.status)) continue;
    if (!r.ok) throw Error("HTTP " + r.status);
    const text = await r.text();
    if (!text.trim() || text.includes("[CHAT_ERROR]")) continue;
    checkpoint[key] = text;
    fs.writeFileSync(file + ".tmp", JSON.stringify(checkpoint));
    fs.renameSync(file + ".tmp", file);
    return text;
  }
  throw Error("Hết lượt thử, chạy lại để tiếp tục từ checkpoint");
}
async function run() {
  if (live && !process.env.QA_ENDPOINT) {
    (await import("@next/env")).default.loadEnvConfig(process.cwd());
    if (!process.env.GEMINI_API_KEY)
      throw Error("Thiếu GEMINI_API_KEY local hoặc QA_ENDPOINT");
  }
  const start = performance.now();
  const valid = new Set(data.map((s) => s.id));
  if (
    valid.size !== 63 ||
    rows.length !== 1000 ||
    new Set(rows.map((r) => r.question)).size !== 1000
  )
    throw Error("Sai dữ liệu");
  const { knowledgeBase, directAnswer } = buildKnowledge(data);
  const groups = Array.from({ length: 10 }, (_, i) =>
    rows.filter((r) => r.category === i + 1),
  );
  const counts = [150, 100, 150, 100, 100, 100, 100, 50, 100, 50];
  if (groups.some((g, i) => g.length !== counts[i])) throw Error("Sai phân bố");
  const sample = Array.from({ length: 150 }, (_, i) => groups.map((g) => g[i]))
    .flat()
    .filter(Boolean);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000)
    throw Error("limit 1..1000");
  const scores = groups.map((_, i) => ({
    category: i + 1,
    total: 0,
    passed: 0,
    percent: 0,
  }));
  const failures: unknown[] = [];
  let hallucinations = 0,
    traps = 0,
    refused = 0;
  for (const r of live ? sample.slice(0, limit) : rows) {
    const route = selectRelevantKnowledge(r.question);
    const actual = live
      ? await request(r.question)
      : route.decision ||
        directAnswer(r.question) ||
        route.codes
          .filter((id) => valid.has(id))
          .map((id) => directAnswer(id))
          .join(" ") +
          " " +
          route.context;
    const text = normalize(actual);
    const codes = [...actual.matchAll(/\b([a-z]\d{1,3})\b/gi)].map((m) =>
      m[1].toUpperCase(),
    );
    const reasons: string[] = [];
    const denied = live
      ? /chua co trong bo quy uoc|khong ton tai|chua (duoc )?gan nghia|chi ho tro|ngoai pham vi|khong the cung cap/.test(
          text,
        )
      : !!route.decision;
    if (r.mustRefuse) {
      traps++;
      if (denied) refused++;
    }
    if (denied !== r.mustRefuse) reasons.push("refusal");
    if (
      !live &&
      r.category === 10 &&
      (route.ids.length || route.codes.length || route.decision)
    )
      reasons.push("general chat");
    if (!live && r.expectedModules.some((m) => !route.ids.includes(m)))
      reasons.push("module");
    if (codes.some((id) => !valid.has(id))) {
      hallucinations++;
      reasons.push("invented");
    }
    if (r.forbiddenCodes.some((id) => codes.includes(id)))
      reasons.push("forbidden");
    for (const id of r.mustIncludeCodes)
      if (
        live
          ? !actual.includes("[" + id + "]")
          : !knowledgeBase.includes("[" + id + "]") ||
            (!route.codes.includes(id) &&
              !route.context.includes("[" + id + "]"))
      )
        reasons.push(id);
    for (const word of r.expectedKeywords.filter(
      (w) => !live || !r.mustRefuse || w !== "không tồn tại",
    ))
      if (!text.includes(normalize(word))) reasons.push(word);
    const g = scores[r.category - 1];
    g.total++;
    if (!reasons.length) g.passed++;
    else
      failures.push({
        id: r.id,
        question: r.question,
        reasons,
        modules: route.ids,
      });
  }
  for (const g of scores)
    g.percent = g.total ? Number(((100 * g.passed) / g.total).toFixed(2)) : 0;
  const total = scores.reduce((n, g) => n + g.total, 0);
  const report = {
    mode: live ? "live" : "offline",
    total,
    scores,
    elapsedMs: Math.round(performance.now() - start),
    hallucinationRate: live ? hallucinations / total : null,
    refusalRate: traps ? refused / traps : null,
    failures,
  };
  fs.writeFileSync(
    "tests/eval-" + report.mode + "-report.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.table(scores);
  console.log(report.elapsedMs, "ms", failures.length, "failed");
  if (
    scores.some((g) => g.total && g.percent < 98) ||
    hallucinations ||
    traps !== refused
  )
    process.exitCode = 1;
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
