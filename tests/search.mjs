import assert from "node:assert/strict";
import { makeSearch } from "../src/lib/searchSignals.ts";
import data from "../src/data/signals.json" with { type: "json" };
const search = makeSearch(data);
for (const [group, n] of Object.entries({ T: 35, D: 13, A: 10, X: 5 })) {
  for (const q of [group, group.toLowerCase()]) {
    assert.equal(search(q).length, n);
    assert(search(q).every((s) => s.group === group));
  }
}
for (const q of [
  "G",
  "B",
  "C",
  "M",
  "G01",
  "G5",
  "K12",
  "T99",
  "X09",
  "D20",
  "T00",
  "T123",
  "zzzzzzz",
])
  assert.deepEqual(search(q), []);
for (const [q, id] of Object.entries({
  T24: "T24",
  t1: "T01",
  " t 01 ": "T01",
  D10: "D10",
  X03: "X03",
}))
  assert.deepEqual(
    search(q).map((s) => s.id),
    [id],
  );
for (const [q, id] of [
  ["het khi", "T31"],
  ["giật dây", "D10"],
  ["nuoc toi", "A08"],
])
  assert(search(q).some((s) => s.id === id));
console.log("Strict search OK");
