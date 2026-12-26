# IrregSkolar

A curriculum tracker for irregular UP students. Mark the subjects you've passed, see which ones you can take next, and plan the terms you have left.

It comes with the UP Cebu BS Computer Science curriculum (2018). Other programs can be added by importing their study-plan PDF.

> IrregSkolar is a personal planning tool, not an official UP system. Confirm your subjects with your adviser before enrolling.

## Features

The app has four pages, in the order you'd use them.

### Checklist

- See your whole curriculum on one sheet, with the subjects you can take next highlighted.
- Choose a mark (passed, enrolled, credited, incomplete or failed), then tap subjects to apply it. **Pass all** marks the rest of a term at once and leaves failed and incomplete subjects alone.
- Each change shows which subjects it opened and offers **Undo** for a few seconds.
- Open a subject to set its final grade and see what it needs and what it opens.

### Next term

- Subjects you have the prerequisites for, with the ones that hold up the most other subjects first.
- Tick your load, or let the app fill it to your unit limit (18 unless you change it).
- Enter final grades for the subjects you're taking now. The grade sets the status: up to 3.00 is passed, 4.00 is incomplete and 5.00 is failed.

### Plan

- A term-by-term schedule of everything you have left, within your unit limit.
- **What if I fail?** shows which subjects would move and whether you'd need extra terms.
- Use the first term as your next load, copy the plan as text, or print it.

### Grades

- **GWA:** type your grades, fill them in from your curriculum, or upload a file. PE and NSTP are left out when you fill in from your curriculum.
- **Target GWA:** see the average you need on your remaining units.
- **One subject:** work out a grade from weighted components, and what you need on the rest to pass.
- Uploads can be CSV, TSV, plain text or a PDF with selectable text. Excel files need to be saved as CSV first. Uploaded grades only fill in the calculator; they don't change your checklist.

### Also included

- **Prerequisite map:** trace what a subject needs and what it holds up. Open it from the checklist or a subject's details.
- **Find a subject:** in the header, or press Ctrl/Cmd + K.
- **Study-plan import:** in the menu under your name. Check and correct every subject before saving.
- A sample checklist on the sign-in page that works without an account.
- Phone and desktop layouts, light and dark themes, and reduced-motion support.

## Tech Stack

| Layer | Library |
|---|---|
| UI | React 18 + Vite |
| Styling | Tailwind CSS, with colour tokens in `src/index.css` |
| Motion | Motion (formerly Framer Motion) |
| Type | Archivo, self-hosted |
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
3. Run `supabase/seed_bscs.sql` to load the BS Computer Science curriculum. Skip this if you'll import your own study plan.

> **Warning:** run the seed only once. Running it again replaces the BSCS curriculum and erases every student's marks and grades for it.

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

Open [http://localhost:5173](http://localhost:5173), create an account, and choose your program. By default, Supabase emails a confirmation link before the first sign-in.

## Database Schema

```
programs          — degree programs (e.g. BSCS, BSMATH)
subjects          — courses belonging to a program
prerequisites     — prerequisite pairs (subject → required subject)
students          — student profiles linked to Supabase Auth users
student_subjects  — per-student subject history (passed / failed / enrolled / waived / incomplete)
```

Row Level Security limits each student to their own `students` and `student_subjects` rows.

Curriculum data (`programs`, `subjects`, `prerequisites`) is shared. Anyone can read it, and **any signed-in user can change it**, because the study-plan import needs to. Restrict those policies to an admin role before opening the app to many students.

## How It Decides

A subject is **available** when:

- every prerequisite is `passed` or `waived` (shown as "Credited"), **and**
- the subject itself isn't `passed`, `waived` or `enrolled`.

Failed and incomplete subjects become available again. Available subjects are ranked by how many unfinished subjects depend on them, directly or further down the line.

The **plan** assumes you'll pass what you're enrolled in now, then fills each term up to your unit limit, starting with subjects that others need. If a curriculum has no prerequisite data, it follows the recommended term order instead.

It doesn't know about class schedules, slots, which terms a subject is offered, corequisites or standing requirements such as "Junior Standing".

## Project Structure

```
src/
  pages/       sign-in, first-time setup, and the main app shell
  views/       checklist, next term, plan, grades, and map
  components/  shared pieces: subject rows, details panel, search, calculators, import
  lib/         eligibility, planning, grade maths, and file parsing
  hooks/       sign-in state and loading/saving a student's records
supabase/      database schema and the BSCS curriculum
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
