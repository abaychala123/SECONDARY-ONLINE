-- School Management System schema (Supabase / Postgres)
-- Run in Supabase Dashboard > SQL Editor

create extension if not exists "pgcrypto";

-- ===== Profiles (linked to auth.users) =====
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'student' check (role in ('admin','teacher','student','parent')),
  created_at timestamptz default now()
);

create or replace function handle_new_user() returns trigger as $$
begin
  insert into profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), new.email, 'student')
  on conflict (id) do nothing;
  return new;
end; $$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create or replace function is_staff() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin','teacher'));
$$ language sql security definer stable;

-- ===== Core tables =====
create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  section text,
  room text,
  created_at timestamptz default now()
);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  class_id uuid references classes(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists teachers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  specialization text,
  hire_date date,
  created_at timestamptz default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  admission_no text unique,
  class_id uuid references classes(id) on delete set null,
  gender text,
  dob date,
  phone text,
  address text,
  created_at timestamptz default now()
);

create table if not exists parents (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,
  student_id uuid references students(id) on delete set null,
  relationship text,
  created_at timestamptz default now()
);

create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references subjects(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  file_url text,
  description text,
  created_at timestamptz default now()
);

create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references subjects(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  duration_minutes int default 30,
  created_at timestamptz default now()
);

create table if not exists quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references quizzes(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]',
  correct_index int not null default 0,
  marks int not null default 1,
  created_at timestamptz default now()
);

create table if not exists quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references quizzes(id) on delete cascade,
  student_id uuid references auth.users(id) on delete cascade,
  score int,
  total int,
  answers jsonb,
  created_at timestamptz default now()
);

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references students(id) on delete cascade,
  class_id uuid references classes(id) on delete set null,
  date date not null default current_date,
  status text not null default 'present' check (status in ('present','absent','late','excused')),
  created_at timestamptz default now()
);

create table if not exists results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references students(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  exam text,
  marks numeric,
  grade text,
  created_at timestamptz default now()
);

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references subjects(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  description text,
  due_date date,
  created_at timestamptz default now()
);

create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid references subjects(id) on delete set null,
  class_id uuid references classes(id) on delete set null,
  lesson_date date,
  objectives text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists timetable (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references classes(id) on delete cascade,
  subject_id uuid references subjects(id) on delete set null,
  teacher_id uuid references teachers(id) on delete set null,
  day text not null,
  start_time time,
  end_time time,
  room text,
  created_at timestamptz default now()
);

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  audience text default 'all',
  created_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references auth.users(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists library_books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  isbn text,
  copies int default 1,
  available int default 1,
  created_at timestamptz default now()
);

create table if not exists fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references students(id) on delete cascade,
  description text,
  amount numeric not null default 0,
  paid numeric not null default 0,
  due_date date,
  status text default 'unpaid' check (status in ('unpaid','partial','paid')),
  created_at timestamptz default now()
);

-- ===== Row Level Security =====
-- Baseline: any signed-in user can read; staff (admin/teacher) can write.
-- Tighten per role (e.g. students only see their own rows) as needed.
do $$
declare t text;
begin
  foreach t in array array['classes','subjects','teachers','students','parents','materials','quizzes',
    'quiz_questions','attendance','results','assignments','lessons','timetable','announcements',
    'library_books','fees']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "read_%1$s" on %1$I', t);
    execute format('drop policy if exists "write_%1$s" on %1$I', t);
    execute format('create policy "read_%1$s" on %1$I for select to authenticated using (true)', t);
    execute format('create policy "write_%1$s" on %1$I for all to authenticated using (is_staff()) with check (is_staff())', t);
  end loop;
end $$;

-- Sensitive tables: staff only (override the open read policy above)
drop policy if exists "read_fees" on fees;
create policy "read_fees" on fees for select to authenticated using (is_staff());
drop policy if exists "read_parents" on parents;
create policy "read_parents" on parents for select to authenticated using (is_staff());

alter table profiles enable row level security;
drop policy if exists "profiles_read" on profiles;
drop policy if exists "profiles_admin" on profiles;
create policy "profiles_read" on profiles for select to authenticated using (true);
create policy "profiles_admin" on profiles for all to authenticated
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

alter table quiz_attempts enable row level security;
drop policy if exists "attempts_own_insert" on quiz_attempts;
drop policy if exists "attempts_read" on quiz_attempts;
create policy "attempts_own_insert" on quiz_attempts for insert to authenticated with check (student_id = auth.uid());
create policy "attempts_read" on quiz_attempts for select to authenticated using (student_id = auth.uid() or is_staff());

alter table messages enable row level security;
drop policy if exists "msg_read" on messages;
drop policy if exists "msg_send" on messages;
create policy "msg_read" on messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "msg_send" on messages for insert to authenticated with check (sender_id = auth.uid());

-- After creating your first user (Authentication > Users), make them admin:
-- update profiles set role = 'admin' where email = 'you@school.com';
