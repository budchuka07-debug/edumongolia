import assert from "node:assert/strict";
import { applyTeacherMark, gradeAttempt, gradeOne, rescore } from "./grade.ts";
import { publicQuestionHasKey, toPublicQuestion } from "./public.ts";
import type { ChemQuestion } from "./types.ts";

function sample(partial: Partial<ChemQuestion> & Pick<ChemQuestion, "id" | "type">): ChemQuestion {
  return {
    courseId: "course-grade6-chemistry",
    bank: "classroom",
    grade: 6,
    subject: "chemistry",
    topicId: "topic-materials-properties",
    prompt: "Sample",
    promptLanguage: "en",
    imagePath: null,
    options: [],
    matchPairs: [],
    orderItems: [],
    correctOptionId: null,
    acceptedAnswers: [],
    correctOrder: [],
    explanationEn: "",
    explanationMn: "",
    difficulty: "easy",
    marks: 1,
    timeLimitSec: null,
    autoGrade: true,
    createdBy: null,
    updatedAt: "2026-12-23T00:00:00.000Z",
    ...partial,
  };
}

const mcq = sample({
  id: "q-mp-1",
  type: "multiple_choice",
  options: [
    { id: "a", label: "Melting point" },
    { id: "b", label: "Colour" },
    { id: "c", label: "Mass" },
    { id: "d", label: "Volume" },
  ],
  correctOptionId: "a",
});
const short = sample({
  id: "q-sol-1",
  type: "scientific_reasoning",
  autoGrade: false,
  marks: 2,
});
const fill = sample({
  id: "q-slg-1",
  type: "fill_blank",
  acceptedAnswers: ["space"],
});

const blank = gradeOne(mcq, {});
assert.equal(blank.status, "blank");
assert.equal(blank.marksEarned, 0);
assert.equal(blank.marksAvailable, 0);

const right = gradeOne(mcq, { optionId: "a" });
assert.equal(right.status, "correct");
assert.equal(right.marksEarned, 1);

const pending = gradeOne(short, { text: "Particles move faster in warm water." });
assert.equal(pending.status, "pending");
assert.equal(pending.marksEarned, 0);
assert.equal(pending.marksAvailable, 2);

const fillRight = gradeOne(fill, { text: " Space " });
assert.equal(fillRight.status, "correct");

const attempt = gradeAttempt([mcq, short, fill], {
  [mcq.id]: { optionId: "b" },
  [short.id]: { text: "Because it is warm." },
});
assert.equal(attempt.score, 0);
assert.equal(attempt.available, 1);
assert.equal(attempt.pendingReview, true);
assert.equal(attempt.marked.find((item) => item.questionId === fill.id)?.status, "blank");

const reviewed = applyTeacherMark(short, pending, "correct");
assert.equal(reviewed.status, "correct");
assert.equal(reviewed.marksEarned, 2);
const scored = rescore([right, reviewed, blank]);
assert.equal(scored.score, 3);
assert.equal(scored.available, 3);
assert.equal(scored.pendingReview, false);

const published = toPublicQuestion(mcq);
assert.equal(publicQuestionHasKey(published), false);
assert.equal("correctOptionId" in published, false);
assert.equal(published.options.length, 4);
