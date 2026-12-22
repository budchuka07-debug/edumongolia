import assert from "node:assert/strict";
import { classroomPayloadFromStore, storeFromClassroomPayload } from "./durable.ts";
import { emptyStore } from "./seed.ts";
import { studentCanSeeOwned, teacherOwns } from "./ownership.ts";

const store = emptyStore();
store.accounts.push({
  id: "teacher-a",
  email: "teacher.a@example.com",
  name: "Teacher A",
  role: "teacher",
  grade: null,
  salt: "salt",
  passwordHash: "hash",
  createdAt: "2026-12-23T00:00:00.000Z",
});
store.topics.push({
  id: "topic-teacher-a",
  courseId: "course-grade6-chemistry",
  slug: "teacher-a-topic",
  title: { mn: "A", en: "A" },
  summary: { mn: "A", en: "A" },
  workingNote: "Teacher topic",
  officialCodes: [],
  createdBy: "teacher-a",
});
store.lessons.push({
  id: "lesson-teacher-a",
  courseId: "course-grade6-chemistry",
  topicId: "topic-teacher-a",
  slug: "teacher-a-lesson",
  title: { mn: "A", en: "A" },
  body: [{ mn: "A", en: "A" }],
  published: true,
  access: "free",
  createdBy: "teacher-a",
  videoUrl: "https://www.youtube.com/watch?v=abcdefghijk",
  videoEmbedUrl: "https://www.youtube.com/embed/abcdefghijk",
});
store.submissions.push({
  id: "sub-1",
  assignmentId: "asg-teacher-a",
  studentId: "student-1",
  mode: "test",
  startedAt: "2026-12-23T00:00:00.000Z",
  submittedAt: "2026-12-23T00:10:00.000Z",
  answers: {},
  marked: [],
  score: 1,
  available: 1,
  percent: 100,
  pendingReview: false,
});

const payload = classroomPayloadFromStore(store);
assert.equal(payload.topics.some((item) => item.id === "topic-materials-properties"), false);
assert.equal(payload.lessons.some((item) => item.createdBy === null), false);
assert.equal(payload.topics[0]?.createdBy, "teacher-a");
assert.equal(payload.lessons[0]?.videoUrl, "https://www.youtube.com/watch?v=abcdefghijk");
assert.equal(payload.accounts[0]?.role, "teacher");
assert.equal(payload.submissions[0]?.id, "sub-1");

const restored = storeFromClassroomPayload(payload);
assert.equal(restored.topics.some((item) => item.id === "topic-teacher-a" && item.createdBy === "teacher-a"), true);
assert.equal(restored.lessons.some((item) => item.id === "lesson-teacher-a"), true);
assert.equal(restored.topics.some((item) => item.id.startsWith("topic-") && item.createdBy === null), true);
assert.equal(teacherOwns(restored.lessons.find((item) => item.id === "lesson-teacher-a")?.createdBy, "teacher-b"), false);
assert.equal(
  studentCanSeeOwned(
    restored.lessons.find((item) => item.id === "lesson-teacher-a")!,
    { id: "student-2", email: "other@example.com", name: "Other", role: "student", grade: 6 },
    [],
  ),
  false,
);
