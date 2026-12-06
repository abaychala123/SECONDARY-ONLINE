
-- Student / parent data scoping
-- Run once in Supabase > SQL Editor.
--
-- How it works:
--   * A student's login is linked to their record in the Students table by EMAIL.
--   * A parent's login is linked to their child through the Parents table
--     (parent email + child). 
--   * Results, attendance and the student record itself are then visible only to
--     staff (admin/teacher) and to the student / parent they belong to.

alter table public.students add column if not exists email text;
create index if not exists students_email_idx on public.students (lower(email));

-- Student ids that belong to the signed-in user (their own record, or their children)
create or replace function public.my_student_ids() returns setof uuid
language sql security definer stable set search_path = public as $$
  select id from public.students
   where email is not null and lower(email) = lower(auth.jwt() ->> 'email')
  union
  select student_id from public.parents
   where student_id is not null and email is not null and lower(email) = lower(auth.jwt() ->> 'email');
$$;

-- RESULTS
drop policy if exists "read_results" on public.results;
create policy "read_results" on public.results for select to authenticated
  using (public.is_staff() or student_id in (select public.my_student_ids()));

-- ATTENDANCE
drop policy if exists "read_attendance" on public.attendance;
create policy "read_attendance" on public.attendance for select to authenticated
  using (public.is_staff() or student_id in (select public.my_student_ids()));

-- STUDENTS (names, phones, addresses are no longer visible to every signed-in user)
drop policy if exists "read_students" on public.students;
create policy "read_students" on public.students for select to authenticated
  using (public.is_staff() or id in (select public.my_student_ids()));