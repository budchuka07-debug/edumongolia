import assert from "node:assert/strict";
import { buildGoogleFormRecord, formResponseUrl, normalizeEntryId, parseGoogleFormSettings, readGoogleFormConfig } from "./google-form.ts";
import type { ChemAssignment, ChemQuestion, ChemSubmission, ChemTopic, PublicAccount } from "./types.ts";

assert.equal(normalizeEntryId("12345"), "entry.12345");
assert.equal(normalizeEntryId("entry.12345"), "entry.12345");
assert.equal(normalizeEntryId("nope"), "");

assert.equal(
  formResponseUrl("https://docs.google.com/forms/d/e/1FAIpQLSexample/viewform"),
  "https://docs.google.com/forms/d/e/1FAIpQLSexample/formResponse",
);
assert.equal(
  formResponseUrl("https://docs.google.com/forms/d/abc123/edit"),
  "https://docs.google.com/forms/d/abc123/formResponse",
);
assert.equal(formResponseUrl("https://example.com/forms/d/abc"), null);
assert.equal(formResponseUrl("1FAIpQLSexample"), "https://docs.google.com/forms/d/e/1FAIpQLSexample/formResponse");

const previous = {
  url: process.env.EDU_CHEMISTRY_GOOGLE_FORM_URL,
  score: process.env.EDU_CHEMISTRY_GFORM_SCORE,
  answers: process.env.EDU_CHEMISTRY_GFORM_ANSWERS,
  analysis: process.env.EDU_CHEMISTRY_GFORM_ANALYSIS,
};
delete process.env.EDU_CHEMISTRY_GOOGLE_FORM_URL;
delete process.env.EDU_CHEMISTRY_GOOGLE_FORM_ID;
delete process.env.EDU_CHEMISTRY_GFORM_SCORE;
delete process.env.EDU_CHEMISTRY_GFORM_ANSWERS;
delete process.env.EDU_CHEMISTRY_GFORM_ANALYSIS;
const empty = readGoogleFormConfig();
assert.equal(empty.status.configured, true);
assert.equal(empty.config?.entries.answers, "entry.1018448931");
assert.equal(empty.config?.entries.analysis, "entry.1505871278");
assert.equal(empty.config?.entries.studentName, "entry.168311857");
assert.equal(empty.config?.entries.testTitle, "entry.1301277346");
assert.equal(empty.config?.entries.className, "entry.1570586763");
assert.equal(empty.config?.entries.extra, "entry.1462076032");
assert.equal(empty.config?.entries.score, "entry.39079671");
assert.equal(empty.config?.entries.percent, "entry.1683447537");
assert.equal(parseGoogleFormSettings({ formUrl: "https://example.com", entries: { score: "1", answers: "2", analysis: "3" } }), null);
assert.equal(parseGoogleFormSettings({ formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSexample/viewform", entries: { score: "1" } }), null);
const stored = parseGoogleFormSettings({
  formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSexample/viewform",
  entries: { score: "11", answers: "22", analysis: "33" },
});
assert.ok(stored);
assert.equal(readGoogleFormConfig(stored).status.configured, true);
assert.equal(readGoogleFormConfig(stored).config?.entries.score, "entry.11");

const student: PublicAccount = {
  id: "s1",
  email: "child@example.com",
  name: "Child",
  role: "student",
  grade: 6,
};
const assignment: ChemAssignment = {
  id: "asg",
  courseId: "course-grade6-chemistry",
  bank: "classroom",
  title: "Topic test",
  kind: "topic_test",
  topicId: "topic-changes-of-state",
  questionIds: ["q1", "q2"],
  timeLimitSec: 60,
  randomize: false,
  status: "published",
  createdBy: null,
  updatedAt: "2026-12-23T00:00:00.000Z",
};
const questions: ChemQuestion[] = [
  {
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
    options: [{ id: "a", label: "True" }],
    matchPairs: [],
    orderItems: [],
    correctOptionId: "a",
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
  },
];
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
const submission: ChemSubmission = {
  id: "sub",
  assignmentId: "asg",
  studentId: "s1",
  mode: "test",
  startedAt: "2026-12-23T00:00:00.000Z",
  submittedAt: "2026-12-23T00:01:00.000Z",
  answers: { q1: { optionId: "a" } },
  marked: [
    { questionId: "q1", value: { optionId: "a" }, status: "correct", marksEarned: 1, marksAvailable: 1 },
    { questionId: "q2", value: {}, status: "blank", marksEarned: 0, marksAvailable: 0 },
  ],
  score: 1,
  available: 1,
  percent: 100,
  pendingReview: false,
};

const record = buildGoogleFormRecord({ student, assignment, submission, questions, topics });
assert.equal(record.score, "1");
assert.equal(record.available, "1");
assert.equal(record.className, "6");
assert.equal(record.extra, "Grade 6 chemistry");
assert.equal(record.studentName, "Child");
assert.equal(record.testTitle, "Topic test");
assert.match(record.answers, /answer: True/);
assert.match(record.answers, /\(blank\)/);
assert.match(record.analysis, /Score 1\/1/);
assert.match(record.analysis, /Blank unanswered lines/);

if (previous.url) process.env.EDU_CHEMISTRY_GOOGLE_FORM_URL = previous.url;
if (previous.score) process.env.EDU_CHEMISTRY_GFORM_SCORE = previous.score;
if (previous.answers) process.env.EDU_CHEMISTRY_GFORM_ANSWERS = previous.answers;
if (previous.analysis) process.env.EDU_CHEMISTRY_GFORM_ANALYSIS = previous.analysis;
