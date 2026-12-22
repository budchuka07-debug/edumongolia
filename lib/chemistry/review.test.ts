import assert from "node:assert/strict";
import { buildErrorAnalysis, correctAnswerText } from "./review.ts";
import type { ChemQuestion, ChemTopic } from "./types.ts";

const question: ChemQuestion = {
  id: "q1",
  courseId: "course-grade6-chemistry",
  bank: "classroom",
  grade: 6,
  subject: "chemistry",
  topicId: "topic-changes-of-state",
  type: "multiple_choice",
  prompt: "Ice melting is a change of state.",
  promptLanguage: "en",
  imagePath: null,
  options: [
    { id: "a", label: "True" },
    { id: "b", label: "False" },
  ],
  matchPairs: [],
  orderItems: [],
  correctOptionId: "a",
  acceptedAnswers: [],
  correctOrder: [],
  explanationEn: "Melting is a change of state.",
  explanationMn: "Хайлах нь төлөв өөрчлөгдөх.",
  difficulty: "easy",
  marks: 1,
  timeLimitSec: null,
  autoGrade: true,
  createdBy: null,
  updatedAt: "2026-12-23T00:00:00.000Z",
};

const topics: ChemTopic[] = [
  {
    id: "topic-changes-of-state",
    courseId: "course-grade6-chemistry",
    slug: "changes-of-state",
    title: { mn: "Төлөв", en: "Changes of state" },
    summary: { mn: "", en: "" },
    workingNote: "",
    officialCodes: [],
    createdBy: null,
  },
];

assert.equal(correctAnswerText(question), "True");

const analysis = buildErrorAnalysis({
  questions: [question],
  topics,
  marked: [
    { questionId: "q1", value: { optionId: "b" }, status: "incorrect", marksEarned: 0, marksAvailable: 1 },
  ],
});
assert.equal(analysis.counts.incorrect, 1);
assert.equal(analysis.mistakes[0]?.correctAnswer, "True");
assert.equal(analysis.mistakes[0]?.yourAnswer, "False");
assert.equal(analysis.topics[0]?.missed, 1);
