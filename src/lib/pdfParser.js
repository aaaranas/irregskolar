/**
 * pdfParser.js
 * Extracts text from an uploaded study-plan (program-of-study) PDF entirely
 * in the browser via pdf.js, then heuristically parses it into structured
 * curriculum rows: { code, title, units, year_level, semester, prereqCodes }.
 *
 * PDF layouts vary wildly, so this is intentionally forgiving — the UI shows
 * an editable review grid so the student can correct anything that comes out
 * wrong before saving.
 */
import * as pdfjsLib from 'pdfjs-dist'
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = PdfWorker

const ORDINALS = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
  '1st': 1, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5,
  i: 1, ii: 2, iii: 3, iv: 4, v: 5,
}

// A UP-style course code: letters (maybe a dot) + number + optional letter.
// e.g. "CMSC 11", "Math 53", "CS 12", "Fil 40", "PE 2", "NSTP 1", "GE 1", "Eng 13".
const CODE_AT_START = /^([A-Za-z][A-Za-z.&/]{0,9}\s?\d{1,3}[A-Za-z]?)\b/
const CODE_TOKEN = /\b([A-Za-z][A-Za-z.&/]{0,9}\s?\d{1,3}[A-Za-z]?)\b/g
const UNITS_TOKEN = /\b(\d{1,2}(?:\.\d)?)\b/

/** Convert an ordinal word/number to 1–5, or null. */
function ordinal(word) {
  if (!word) return null
  const key = word.toLowerCase().replace(/[^a-z0-9]/g, '')
  return ORDINALS[key] ?? null
}

/**
 * Reconstruct visual text lines from a page's text items by grouping items
 * that share (approximately) the same vertical position, then ordering each
 * group left-to-right.
 */
function itemsToLines(items) {
  const rows = []
  for (const it of items) {
    const str = it.str
    if (!str || !str.trim()) continue
    const y = Math.round(it.transform[5])
    const x = it.transform[4]
    // Find an existing row within a few px of this y.
    let row = rows.find(r => Math.abs(r.y - y) <= 3)
    if (!row) {
      row = { y, parts: [] }
      rows.push(row)
    }
    row.parts.push({ x, str })
  }

  // Top-to-bottom (PDF y grows upward), then left-to-right within a row.
  rows.sort((a, b) => b.y - a.y)
  return rows.map(r =>
    r.parts
      .sort((a, b) => a.x - b.x)
      .map(p => p.str)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

/** Detect a "First Year / Second Semester" style section header. */
function detectSection(line) {
  const lower = line.toLowerCase()
  let year = null
  let semester = null

  const yearMatch =
    lower.match(/\b(first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th)\s+year\b/) ||
    lower.match(/\byear\s*([1-5])\b/)
  if (yearMatch) year = ordinal(yearMatch[1]) ?? parseInt(yearMatch[1], 10)

  const semMatch =
    lower.match(/\b(first|second|1st|2nd)\s+semester\b/) ||
    lower.match(/\bsemester\s*([1-3])\b/)
  if (semMatch) semester = ordinal(semMatch[1]) ?? parseInt(semMatch[1], 10)

  if (/\b(summer|mid\s*-?\s*year|midyear)\b/.test(lower)) semester = 3

  if (year || semester) return { year, semester }
  return null
}

/** Try to parse a single line as a subject row. */
function parseSubjectLine(line, ctx) {
  const codeMatch = line.match(CODE_AT_START)
  if (!codeMatch) return null

  const code = codeMatch[1].replace(/\s+/g, ' ').trim()
  let rest = line.slice(codeMatch[0].length).trim()
  if (!rest) return null

  // Locate the units figure: the first standalone small number in the rest.
  const unitsMatch = rest.match(UNITS_TOKEN)
  let units = 3
  let title = rest
  let tail = ''
  if (unitsMatch) {
    const idx = rest.indexOf(unitsMatch[0])
    title = rest.slice(0, idx).trim()
    tail = rest.slice(idx + unitsMatch[0].length).trim()
    const u = parseFloat(unitsMatch[1])
    if (u >= 0 && u <= 15) units = u
  }

  // A title that is empty or all-numeric is almost certainly a misparse.
  title = title.replace(/[.…·\-–|]+$/, '').trim()
  if (!title || /^[\d.\s]+$/.test(title)) return null

  // Anything after the units that looks like a course code is a prerequisite.
  const prereqCodes = []
  if (tail && !/^(none|n\/a|--?|—|–)$/i.test(tail.trim())) {
    let m
    CODE_TOKEN.lastIndex = 0
    while ((m = CODE_TOKEN.exec(tail)) !== null) {
      const pc = m[1].replace(/\s+/g, ' ').trim()
      if (pc.toLowerCase() !== code.toLowerCase()) prereqCodes.push(pc)
    }
  }

  return {
    code,
    title,
    units,
    year_level: ctx.year,
    semester: ctx.semester,
    prereqCodes,
  }
}

/** Pull the program name from the document text, if present. */
function detectProgramName(lines) {
  for (const line of lines) {
    const m = line.match(/Bachelor of Science in [A-Za-z][\w &,/-]+/i)
    if (m) return m[0].replace(/\s+/g, ' ').trim()
    const m2 = line.match(/\bBS\s+[A-Z][\w &,/-]+/)
    if (m2 && m2[0].length < 60) return m2[0].replace(/\s+/g, ' ').trim()
  }
  return ''
}

/**
 * Extract raw text lines from every page of a PDF File/Blob.
 * @returns {Promise<string[]>}
 */
export async function extractPdfLines(file) {
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const lines = []
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()
    lines.push(...itemsToLines(content.items))
  }
  return lines
}

/**
 * Parse a study-plan PDF into structured curriculum data.
 *
 * @param {File|Blob} file
 * @returns {Promise<{ programName: string, subjects: Array, warnings: string[], rawText: string }>}
 */
export async function parseStudyPlanPdf(file) {
  const lines = await extractPdfLines(file)
  const warnings = []

  const programName = detectProgramName(lines)
  const subjects = []
  const seen = new Set()
  const ctx = { year: 1, semester: 1 }
  let sawSection = false

  for (const line of lines) {
    const section = detectSection(line)
    if (section) {
      if (section.year) ctx.year = section.year
      if (section.semester) ctx.semester = section.semester
      sawSection = true
      continue
    }

    const subject = parseSubjectLine(line, ctx)
    if (!subject) continue

    const key = subject.code.toLowerCase()
    if (seen.has(key)) continue // de-dupe repeated codes
    seen.add(key)
    subjects.push(subject)
  }

  if (!sawSection) {
    warnings.push(
      'Could not detect "Year / Semester" headings — every subject was placed in Year 1, Sem 1. Please fix the Year/Sem columns below.'
    )
  }
  if (subjects.length === 0) {
    warnings.push(
      'No subjects were detected automatically. The PDF may be a scanned image (no selectable text) or use an unusual layout. You can add rows manually below.'
    )
  }

  return { programName, subjects, warnings, rawText: lines.join('\n') }
}
