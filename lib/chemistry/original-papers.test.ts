import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("./original-papers.ts", import.meta.url), "utf8");
const questionIds = [...source.matchAll(/id: "(q-orig-[ab]\d+)"/g)].map((match) => match[1]);
const paperA = questionIds.filter((id) => id.startsWith("q-orig-a"));
const paperB = questionIds.filter((id) => id.startsWith("q-orig-b"));

assert.equal(new Set(questionIds).size, 20);
assert.equal(paperA.length, 10);
assert.equal(paperB.length, 10);
assert.match(source, /bank: "international"/);
assert.match(source, /Original practice:/);
assert.match(source, /Original practice paper A/);
assert.match(source, /Original practice paper B/);
assert.match(source, /not an official paper/);
assert.doesNotMatch(source, /past paper|official Cambridge|Cambridge International Examinations/i);
assert.equal([...source.matchAll(/explanationEn:/g)].length, 21);
assert.equal([...source.matchAll(/explanationMn:/g)].length, 21);
assert.match(source, /correctOptionId:/);
assert.match(source, /acceptedAnswers:/);
assert.match(source, /matchPairs:/);
assert.match(source, /correctOrder:/);
