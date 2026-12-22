import assert from "node:assert/strict";
import { accountFromUser, classroomMetadata, metadataHasClassroomRole } from "./auth-account.ts";

const teacherUser = {
  id: "user-teacher",
  email: "Teacher.A@example.com",
  user_metadata: { name: "Teacher A", role: "teacher", grade: null },
};

const missingRoleUser = {
  id: "user-missing",
  email: "legacy@example.com",
  user_metadata: { name: "Legacy Teacher" },
};

assert.deepEqual(accountFromUser(teacherUser), {
  id: "user-teacher",
  email: "teacher.a@example.com",
  name: "Teacher A",
  role: "teacher",
  grade: null,
});

assert.equal(accountFromUser(missingRoleUser)?.role, "student");
assert.equal(
  accountFromUser(missingRoleUser, {
    id: "local-1",
    email: "legacy@example.com",
    name: "Legacy Teacher",
    role: "teacher",
    grade: null,
  })?.role,
  "teacher",
);
assert.equal(metadataHasClassroomRole(teacherUser), true);
assert.equal(metadataHasClassroomRole(missingRoleUser), false);
assert.deepEqual(classroomMetadata({ name: "Teacher A", role: "teacher", grade: 6 }), {
  name: "Teacher A",
  role: "teacher",
  grade: null,
});
