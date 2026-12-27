# IrregSkolar

**Live app: [irregskolar.vercel.app](https://irregskolar.vercel.app/)**

A curriculum tracker for irregular UP students. Mark the subjects you've passed, see which ones you can take next, and plan the terms you have left. No account needed: everything stays in your browser.

It comes with the UP Cebu BS Computer Science curriculum (2018). Other programs can be added by importing their study-plan PDF.

> IrregSkolar is a personal planning tool, not an official UP system. Confirm your subjects with your adviser before enrolling.

## Features

The app has four pages, in the order you'd use them.

### Checklist

- See your whole curriculum as a board of tiles. Passed subjects fill in, enrolled ones are half full, and the ones you can take next are outlined.
- Hover over a subject on a wide screen to draw lines to everything it needs and opens. On a phone, open a subject and choose **Show these on the checklist**.
- Choose a mark (passed, enrolled, credited, incomplete or failed), then tap subjects to apply it. **Pass all** marks the rest of a term at once and leaves failed and incomplete subjects alone.
- Each change shows which subjects it opened and offers **Undo** for a few seconds.
- Open a subject to set its final grade and see what it needs and what it opens.

### Next term

- Subjects you have the prerequisites for, with the ones that hold up the most other subjects first.
- Tap tiles to build your load, or let the app fill it to your unit limit (18 unless you change it).
- Enter final grades for the subjects you're taking now. The grade sets the status: up to 3.00 is passed, 4.00 is incomplete and 5.00 is failed.

### Plan

- A term-by-term board of everything you have left, within your unit limit. Hover over a subject to see its connections.
- **What if I fail?** shows which subjects would move and whether you'd need extra terms.
- Use the first term as your next load, copy the plan as text, or print it.

### Grades

- **GWA:** type your grades, fill them in from your curriculum, or upload a file. PE and NSTP are left out when you fill in from your curriculum.
- **Target GWA:** see the average you need on your remaining units.
- **One subject:** work out a grade from weighted components, and what you need on the rest to pass.
- Uploads can be CSV, TSV, plain text or a PDF with selectable text. Excel files need to be saved as CSV first. Uploaded grades only fill in the calculator; they don't change your checklist.

### Also included

- **Find a subject:** in the header, or press Ctrl/Cmd + K.
- **Other programs:** import the PDF of a study plan and correct anything it misread before saving. Switch between programs from the menu; each keeps its own marks.
- **Installable:** add it to a phone or computer from the menu. It then opens full screen and works offline, and offers new versions when they're ready.
- **Backup file:** save your data from the menu and open it on another device.
- Phone and desktop layouts, light, dark and system themes, and reduced-motion support.

## Tech Stack

| Layer | Library |
|---|---|
| UI | React 18 + Vite |
| Styling | Tailwind CSS, with colour tokens in `src/index.css` |
| Motion | Motion (formerly Framer Motion) |
| Type | Archivo, self-hosted |
| Storage | The browser's local storage. There is no backend |
| PDF parsing | pdf.js |
| Theme toggle | shadcn/ui's mode toggle (Radix UI, Lucide icons) |
| Install and offline | vite-plugin-pwa (Workbox) |

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/aaaranas/irregskolar.git
cd irregskolar
npm install
```

### 2. Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 3. Put it online

`npm run build` writes a static site to `dist/`. Any static host can serve it, with no environment variables or database. It expects to be at the root of its domain.

Installing and offline use need `https`. They only work in the built app, so test them with `npm run build && npm run preview`, not `npm run dev`. After each deploy, people who already have the app see a message offering the new version.

## Where Your Data Lives

Marks, grades and imported study plans are saved in local storage, in one browser on one device. Nothing you enter is sent to a server.

- **Devices don't sync.** To move, use **Save a backup** in the menu, then **Open a backup** on the other device. Opening one replaces what's there.
- **On iPhone and iPad, the installed app has its own storage,** separate from Safari. Install before marking subjects, or bring them over with a backup.
- **Browsers can delete it.** Clearing site data removes everything, and Safari may do so after about a week without a visit. Keep a backup.
- **Anyone using the same browser can see it.** On a shared computer, choose **Erase everything** when you're done.

## Editing the BSCS Curriculum

The built-in curriculum is in `src/data/bscs.js`. Marks are stored by subject code, so renaming a code drops the marks students have on it.

## How It Decides

A subject is **available** when:

- every prerequisite is passed or credited, **and**
- the subject itself isn't passed, credited or enrolled.

Failed and incomplete subjects become available again. Available subjects are ranked by how many unfinished subjects depend on them, directly or further down the line.

The **plan** assumes you'll pass what you're enrolled in now, then fills each term up to your unit limit, starting with subjects that others need. If a curriculum has no prerequisite data, it follows the recommended term order instead.

It doesn't know about class schedules, slots, which terms a subject is offered, corequisites or standing requirements such as "Junior Standing".

## Project Structure

```
src/
  data/        the built-in BSCS curriculum
  pages/       program picker and the main app shell
  views/       checklist, next term, plan, and grades
  components/  shared pieces: subject rows, details panel, search, calculators, import
  lib/         local storage, eligibility, planning, grade maths, and file parsing
  hooks/       the student's data and backups
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
