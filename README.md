# IrregSkolar

A curriculum tracker for irregular college students. Upload your program's study-plan PDF, mark what you've passed, and instantly see which subjects you can enroll in next — ranked by how many more subjects they unlock.

## Features

- **Eligibility engine** — computes which subjects you can enroll in based on your completed prerequisites
- **Curriculum map** — interactive prerequisite graph (powered by React Flow) showing your progress at a glance
- **Semester planner** — drag subjects into a custom enrollment plan
- **GPA & grade calculators** — estimate your GPA and compute final grades
- **PDF import** — parse a study-plan PDF and populate your curriculum automatically
- **Dark mode** — full light/dark theme support
- **Per-student data** — each student only sees their own records (Supabase RLS)

## Tech Stack

| Layer | Library |
|---|---|
| UI | React 18 + Vite |
| Styling | Tailwind CSS |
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

Available subjects are ranked by how many additional subjects they will unlock, so you can see which courses have the highest downstream impact.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
