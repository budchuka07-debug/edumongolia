import assert from "node:assert/strict";
import { studentCanSeeOwned, teacherCanUseCourse, teacherCanUseTopic, teacherOwns } from "./ownership.ts";
import { parseLessonVideo } from "./video.ts";

assert.equal(teacherOwns("teacher-a", "teacher-a"), true);
assert.equal(teacherOwns("teacher-a", "teacher-b"), false);
assert.equal(teacherOwns(null, "teacher-a"), false);
assert.equal(teacherCanUseCourse(null, "teacher-a"), true);
assert.equal(teacherCanUseCourse("teacher-b", "teacher-a"), false);
assert.equal(teacherCanUseTopic({ createdBy: "teacher-a" }, "teacher-a"), true);
assert.equal(teacherCanUseTopic({ createdBy: "teacher-b" }, "teacher-a"), false);
assert.equal(teacherCanUseTopic({ createdBy: null }, "teacher-a"), false);
assert.equal(teacherCanUseTopic({ createdBy: null }, "teacher-a", true), true);

const student = { id: "student-1", email: "student.chem@example.com", name: "Student", role: "student" as const, grade: 6 };
const other = { id: "student-2", email: "other@example.com", name: "Other", role: "student" as const, grade: 6 };
const enrollments = [{ teacherId: "teacher-a", studentId: "student-1", createdAt: "2026-12-23T00:00:00.000Z" }];

assert.equal(studentCanSeeOwned({ createdBy: null }, student, enrollments), true);
assert.equal(studentCanSeeOwned({ createdBy: "teacher-a" }, student, enrollments), true);
assert.equal(studentCanSeeOwned({ createdBy: "teacher-a" }, other, enrollments), false);
assert.equal(studentCanSeeOwned({ createdBy: "teacher-a", assignedStudentIds: ["student-2"] }, student, enrollments), false);
assert.equal(studentCanSeeOwned({ createdBy: "teacher-b" }, student, enrollments), false);

assert.equal(parseLessonVideo("https://www.youtube.com/watch?v=abcdefghijk")?.videoEmbedUrl, "https://www.youtube.com/embed/abcdefghijk");
assert.equal(parseLessonVideo("https://vimeo.com/123456789")?.videoEmbedUrl, "https://player.vimeo.com/video/123456789");
assert.equal(parseLessonVideo("https://example.com/video.mp4"), null);
assert.equal(parseLessonVideo("http://www.youtube.com/watch?v=abcdefghijk"), null);
