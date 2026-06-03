-- ============================================================
--  IrregSkolar — Supabase Schema
--  Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- 1. Programs (e.g. BS Computer Science, BS Biology)
create table programs (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,        -- e.g. "BSCS"
  name         text not null,               -- e.g. "BS Computer Science"
  total_units  int
);

-- 2. Subjects (courses) belonging to a program
create table subjects (
  id           uuid primary key default gen_random_uuid(),
  program_id   uuid references programs(id) on delete cascade,
  code         text not null,               -- e.g. "CS 11"
  title        text not null,               -- e.g. "Introduction to Computing"
  units        int not null default 3,
  year_level   int,                         -- 1–4
  semester     int,                         -- 1 or 2
  unique(program_id, code)
);

-- 3. Prerequisite pairs (subject_id requires required_subject_id)
create table prerequisites (
  subject_id          uuid references subjects(id) on delete cascade,
  required_subject_id uuid references subjects(id) on delete cascade,
  primary key (subject_id, required_subject_id)
);

-- 4. Students (linked to Supabase Auth users)
create table students (
  id               uuid primary key references auth.users(id),
  program_id       uuid references programs(id),
  student_number   text unique,
  name             text,
  irregular_reason text  -- 'shifted', 'failed', 'loa', 'returnee', 'other'
);

-- 5. Per-student subject history
create table student_subjects (
  student_id    uuid references students(id) on delete cascade,
  subject_id    uuid references subjects(id) on delete cascade,
  status        text check (status in ('passed','failed','enrolled','waived','incomplete')),
  grade         text,
  semester_taken text,   -- e.g. "2S AY2023-2024"
  primary key (student_id, subject_id)
);

-- ============================================================
--  Row Level Security (RLS)
-- ============================================================

alter table students        enable row level security;
alter table student_subjects enable row level security;

-- Students can only read/write their own row
create policy "Students manage own profile"
  on students for all
  using (auth.uid() = id);

-- Students can only read/write their own subject records
create policy "Students manage own subjects"
  on student_subjects for all
  using (auth.uid() = student_id);

-- Curriculum data (programs / subjects / prerequisites) is shared, not private:
-- anyone may read it, and any signed-in student may contribute it (e.g. via the
-- in-app study-plan PDF import). Tighten to an admin/adviser role later if needed.
alter table programs      enable row level security;
alter table subjects      enable row level security;
alter table prerequisites enable row level security;

create policy "Public read programs"
  on programs for select using (true);
create policy "Authenticated write programs"
  on programs for all to authenticated using (true) with check (true);

create policy "Public read subjects"
  on subjects for select using (true);
create policy "Authenticated write subjects"
  on subjects for all to authenticated using (true) with check (true);

create policy "Public read prerequisites"
  on prerequisites for select using (true);
create policy "Authenticated write prerequisites"
  on prerequisites for all to authenticated using (true) with check (true);

-- ============================================================
--  Sample seed data (optional — delete if seeding via admin UI)
-- ============================================================

insert into programs (code, name, total_units) values
  ('BSCS', 'BS Computer Science', 148),
  ('BSMATH', 'BS Mathematics', 140);
