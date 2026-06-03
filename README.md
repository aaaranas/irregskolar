# IrregSkolar 🎓
**Curriculum Pathfinder for UP Cebu Irregular Students**

Automatically maps which subjects you're eligible to enroll in next, based on your completed subjects and the prerequisite graph — no more manual cross-checking.

---

## Project Structure

```
irregskolar/
├── supabase/
│   └── schema.sql          ← Run this in Supabase SQL editor
├── src/
│   ├── lib/
│   │   ├── supabaseClient.js   ← Supabase connection
│   │   └── eligibility.js      ← Core algorithm
│   ├── hooks/
│   │   ├── useAuth.js          ← Auth state + sign in/out
│   │   └── useStudentCurriculum.js  ← Data fetching + eligibility
│   ├── components/
│   │   ├── SubjectCard.jsx     ← Individual subject tile
│   │   ├── CurriculumGraph.jsx ← React Flow prerequisite graph
│   │   └── ProgressBar.jsx     ← Units progress indicator
│   ├── pages/
│   │   ├── LoginPage.jsx       ← Auth screen
│   │   └── Dashboard.jsx       ← Main student view
│   ├── App.jsx                 ← Root with auth routing
│   ├── main.jsx                ← React entry point
│   └── index.css               ← Tailwind base
├── index.html
├── .env.example                ← Copy to .env and fill in keys
├── .gitignore
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

## Setup Guide

### Step 1 — Prerequisites

Make sure you have installed:
- [Node.js](https://nodejs.org/) v18 or higher
- [Git](https://git-scm.com/)
- [VS Code](https://code.visualstudio.com/)

---

### Step 2 — Supabase Setup

1. Go to [supabase.com](https://supabase.com) and create a free account.
2. Click **New Project**, name it `irregskolar`, set a strong database password, choose a region near the Philippines (Singapore is closest).
3. Wait for the project to provision (~1 min).
4. In the left sidebar, go to **SQL Editor → New Query**.
5. Paste the entire contents of `supabase/schema.sql` and click **Run**.
6. Go to **Project Settings → API**.
7. Copy:
   - **Project URL** → paste as `VITE_SUPABASE_URL`
   - **anon / public** key → paste as `VITE_SUPABASE_ANON_KEY`

---

### Step 3 — Local Setup

```bash
# Clone the repo (after pushing to GitHub) OR just open the folder in VS Code

# Install dependencies
npm install

# Copy the env template
cp .env.example .env

# Open .env in VS Code and paste your Supabase keys
code .env
```

Your `.env` should look like:
```
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...
```

```bash
# Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

### Step 4 — Push to GitHub via VS Code

#### 4a. Initialize Git (do this once)

1. Open the project folder in VS Code: **File → Open Folder → select `irregskolar/`**
2. Open the **Source Control** panel (left sidebar, branch icon, or `Ctrl+Shift+G`)
3. Click **Initialize Repository**

#### 4b. Create a GitHub repository

1. Go to [github.com/new](https://github.com/new)
2. Name it `irregskolar`
3. Keep it **Private** (student data)
4. **Do NOT** initialize with README or .gitignore (you already have them)
5. Click **Create repository**
6. Copy the repository URL (e.g. `https://github.com/yourusername/irregskolar.git`)

#### 4c. Connect and push from VS Code

Open VS Code terminal (`Ctrl+`` ` ``):

```bash
# Add GitHub as the remote
git remote add origin https://github.com/yourusername/irregskolar.git

# Stage all files
git add .

# First commit
git commit -m "Initial commit: IrregSkolar scaffold"

# Push to GitHub
git push -u origin main
```

VS Code may ask you to sign in to GitHub — follow the prompts.

#### 4d. Future pushes (after making changes)

In the Source Control panel:
1. You'll see changed files listed
2. Hover a file → click **+** to stage it (or click **+** next to "Changes" to stage all)
3. Type a commit message in the text box at the top
4. Click the **✓ Commit** button
5. Click **Sync Changes** (or `git push` in terminal)

---

### Step 5 — Seed curriculum data

After running the schema, add subjects via the **Supabase Table Editor**:

1. Go to **Table Editor → programs** → Insert a row (e.g. BSCS)
2. Go to **subjects** → Insert subjects one by one, or use the SQL editor with bulk inserts
3. Go to **prerequisites** → Add pairs using the subject UUIDs

Example SQL for bulk subject insert:
```sql
-- Replace program_id with your actual UUID from the programs table
insert into subjects (program_id, code, title, units, year_level, semester) values
  ('<your-program-id>', 'Math 17',  'Algebra and Trigonometry', 5, 1, 1),
  ('<your-program-id>', 'CS 11',    'Introduction to Computing', 3, 1, 1),
  ('<your-program-id>', 'Math 53',  'Elementary Analysis I',    5, 1, 2),
  ('<your-program-id>', 'CS 12',    'Data Structures',          3, 1, 2);

-- Then add prerequisites
insert into prerequisites (subject_id, required_subject_id)
select s1.id, s2.id from subjects s1, subjects s2
where s1.code = 'CS 12' and s2.code = 'CS 11';
```

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS |
| Database + Auth | Supabase (PostgreSQL) |
| Graph visualization | React Flow |
| Hosting (optional) | Vercel |

---

## Roadmap

- [x] Auth (sign up / sign in)
- [x] Prerequisite graph visualization
- [x] Eligible subject computation
- [x] Subject status tracking
- [ ] "What if I pass X?" simulator
- [ ] Semester planner with unit load check
- [ ] Admin panel for curriculum data entry
- [ ] CSV import from OUR transcript
- [ ] Adviser review workflow
