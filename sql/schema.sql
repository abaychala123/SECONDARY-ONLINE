-- ============================================================================
-- School Management System — COMPLETE schema (Supabase / Postgres)
-- Run the whole file once in: Supabase Dashboard > SQL Editor > New query > Run
-- Safe to re-run: every statement is idempotent.
-- Includes: tables, signup trigger fix, role helper, row-level security,
--           student / parent data scoping.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ===== Profiles (one row per login, linked to auth.users) ====================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'student' check (role in ('admin','teacher','student','parent')),
  created_at timestamptz default now()
);

-- New signups become 'student', or 'parent' if they used the Parent tab.
-- Admin and teacher can only be granted by an admin (Users & Roles page).
-- search_path is fixed so Supabase auth can always find the profiles table.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
    new.email,
    case when new.raw_user_meta_data->>'role' = 'parent' then 'parent' else 'student' end
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Create profiles for any users that already existed before this file was run
insert into public.profiles (id, full_name, email)
select id, split_part(email,'@',1), email from auth.users
on conflict (id) do nothing;

create or replace function public.is_staff() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','teacher'));
$$;

-- ===== Core tables ===========================================================
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  section text,
  room text,
  created_at timestamptz default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  class_id uuid references public.classes(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  specialization text,
  hire_date date,
  created_at timestamptz default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,                         -- links a student's login to this record
  admission_no text unique,
  class_id uuid references public.classes(id) on delete set null,
  gender text,
  dob date,
  phone text,
  address text,
  created_at timestamptz default now()
);
alter table public.students add column if not exists email text;
create index if not exists students_email_idx on public.students (lower(email));

create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,                         -- links a parent's login to their child
  student_id uuid references public.students(id) on delete set null,
  relationship text,
  created_at timestamptz default now()
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  file_url text,
  description text,
  created_at timestamptz default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  duration_minutes int default 30,
  created_at timestamptz default now()
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references public.quizzes(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]',
  correct_index int not null default 0,
  marks int not null default 1,
  created_at timestamptz default now()
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references public.quizzes(id) on delete cascade,
  student_id uuid references auth.users(id) on delete cascade,
  score int,
  total int,
  answers jsonb,
  created_at timestamptz default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  date date not null default current_date,
  status text not null default 'present' check (status in ('present','absent','late','excused')),
  created_at timestamptz default now()
);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  exam text,
  marks numeric,
  grade text,
  created_at timestamptz default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  description text,
  due_date date,
  created_at timestamptz default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  lesson_date date,
  objectives text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.timetable (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references public.classes(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  teacher_id uuid references public.teachers(id) on delete set null,
  day text not null,
  start_time time,
  end_time time,
  room text,
  created_at timestamptz default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  audience text default 'all',
  created_at timestamptz default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references auth.users(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.library_books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  isbn text,
  copies int default 1,
  available int default 1,
  created_at timestamptz default now()
);

create table if not exists public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  description text,
  amount numeric not null default 0,
  paid numeric not null default 0,
  due_date date,
  status text default 'unpaid' check (status in ('unpaid','partial','paid')),
  created_at timestamptz default now()
);

-- ===== Which students belong to the signed-in user? ==========================
-- A student -> their own record (matched by email).
-- A parent  -> their child's record (parents.email + parents.student_id).
create or replace function public.my_student_ids() returns setof uuid
language sql security definer stable set search_path = public as $$
  select id from public.students
   where email is not null and lower(email) = lower(auth.jwt() ->> 'email')
  union
  select student_id from public.parents
   where student_id is not null and email is not null and lower(email) = lower(auth.jwt() ->> 'email');
$$;

-- ===== Row Level Security ====================================================
-- Baseline: any signed-in user can read; staff (admin/teacher) can write.
do $$
declare t text;
begin
  foreach t in array array['classes','subjects','teachers','students','parents','materials','quizzes',
    'quiz_questions','attendance','results','assignments','lessons','timetable','announcements',
    'library_books','fees']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "read_%1$s" on public.%1$I', t);
    execute format('drop policy if exists "write_%1$s" on public.%1$I', t);
    execute format('create policy "read_%1$s" on public.%1$I for select to authenticated using (true)', t);
    execute format('create policy "write_%1$s" on public.%1$I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Private tables: staff only
drop policy if exists "read_fees" on public.fees;
create policy "read_fees" on public.fees for select to authenticated using (public.is_staff());
drop policy if exists "read_parents" on public.parents;
create policy "read_parents" on public.parents for select to authenticated using (public.is_staff());

-- Student / parent scoping: staff see everything; students and parents see only their own
drop policy if exists "read_students" on public.students;
create policy "read_students" on public.students for select to authenticated
  using (public.is_staff() or id in (select public.my_student_ids()));

drop policy if exists "read_results" on public.results;
create policy "read_results" on public.results for select to authenticated
  using (public.is_staff() or student_id in (select public.my_student_ids()));

drop policy if exists "read_attendance" on public.attendance;
create policy "read_attendance" on public.attendance for select to authenticated
  using (public.is_staff() or student_id in (select public.my_student_ids()));

-- Profiles: everyone can read (for messaging); only admins can change roles
alter table public.profiles enable row level security;
drop policy if exists "profiles_read" on public.profiles;
drop policy if exists "profiles_admin" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
create policy "profiles_admin" on public.profiles for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Quiz attempts: a student saves their own; staff can read all
alter table public.quiz_attempts enable row level security;
drop policy if exists "attempts_own_insert" on public.quiz_attempts;
drop policy if exists "attempts_read" on public.quiz_attempts;
create policy "attempts_own_insert" on public.quiz_attempts for insert to authenticated with check (student_id = auth.uid());
create policy "attempts_read" on public.quiz_attempts for select to authenticated using (student_id = auth.uid() or public.is_staff());

-- Messages: only the sender and recipient can read a message
alter table public.messages enable row level security;
drop policy if exists "msg_read" on public.messages;
drop policy if exists "msg_send" on public.messages;
create policy "msg_read" on public.messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "msg_send" on public.messages for insert to authenticated with check (sender_id = auth.uid());

-- ============================================================================
-- LAST STEP: make yourself admin.
-- 1) Authentication > Users > Add user  (tick "Auto Confirm User")
-- 2) Replace the email below, remove the leading "--", and run:
--
-- update public.profiles set role = 'admin' where email = 'you@example.com';
-- ============================================================================