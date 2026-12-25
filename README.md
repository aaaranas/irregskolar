# IrregSkolar

A curriculum tracker for irregular college students. Upload your program's study-plan PDF, mark what you've passed, and instantly see which subjects you can enroll in next — ranked by how many more subjects they unlock.

## Features

- **Checklist**: the whole curriculum on one sheet, marked like you'd do it by hand: passed is ticked, enrolled is circled, available is highlighted
- **Available**: every subject you have the prerequisites for, ranked by how many others wait on it. Pick a load, or let it fill to 18 units
- **Subjects**: mark statuses and final grades, one at a time or a whole term at once
- **Plan**: a term-by-term plan to graduation, with a "What if I fail…" simulation. Copy or print it
- **Map**: the prerequisite graph. Pick a subject to trace what it needs and what it holds up
- **Grades**: GWA and single-subject calculators. Upload grades as CSV, text or PDF, then see what average you need for a target GWA
- **Study-plan import**: read a curriculum from its PDF and check it before saving
- **Search**: Ctrl/Cmd + K finds any subject
- Light and dark themes, reduced-motion support, and per-student data through Supabase RLS

## Tech Stack

| Layer | Library |
|---|---|
| UI | React 18 + Vite |
| Styling | Tailwind CSS, with colour tokens in `src/index.css` |
| Motion | Motion (formerly Framer Motion) |
| Type | Archivo and Reenie Beanie, self-hosted |
| Backend / Auth | Supabase (Postgres + Auth + RLS) |
| Graph | React Flow |
| PDF parsing | pdf.js |

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/aaaranas/irregskolar.git
cd irregskolar
npm install
```

### 2. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql` to create all tables and RLS policies.
3. (Optional) Run `supabase/seed_bscs.sql` to seed a sample BS Computer Science curriculum.

### 3. Configure environment variables

```bash
cp .env.example .env
```

Fill in your Supabase project URL and anon key:

```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Database Schema

```
programs          — degree programs (e.g. BSCS, BSMATH)
subjects          — courses belonging to a program
prerequisites     — prerequisite pairs (subject → required subject)
students          — student profiles linked to Supabase Auth users
student_subjects  — per-student subject history (passed / failed / enrolled / waived / incomplete)
```

Row Level Security ensures each student can only read and write their own `students` and `student_subjects` rows. Curriculum data (`programs`, `subjects`, `prerequisites`) is readable by everyone and writable by authenticated users (tighten to an admin role if needed).

## How Enrollment Eligibility Works

A subject is **available** to enroll in when:
- all of its prerequisites have status `passed` or `waived`, **and**
- it has not already been taken (`passed`, `enrolled`, or `waived`).

Available subjects are ranked by how many unfinished subjects depend on them, directly or further down the line, so you can see which courses have the highest downstream impact.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
