-- EduMongolia platform phase 1. Additive only.
-- Apply after supabase/schema.sql. Do not run supabase/content-platform.sql on the same database:
-- that file also creates payments, questions, and profiles and will collide.
-- This file does not drop tables, does not delete rows, and does not turn on payments.
-- A blank project can run this file alone. A database that already ran schema.sql keeps its rows.

create table if not exists profiles (
  id uuid primary key,
  display_name text,
  nationality_code text,
  created_at timestamptz not null default now()
);

create table if not exists user_roles (
  profile_id uuid not null references profiles (id) on delete cascade,
  role text not null,
  primary key (profile_id, role)
);

alter table user_roles drop constraint if exists user_roles_role_check;
alter table user_roles
  add constraint user_roles_role_check
  check (role in ('student', 'agent', 'partner', 'admin', 'super_admin', 'teacher', 'training_center', 'parent'));

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from user_roles
    where profile_id = auth.uid() and role = 'super_admin'
  );
$$;

create table if not exists platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into platform_settings (key, value)
values
  ('paid_assessments_enabled', 'false'::jsonb),
  ('teacher_monetization_enabled', 'false'::jsonb),
  ('center_monetization_enabled', 'false'::jsonb),
  ('free_assessments_enabled', 'true'::jsonb)
on conflict (key) do nothing;

create table if not exists schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists training_centers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id),
  name text not null,
  registration_number text,
  address text,
  phone text,
  website text,
  description text,
  status text not null default 'pending' check (status in ('draft', 'pending', 'approved', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists teacher_profiles (
  profile_id uuid primary key references profiles (id),
  full_name text not null,
  phone text,
  biography text,
  education text,
  experience text,
  subjects text[] not null default '{}',
  status text not null default 'pending' check (status in ('draft', 'pending', 'approved', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists student_profiles (
  profile_id uuid primary key references profiles (id),
  full_name text not null,
  grade smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists parent_profiles (
  profile_id uuid primary key references profiles (id),
  full_name text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists parent_student_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references profiles (id),
  student_id uuid not null references profiles (id),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  unique (parent_id, student_id)
);

create table if not exists teacher_applications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles (id),
  full_name text not null,
  phone text,
  biography text,
  education text,
  experience text,
  subjects text[] not null default '{}',
  document_paths text[] not null default '{}',
  status text not null default 'pending' check (status in ('draft', 'pending', 'approved', 'rejected', 'suspended')),
  rejection_reason text,
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists center_applications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles (id),
  organization_name text not null,
  registration_number text,
  address text,
  phone text,
  website text,
  description text,
  subjects text[] not null default '{}',
  document_paths text[] not null default '{}',
  status text not null default 'pending' check (status in ('draft', 'pending', 'approved', 'rejected', 'suspended')),
  rejection_reason text,
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists educational_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id),
  center_id uuid references training_centers (id),
  title text not null,
  description text not null,
  subject text not null,
  education_level text,
  grade_label text,
  objectives text,
  duration_label text,
  status text not null default 'pending' check (status in ('draft', 'pending', 'approved', 'rejected', 'archived')),
  rejection_reason text,
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_mn text not null,
  name_en text not null
);

insert into subjects (slug, name_mn, name_en)
values
  ('math', 'Математик', 'Mathematics'),
  ('physics', 'Физик', 'Physics'),
  ('chemistry', 'Хими', 'Chemistry'),
  ('biology', 'Биологи', 'Biology'),
  ('mongolian', 'Монгол хэл', 'Mongolian'),
  ('english', 'Англи хэл', 'English')
on conflict (slug) do nothing;

-- Future monetization tables. No application writes to these while the flags stay false.
create table if not exists assessment_products (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid,
  amount_mnt integer not null check (amount_mnt >= 0),
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists assessment_orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles (id),
  product_id uuid not null references assessment_products (id),
  amount_mnt integer not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now()
);

create table if not exists payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references assessment_orders (id),
  provider text,
  provider_ref text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists teacher_earnings (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles (id),
  order_id uuid not null references assessment_orders (id),
  amount_mnt integer not null,
  created_at timestamptz not null default now()
);

create table if not exists platform_commissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references assessment_orders (id),
  amount_mnt integer not null,
  created_at timestamptz not null default now()
);

create table if not exists payout_records (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles (id),
  amount_mnt integer not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table platform_settings enable row level security;
alter table teacher_applications enable row level security;
alter table center_applications enable row level security;
alter table educational_projects enable row level security;
alter table teacher_profiles enable row level security;
alter table training_centers enable row level security;
alter table assessment_products enable row level security;
alter table assessment_orders enable row level security;
alter table payment_transactions enable row level security;
alter table teacher_earnings enable row level security;
alter table platform_commissions enable row level security;
alter table payout_records enable row level security;

drop policy if exists settings_public_read on platform_settings;
drop policy if exists teacher_apply_own_read on teacher_applications;
drop policy if exists teacher_apply_own_insert on teacher_applications;
drop policy if exists teacher_apply_admin_update on teacher_applications;
drop policy if exists center_apply_own_read on center_applications;
drop policy if exists center_apply_own_insert on center_applications;
drop policy if exists center_apply_admin_update on center_applications;
drop policy if exists projects_public_approved on educational_projects;
drop policy if exists projects_owner_insert on educational_projects;
drop policy if exists projects_admin_update on educational_projects;
drop policy if exists products_none on assessment_products;
drop policy if exists orders_own on assessment_orders;
drop policy if exists roles_read_own on user_roles;

create policy settings_public_read on platform_settings for select using (true);
create policy teacher_apply_own_read on teacher_applications for select using (profile_id = auth.uid() or public.is_super_admin());
create policy teacher_apply_own_insert on teacher_applications for insert with check (profile_id = auth.uid() and status = 'pending');
create policy teacher_apply_admin_update on teacher_applications for update using (public.is_super_admin());
create policy center_apply_own_read on center_applications for select using (profile_id = auth.uid() or public.is_super_admin());
create policy center_apply_own_insert on center_applications for insert with check (profile_id = auth.uid() and status = 'pending');
create policy center_apply_admin_update on center_applications for update using (public.is_super_admin());
create policy projects_public_approved on educational_projects for select using (status = 'approved' or owner_id = auth.uid() or public.is_super_admin());
create policy projects_owner_insert on educational_projects for insert with check (owner_id = auth.uid() and status = 'pending');
create policy projects_admin_update on educational_projects for update using (public.is_super_admin());

-- Money tables stay closed to the browser. The service role is the only writer, and only after a flag is turned on later.
create policy products_none on assessment_products for select using (false);
create policy orders_own on assessment_orders for select using (profile_id = auth.uid());

alter table user_roles enable row level security;
create policy roles_read_own on user_roles
  for select using (profile_id = auth.uid() or public.is_super_admin());

create or replace function public.ensure_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  insert into public.user_roles (profile_id, role)
  values (new.id, 'student')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.ensure_profile();

create or replace function public.review_teacher_application(application_id uuid, decision text, reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'decision';
  end if;
  update teacher_applications
    set status = decision,
        rejection_reason = case when decision = 'rejected' then nullif(reason, '') else null end,
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        updated_at = now()
    where id = application_id;
  if decision = 'approved' then
    insert into user_roles (profile_id, role)
    select profile_id, 'teacher' from teacher_applications where id = application_id
    on conflict do nothing;
  end if;
end;
$$;

create or replace function public.review_center_application(application_id uuid, decision text, reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'decision';
  end if;
  update center_applications
    set status = decision,
        rejection_reason = case when decision = 'rejected' then nullif(reason, '') else null end,
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        updated_at = now()
    where id = application_id;
  if decision = 'approved' then
    insert into user_roles (profile_id, role)
    select profile_id, 'training_center' from center_applications where id = application_id
    on conflict do nothing;
  end if;
end;
$$;

revoke all on function public.review_teacher_application(uuid, text, text) from public;
revoke all on function public.review_center_application(uuid, text, text) from public;
grant execute on function public.review_teacher_application(uuid, text, text) to authenticated;
grant execute on function public.review_center_application(uuid, text, text) to authenticated;

-- The first super admin is inserted by hand in the SQL editor, never from the website:
-- insert into user_roles (profile_id, role) values ('<auth user uuid>', 'super_admin');
