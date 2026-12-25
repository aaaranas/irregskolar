/**
 * Turns an uploaded grades file (CSV, TSV, plain text or a text-based PDF) into calculator rows.
 * Everything it returns is shown in editable rows, so a wrong guess can be corrected.
 */
import { POINT_GRADES, percentToPoint } from './grades.js'

const CODE = /^([A-Za-z][A-Za-z.&/]{0,11}(?:\s[A-Za-z]{2,8})?\s?\d{1,3}(?:\.\d)?[A-Za-z]?)(?=\s|,|:|$)/

/** Split a delimited line, respecting "quoted, cells". */
function splitRow(line, delimiter) {
  if (!delimiter) return line.split(/\s{2,}/).map(c => c.trim())
  const cells = ['']
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cells[cells.length - 1] += '"'; i++ } else quoted = !quoted
    } else if (ch === delimiter && !quoted) cells.push('')
    else cells[cells.length - 1] += ch
  }
  return cells.map(c => c.trim())
}

const toLines = text => text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim())
const findDelimiter = line => [',', '\t', ';', '|'].find(d => line.includes(d)) ?? null
const number = cell => {
  const m = String(cell ?? '').match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

/** A point grade as the calculator stores it, or '' when the cell is not a usable grade (INC, DRP...). */
function toPointGrade(cell) {
  const n = number(cell)
  if (n == null) return ''
  if (POINT_GRADES.includes(n)) return String(n)
  if (n > 5 && n <= 100) return String(percentToPoint(n))
  return ''
}

/** Read a table using its header row; falls back to the first three columns in order. */
function readTable(lines, columns) {
  const delimiter = findDelimiter(lines[0])
  const header = splitRow(lines[0], delimiter).map(c => c.toLowerCase())
  const index = columns.map(words => header.findIndex(h => words.some(w => h.includes(w))))
  const hasHeader = index.filter(i => i >= 0).length >= 2
  const cols = hasHeader ? index : columns.map((_, i) => i)
  return {
    header: hasHeader ? header : null,
    rows: lines.slice(hasHeader ? 1 : 0).map(l => {
      const cells = splitRow(l, delimiter)
      return { cells, picked: cols.map(i => (i >= 0 ? cells[i] ?? '' : '')) }
    }),
  }
}

/** Lines like "CMSC 11 Introduction to Computer Science 1.25 3.0", as copied out of a PDF. */
function readLooseLines(lines) {
  let gradeFirst = false
  const rows = []
  for (const raw of lines) {
    const line = raw.trim()
    const lower = line.toLowerCase()
    if (lower.includes('unit') && lower.includes('grade')) { gradeFirst = lower.indexOf('grade') < lower.indexOf('unit'); continue }
    const code = line.match(CODE)
    if (!code) continue
    const rest = line.slice(code[0].length).trim()
    const tail = rest.match(/(?:^|\s)(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/)
    if (!tail) continue
    const nums = [Number(tail[1]), Number(tail[2])]
    // A quarter-step or a percentage can only be the grade; otherwise trust the column order.
    const looksGrade = nums.map(n => n % 1 !== 0 || n > 6)
    const gi = looksGrade[0] !== looksGrade[1] ? (looksGrade[0] ? 0 : 1) : gradeFirst ? 0 : 1
    const title = rest.slice(0, tail.index).trim()
    rows.push({ name: title ? `${code[1]}: ${title}` : code[1], units: nums[1 - gi], grade: toPointGrade(nums[gi]) })
  }
  return rows
}

export function parseGpaText(text) {
  const lines = toLines(text)
  if (!lines.length) return []
  if (findDelimiter(lines[0]) || /\S\s{2,}\S/.test(lines[0])) {
    const { header, rows } = readTable(lines, [['code', 'subject', 'course', 'name', 'title'], ['unit', 'credit'], ['grade', 'mark', 'score', 'rating']])
    const titleCol = header ? header.findIndex(h => h.includes('title') || h.includes('description')) : -1
    const out = rows.map(({ cells, picked: [name, units, grade] }) => {
      const title = titleCol >= 0 ? cells[titleCol] : ''
      return { name: title && title !== name ? `${name}: ${title}` : name, units: number(units) ?? 3, grade: toPointGrade(grade) }
    }).filter(r => /[a-z]/i.test(r.name) && !/^(total|gwa|gpa)\b/i.test(r.name))
    if (out.some(r => r.grade)) return out
  }
  return readLooseLines(lines)
}

export function parseComponentText(text) {
  const lines = toLines(text)
  if (!lines.length) return []
  const delimited = findDelimiter(lines[0]) || /\S\s{2,}\S/.test(lines[0])
  if (!delimited) {
    // "Quizzes 30% 85"
    return lines.map(l => l.trim().match(/^(.*?[a-z].*?)[\s:]+(\d+(?:\.\d+)?)\s*%?\s+(\d+(?:\.\d+)?)\s*%?$/i))
      .filter(Boolean).map(m => ({ name: m[1], weight: m[2], score: m[3] }))
  }
  return readTable(lines, [['component', 'name', 'category', 'item', 'requirement'], ['weight', 'percent', '%'], ['score', 'grade', 'mark', 'raw']])
    .rows.map(({ picked: [name, weight, score] }) => ({ name, weight: String(number(weight) ?? ''), score: String(number(score) ?? '') }))
    .filter(r => r.name && (r.weight || r.score) && !/^total\b/i.test(r.name))
}

/** Get the text out of a file. Throws an Error whose message can be shown to the student. */
export async function readFileText(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const { extractPdfLines } = await import('./pdfParser')
    const text = (await extractPdfLines(file)).join('\n')
    if (!text.trim()) throw new Error('That PDF is a scan with no text in it. Export the original as PDF or CSV, or type the grades in.')
    return text
  }
  if (/\.(xlsx?|ods|numbers)$/i.test(file.name)) throw new Error('Spreadsheet files can\'t be read directly. In your spreadsheet app, save it as CSV and upload that.')
  if (/^(image|video|audio)\//.test(file.type) || /\.docx?$/i.test(file.name)) throw new Error('That file type can\'t be read. Upload a CSV, a text file or a PDF.')
  const text = await file.text()
  if (text.includes('\u0000')) throw new Error('That file type can\'t be read. Upload a CSV, a text file or a PDF.')
  return text
}
