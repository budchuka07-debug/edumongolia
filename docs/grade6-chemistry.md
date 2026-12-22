# Grade 6 chemistry classroom

This module lives at `/grade-6/cambridge-science/chemistry`. The classroom hub is `/classroom`. It is part of the existing EduMongolia Next.js app.

## Classroom architecture

A teacher registers and manages their own courses, topics, lessons, assignment bank, and test bank. Several chemistry teachers can use the classroom. One teacher cannot see or edit another teacher's topics, lessons, questions, assignments, or student analysis. A teacher assigns a student by that student's email. A student sees the seeded classroom, plus the lessons and tests assigned to them. A lesson can be a PPT or PPTX, or a short YouTube or Vimeo link. The seeded Grade 6 chemistry course stays available. Lessons are marked free or paid. The teacher can also turn on paid access for children from other schools. A child with the school code opens those lessons for free. The teacher saves the code on the chemistry teacher desk. The code is stored as a hash. It is not invented in this repository. Other children see paid access. The existing QPay checkout only opens catalog lessons from `lessonPreview`. Chemistry lesson IDs are not in that catalog, and no chemistry price was set, so QPay is not reused here and paid access stays closed. An existing `edu_reader` entitlement for `lesson:<id>` still opens a paid lesson.

Exam banks can hold classroom tests, original practice papers, and EESH-style variants. The international-style bank holds two original Grade 6 chemistry practice papers, A and B. They are written in a similar style and level. They are not official Cambridge papers, past papers, or an endorsement. The EESH-style bank starts empty. Teachers can add their own items. Seeded classroom questions are labeled working samples.

Do not download, copy, reconstruct, or upload Cambridge past papers or other copyrighted exam papers. Do not scrape the internet for exam variants. Filtering a past paper to chemistry does not make the upload allowed. An internal school login, or limiting the site to children of schools with Cambridge exam rights, does not authorize copying those papers. If written permission from the rights holder arrives later, stop and report that before importing anything.

After a child submits, the result page shows the child's answers, the correct answers, and an error analysis. Correct answers stay hidden until submit.

## Syllabus check

Checked on 2026-12-23:

- Cambridge Primary Science 0097 page: https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-primary/curriculum/science/
- Curriculum Framework PDF copies of 0097, Stage 6 chemistry: Properties of materials `6Cp.01`–`6Cp.03` and Changes to materials `6Cc.01`–`6Cc.05`
- Stage 6 scheme of work units 6.3 and 6.5, which teach those chemistry objectives with materials, physical change, chemical change, and mixtures

The nine topic cards are a working classroom structure. They are not an official Cambridge syllabus list. EduMongolia does not claim Cambridge endorsement.

Acids and alkalis, and some mixture work, are classroom topics. They are not Stage 6 chemistry learning objectives in the 0097 framework.

The project store has A-level chemistry paper notes and a Stage 9 science mark scheme. Those are not Grade 6 teaching materials. No official Stage 6 syllabus PDF is stored in the repository.

## Flow

1. A teacher registers on the chemistry account page, enters topics, lessons, and questions, builds a test, and publishes it.
2. A child registers as a student, opens a lesson, reads it, then practises or takes the topic test.
3. The child submits answers on a published test.
4. During the test the browser receives questions without answer keys.
5. After submit the child sees their answers, the score, the correct answers, which auto-marked items were right or wrong, and an error analysis.
6. Short answers without an exact accepted-answer rule stay pending. They are not marked definitely correct or incorrect. After submit, the child and the teacher still see the model answer and the explanation.
7. Blank unanswered lines stay out of both marks earned and marks available.
8. After a topic test or final assessment is submitted, the server sends the analysis, the child's answers, and the score to a Google Form when that form is configured. Practice checks stay in the app. The child can still open My results.

## Google Form

The chemistry classroom sends test results to Bud's public Google Form from the server. The student browser never receives the form entry IDs. The live form asks for test name, student name, class, score, percentage, analysis, and answers as paragraph fields. A still-required untitled paragraph field is filled with a short classroom note. The teacher can still paste a different form on the chemistry teacher desk, or the same values can be set on the server:

- `EDU_CHEMISTRY_GOOGLE_FORM_URL` — the form view or edit link, or `EDU_CHEMISTRY_GOOGLE_FORM_ID`
- `EDU_CHEMISTRY_GFORM_SCORE` — required entry ID for the score
- `EDU_CHEMISTRY_GFORM_ANSWERS` — required entry ID for the child's answers
- `EDU_CHEMISTRY_GFORM_ANALYSIS` — required entry ID for the analysis
- Optional: `EDU_CHEMISTRY_GFORM_STUDENT_NAME`, `EDU_CHEMISTRY_GFORM_STUDENT_EMAIL`, `EDU_CHEMISTRY_GFORM_TEST_TITLE`, `EDU_CHEMISTRY_GFORM_AVAILABLE`, `EDU_CHEMISTRY_GFORM_PERCENT`, `EDU_CHEMISTRY_GFORM_PENDING`, `EDU_CHEMISTRY_GFORM_CLASS`, `EDU_CHEMISTRY_GFORM_EXTRA`

An entry ID may be `entry.123456789` or just `123456789`. Create one Google Form question for each field you want recorded. If the form is not configured, the test still saves in the app and the teacher desk says the form is missing. After a teacher marks a pending answer, the updated score is sent again when the form is configured.

Each working topic has a lesson page. The lesson is classroom text for ages 10–12. It is not an official Cambridge objective. A teacher can attach a PPT or PPTX file, up to 20 MB, and PNG, JPG, or WEBP pictures, up to 5 MB each. The teacher chooses the files on the lesson form and saves. The child lesson page shows the pictures, and the slide pictures when LibreOffice and pdftoppm can convert a deck. If that conversion is not available, a PPTX lesson still shows the slide text. The original deck is always offered as a download. After the lesson the child can open practice for that topic, then the topic test.

Lesson files stay behind the classroom access check. A paid lesson does not give a public file URL. When `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, and `supabase/chemistry-classroom-store.sql` has been applied, the classroom store and the PPT or picture bytes stay in that Supabase project. The file bucket is private. Cloudinary can still host a copy when `EDU_CHEMISTRY_CLOUDINARY_CLOUD_NAME` and `EDU_CHEMISTRY_CLOUDINARY_UPLOAD_PRESET` are set. `supabase/chemistry-lesson-links.sql` still records lesson links in the existing tables. The service role key stays on the server. The intended project URL is `https://kzbnbgwnftycgxhkjzwk.supabase.co`. The keys are not in this repository. Until they are set, the classroom keeps the files and the classroom data on the local server.

## Auth and data

Existing `/join` email auth needs Supabase. This environment has no `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The chemistry classroom therefore keeps its own server register in `data/edu-chemistry.json` when Supabase is not configured. If those variables are set, chemistry sign-up and sign-in use that same Supabase project. After Supabase accepts the password, the classroom session comes from the Supabase user. Name, role, and grade are stored in user metadata. A registered teacher stays signed in from that Supabase session, including on `/grade-6/cambridge-science/chemistry/teacher`. The classroom store is not required to keep the teacher visible. If Supabase asks the user to confirm email, the account page says so. Register and sign-in failures show the real reason, such as a short name, an existing email, an unconfirmed email, or a wrong password. The live host must use the same project URL named in `.env.example`.

On Netlify, `data/edu-chemistry.json` does not persist. Teacher registration still uses Supabase Auth. Topics, lessons, enrollments, and analysis persist only after `SUPABASE_SERVICE_ROLE_KEY` is set and Bud runs `supabase/chemistry-classroom-store.sql` in the SQL editor. That file adds `chemistry_classroom_store` and a private `chemistry-lesson-files` bucket. It does not delete or rewrite existing tables. Each teacher still sees only their own topics, lessons, and analysis. A lesson can be a PPT or PPTX, or a YouTube or Vimeo link. Payment stays off.

`supabase/grade6-chemistry.sql` reuses `profiles`, `user_roles`, and `subjects`. It is not applied from this app.

## Marking

Auto-mark: multiple choice, true/false, fill in the blank, matching, ordering, and image questions with a correct option. Short answer, scientific reasoning, and practical experiment stay for teacher review unless the teacher sets accepted answers and turns on exact auto-mark.
