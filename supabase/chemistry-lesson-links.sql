-- Chemistry lesson records and file links.
-- Lesson bytes stay outside Supabase, on the classroom server or on a separate file host.
-- Supabase keeps the lesson row and the file links.
-- Apply in the SQL editor after the project keys are set on the server.
-- Do not put the service role key in the browser.

create table if not exists public.chemistry_lesson_records (
  id text primary key,
  slug text not null,
  title_en text not null,
  title_mn text not null,
  access text not null check (access in ('free', 'paid')),
  published boolean not null default false,
  video_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.chemistry_lesson_files (
  lesson_id text not null references public.chemistry_lesson_records (id) on delete cascade,
  stored_name text not null,
  kind text not null check (kind in ('original', 'slide', 'image')),
  original_name text not null,
  href text not null,
  host text not null check (host in ('local', 'cloudinary')),
  external_url text,
  primary key (lesson_id, stored_name)
);

alter table public.chemistry_lesson_records enable row level security;
alter table public.chemistry_lesson_files enable row level security;

-- No public read policy. Children receive files through the classroom route,
-- which checks the school code, an existing entitlement, or a free lesson.
