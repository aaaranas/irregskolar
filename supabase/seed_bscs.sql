-- ============================================================
--  IrregSkolar — Seed: BS Computer Science (2018 Curriculum)
--  Source: UP Cebu College of Science official Study Plan
--          (Approved 5th UPC UC, 2018 June 13; effective 1S AY2018-2019)
--
--  HOW TO RUN: Supabase Dashboard > SQL Editor > New Query > paste > Run.
--  This runs with database privileges, so it is NOT blocked by RLS.
--
--  ⚠️  Re-running REPLACES the BSCS curriculum and (via cascade) clears any
--      student's marked subjects for BSCS. Safe on first load.
--
--  Notes on the curriculum:
--   • Semester 3 = Midyear term.
--   • PE (2u) and NSTP (3u) are non-academic; the 155 required units exclude
--     them. They are included here as real subjects so students can still
--     tick them off.
--   • Prerequisites are modelled as simple AND requirements. The study plan's
--     "or COI" / "or MATH 102 / MATH 40" / "Junior Standing" / co-requisite
--     notes are simplified to the in-curriculum subject (co-reqs are omitted
--     so they don't block scheduling).
-- ============================================================

-- 1. Ensure the program exists and is up to date.
insert into programs (code, name, total_units)
values ('BSCS', 'Bachelor of Science in Computer Science', 155)
on conflict (code) do update
  set name = excluded.name, total_units = excluded.total_units;

-- 2. Clear any existing BSCS subjects (cascades to prerequisites + student rows).
delete from subjects
where program_id = (select id from programs where code = 'BSCS');

-- 3. Insert all subjects.
insert into subjects (program_id, code, title, units, year_level, semester)
select p.id, v.code, v.title, v.units, v.year_level, v.semester
from programs p
cross join (values
  -- Year 1, First Semester
  ('SAS 1',         'Self and Society',                                                3, 1, 1),
  ('KAS 1',         'Kasaysayan ng Pilipinas',                                         3, 1, 1),
  ('CMSC 11',       'Introduction to Computer Science',                                3, 1, 1),
  ('CMSC 56',       'Discrete Mathematical Structures in Computer Science 1',          3, 1, 1),
  ('MATH 53',       'Elementary Analysis I',                                           5, 1, 1),
  ('STAT 123',      'Probability and Statistics',                                      3, 1, 1),
  ('PE 1',          'Physical Education 1',                                            2, 1, 1),
  ('NSTP 1',        'National Service Training Program 1',                             3, 1, 1),

  -- Year 1, Second Semester
  ('COMM 10',       'Critical Perspectives in Communication',                          3, 1, 2),
  ('SCIENCE 11',    'Living Systems: Concepts and Dynamics',                           3, 1, 2),
  ('CMSC 21',       'Fundamentals of Programming',                                     3, 1, 2),
  ('CMSC 57',       'Discrete Mathematical Structures in Computer Science 2',          3, 1, 2),
  ('MATH 54',       'Elementary Analysis II',                                          5, 1, 2),
  ('PHYSICS 81',    'Intermediate Physics 1',                                          3, 1, 2),
  ('PHYSICS 81.1',  'Intermediate Physics 1 Laboratory',                               1, 1, 2),
  ('PE 2',          'Physical Education 2',                                            2, 1, 2),
  ('NSTP 2',        'National Service Training Program 2',                             3, 1, 2),

  -- Year 2, First Semester
  ('ETHICS 1',      'Ethics and Moral Reasoning in Everyday Life',                     3, 2, 1),
  ('CMSC 23',       'Programming Paradigms',                                           3, 2, 1),
  ('CMSC 123',      'Data Structures',                                                 4, 2, 1),
  ('CMSC 130',      'Logic Design and Digital Computer Circuits',                      3, 2, 1),
  ('MATH 55',       'Elementary Analysis III',                                         3, 2, 1),
  ('PHYSICS 82',    'Intermediate Physics 2',                                          3, 2, 1),
  ('PHYSICS 82.1',  'Intermediate Physics 2 Laboratory',                               1, 2, 1),
  ('PE 3',          'Physical Education 3',                                            2, 2, 1),

  -- Year 2, Second Semester
  ('ARTS 1',        'Critical Perspectives in the Arts',                               3, 2, 2),
  ('MATH 10',       'Mathematics, Culture and Society',                                3, 2, 2),
  ('CMSC 106',      'Research Methods for Computer Science',                           3, 2, 2),
  ('CMSC 127',      'File Processing and Database Systems',                            3, 2, 2),
  ('CMSC 133',      'Introduction to Computer Organization, Architecture, and Machine-level Programming', 3, 2, 2),
  ('CMSC 141',      'Introduction to the Theory of Computation',                       3, 2, 2),
  ('PE 4',          'Physical Education 4',                                            2, 2, 2),

  -- Year 3, First Semester
  ('STS 1',         'Science, Technology and Society',                                 3, 3, 1),
  ('GE ELEC 1',     'GE Elective',                                                     3, 3, 1),
  ('CMSC 110',      'Technical Writing for Computer Science',                          3, 3, 1),
  ('CMSC 124',      'Design and Implementation of Programming Languages',              3, 3, 1),
  ('CMSC 128',      'Software Engineering 1',                                          3, 3, 1),
  ('CMSC 142',      'Design and Analysis of Algorithms',                              3, 3, 1),
  ('CMSC 192',      'Ethical and Professional Issues in Computing',                    1, 3, 1),
  ('CMSC 194.1',    'Research Internship 1',                                           1, 3, 1),

  -- Year 3, Second Semester
  ('GE ELEC 2',     'GE Elective',                                                     3, 3, 2),
  ('CMSC 125',      'Operating Systems',                                               3, 3, 2),
  ('CMSC 129',      'Software Engineering 2',                                          3, 3, 2),
  ('CMSC 170',      'Introduction to Artificial Intelligence',                         3, 3, 2),
  ('CMSC 194.2',    'Research Internship 2',                                           1, 3, 2),
  ('PI 100',        'The Life and Works of Jose Rizal',                                3, 3, 2),
  ('ELECTIVE 1',    'Elective',                                                        3, 3, 2),

  -- Year 3, Midyear Term (semester 3)
  ('CMSC 195',      'Practicum',                                                       3, 3, 3),

  -- Year 4, First Semester
  ('GE ELEC 3',     'GE Elective',                                                     3, 4, 1),
  ('CMSC 137',      'Data Communication and Networking',                               3, 4, 1),
  ('CMSC 173',      'Machine Learning',                                                3, 4, 1),
  ('CMSC 198.1',    'Special Problem 1',                                               2, 4, 1),
  ('ELECTIVE 2',    'Elective',                                                        3, 4, 1),
  ('ELECTIVE 3',    'Elective',                                                        3, 4, 1),

  -- Year 4, Second Semester
  ('GE ELEC 4',     'GE Elective',                                                     3, 4, 2),
  ('CMSC 134',      'Introduction to Computer Security',                               3, 4, 2),
  ('CMSC 196',      'Technopreneurship',                                               3, 4, 2),
  ('CMSC 198.2',    'Special Problem 2',                                               2, 4, 2),
  ('ELECTIVE 4',    'Elective',                                                        3, 4, 2),
  ('FREE ELECTIVE', 'Free Elective',                                                   3, 4, 2)
) as v(code, title, units, year_level, semester)
where p.code = 'BSCS';

-- 4. Insert prerequisites (resolved by subject code within BSCS).
insert into prerequisites (subject_id, required_subject_id)
select s.id, r.id
from (values
  ('CMSC 21',      'CMSC 11'),
  ('CMSC 57',      'CMSC 56'),
  ('MATH 54',      'MATH 53'),
  ('PHYSICS 81',   'MATH 53'),       -- "MATH 40 or MATH 53"
  ('CMSC 23',      'CMSC 21'),       -- "CMSC 21 or COI"
  ('CMSC 123',     'CMSC 21'),       -- "CMSC 21, (CMSC 57 or MATH 102)"
  ('CMSC 123',     'CMSC 57'),
  ('CMSC 130',     'CMSC 11'),
  ('MATH 55',      'MATH 54'),
  ('PHYSICS 82',   'PHYSICS 81'),
  ('PHYSICS 82',   'PHYSICS 81.1'),
  ('CMSC 106',     'STAT 123'),
  ('CMSC 127',     'CMSC 123'),
  ('CMSC 133',     'CMSC 130'),
  ('CMSC 141',     'CMSC 57'),
  ('CMSC 124',     'CMSC 123'),
  ('CMSC 124',     'CMSC 141'),
  ('CMSC 128',     'CMSC 123'),
  ('CMSC 142',     'CMSC 123'),
  ('CMSC 194.1',   'CMSC 106'),
  ('CMSC 125',     'CMSC 124'),
  ('CMSC 125',     'CMSC 133'),
  ('CMSC 129',     'CMSC 128'),
  ('CMSC 170',     'CMSC 123'),
  ('CMSC 194.2',   'CMSC 194.1'),
  ('CMSC 195',     'CMSC 129'),
  ('CMSC 137',     'CMSC 125'),
  ('CMSC 137',     'CMSC 133'),
  ('CMSC 173',     'CMSC 170'),
  ('CMSC 198.1',   'CMSC 194.2'),
  ('CMSC 134',     'CMSC 123'),
  ('CMSC 134',     'CMSC 137'),
  ('CMSC 196',     'CMSC 128'),
  ('CMSC 198.2',   'CMSC 198.1')
) as pr(subj, req)
join subjects s on s.code = pr.subj
  and s.program_id = (select id from programs where code = 'BSCS')
join subjects r on r.code = pr.req
  and r.program_id = (select id from programs where code = 'BSCS');
