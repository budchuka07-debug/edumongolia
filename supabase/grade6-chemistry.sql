-- Grade 6 chemistry classroom tables for EduMongolia.
-- Apply after supabase/schema.sql and supabase/platform-phase1.sql.
-- Reuses profiles, user_roles, and subjects. Does not apply content-platform.sql.
-- This file is not run automatically. Supabase is not required for the local classroom store.

create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects (id),
  grade smallint not null check (grade between 1 and 12),
  slug text not null,
  title_mn text not null,
  title_en text not null,
  summary_mn text not null default '',
  summary_en text not null default '',
  working_note text not null default 'Working classroom topic, not an official Cambridge syllabus heading.',
  created_by uuid references profiles (id),
  unique (subject_id, grade, slug)
);

create table if not exists classroom_courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_mn text not null,
  title_en text not null,
  summary_mn text not null default '',
  summary_en text not null default '',
  subject text not null default 'chemistry',
  grade smallint,
  published boolean not null default false,
  created_by uuid references profiles (id)
);

create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics (id) on delete cascade,
  slug text not null unique,
  title_mn text not null,
  title_en text not null,
  published boolean not null default false,
  access text not null default 'free' check (access in ('free', 'paid')),
  created_by uuid references profiles (id)
);

create table if not exists lesson_parts (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lessons (id) on delete cascade,
  position integer not null default 0,
  body_mn text not null,
  body_en text not null
);

-- Classroom questions. content-platform.sql also defines questions for paid products.
-- Do not apply both files on one database without a reviewed merge.
create table if not exists classroom_questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics (id),
  created_by uuid not null references profiles (id),
  grade smallint not null default 6,
  subject text not null default 'chemistry',
  bank text not null default 'classroom' check (bank in ('classroom', 'international', 'eesh_variant')),
  question_type text not null check (question_type in (
    'multiple_choice', 'true_false', 'fill_blank', 'matching', 'short_answer',
    'image_based', 'ordering', 'scientific_reasoning', 'practical_experiment'
  )),
  prompt text not null,
  image_path text,
  explanation_en text not null default '',
  explanation_mn text not null default '',
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  marks integer not null default 1 check (marks > 0),
  time_limit_sec integer,
  auto_grade boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists classroom_answer_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references classroom_questions (id) on delete cascade,
  label text not null,
  is_correct boolean not null default false,
  position integer not null default 0
);

create table if not exists classroom_accepted_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references classroom_questions (id) on delete cascade,
  answer text not null
);

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references profiles (id),
  title text not null,
  kind text not null check (kind in ('practice', 'topic_test', 'final')),
  bank text not null default 'classroom' check (bank in ('classroom', 'international', 'eesh_variant')),
  topic_id uuid references topics (id),
  time_limit_sec integer,
  randomize boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  updated_at timestamptz not null default now()
);

create table if not exists assignment_questions (
  assignment_id uuid not null references assignments (id) on delete cascade,
  question_id uuid not null references classroom_questions (id),
  position integer not null default 0,
  primary key (assignment_id, question_id)
);

create table if not exists student_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments (id),
  student_id uuid not null references profiles (id),
  mode text not null check (mode in ('practice', 'test')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score integer,
  available integer,
  pending_review boolean not null default false
);

create table if not exists student_answers (
  submission_id uuid not null references student_submissions (id) on delete cascade,
  question_id uuid not null references classroom_questions (id),
  response jsonb not null default '{}'::jsonb,
  status text check (status in ('correct', 'incorrect', 'pending', 'blank')),
  marks_earned integer,
  marks_available integer,
  primary key (submission_id, question_id)
);

create table if not exists learning_progress (
  student_id uuid not null references profiles (id),
  lesson_id uuid not null references lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
);

alter table topics enable row level security;
alter table lessons enable row level security;
alter table lesson_parts enable row level security;
alter table classroom_questions enable row level security;
alter table classroom_answer_options enable row level security;
alter table classroom_accepted_answers enable row level security;
alter table assignments enable row level security;
alter table assignment_questions enable row level security;
alter table student_submissions enable row level security;
alter table student_answers enable row level security;
alter table learning_progress enable row level security;

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from user_roles
    where profile_id = auth.uid() and role = 'teacher'
  );
$$;

create policy topics_read on topics for select using (true);
create policy topics_teacher_write on topics for insert with check (public.is_teacher() and created_by = auth.uid());
create policy topics_teacher_update on topics for update using (public.is_teacher() and created_by = auth.uid());

create policy lessons_read on lessons for select using (published = true or created_by = auth.uid());
create policy lesson_parts_read on lesson_parts for select using (
  exists (select 1 from lessons where lessons.id = lesson_parts.lesson_id and (lessons.published = true or lessons.created_by = auth.uid()))
);

-- Students never read classroom_questions or answer keys directly.
create policy classroom_questions_teacher on classroom_questions
  for all using (public.is_teacher() and created_by = auth.uid())
  with check (public.is_teacher() and created_by = auth.uid());

create policy classroom_options_teacher on classroom_answer_options
  for all using (
    public.is_teacher() and exists (
      select 1 from classroom_questions
      where classroom_questions.id = classroom_answer_options.question_id
        and classroom_questions.created_by = auth.uid()
    )
  );

create policy classroom_accepted_teacher on classroom_accepted_answers
  for all using (
    public.is_teacher() and exists (
      select 1 from classroom_questions
      where classroom_questions.id = classroom_accepted_answers.question_id
        and classroom_questions.created_by = auth.uid()
    )
  );

create policy assignments_student_read on assignments
  for select using (status = 'published' or created_by = auth.uid());
create policy assignments_teacher_write on assignments
  for all using (public.is_teacher() and created_by = auth.uid())
  with check (public.is_teacher() and created_by = auth.uid());

create policy assignment_questions_published on assignment_questions
  for select using (
    exists (
      select 1 from assignments
      where assignments.id = assignment_questions.assignment_id
        and (assignments.status = 'published' or assignments.created_by = auth.uid())
    )
  );

create policy submissions_own on student_submissions
  for select using (student_id = auth.uid() or public.is_teacher());
create policy submissions_insert_own on student_submissions
  for insert with check (student_id = auth.uid());

-- Students read their answers only after submit. Keys stay off this table until then.
create policy student_answers_after_submit on student_answers
  for select using (
    exists (
      select 1 from student_submissions
      where student_submissions.id = student_answers.submission_id
        and student_submissions.submitted_at is not null
        and (student_submissions.student_id = auth.uid() or public.is_teacher())
    )
  );

create policy progress_own on learning_progress
  for all using (student_id = auth.uid())
  with check (student_id = auth.uid());
