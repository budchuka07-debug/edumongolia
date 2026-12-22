-- Durable Grade 6 chemistry classroom store for Netlify.
-- Apply this file in the Supabase SQL editor. The app does not run it.
-- Do not delete or rewrite existing tables. This file only adds new objects.
-- Existing chemistry_lesson_records and chemistry_lesson_files stay as they are.
-- After this file is applied, set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
-- and SUPABASE_SERVICE_ROLE_KEY on the host. The service role key stays on the server.

create table if not exists public.chemistry_classroom_store (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.chemistry_classroom_store enable row level security;

-- No public read or write policy. The classroom server uses the service role key
-- and still checks that each teacher only sees their own topics, lessons, and analysis.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chemistry-lesson-files',
  'chemistry-lesson-files',
  false,
  20971520,
  array[
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
)
on conflict (id) do nothing;

-- No public storage policy. Children receive files through the classroom route,
-- which checks the teacher, the assigned student, the school code, or a free lesson.
