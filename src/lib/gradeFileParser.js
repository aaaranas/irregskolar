/**
 * Parse a CSV / TSV / plain-text file into rows for the GPA or Grade calculator.
 *
 * GPA mode  — expects columns: subject/name, units, grade  (point grade 1.00–5.00)
 * Grade mode — expects columns: component/name, weight, score
 *
 * Column detection is done by fuzzy header matching. If no header row is found
 * the parser falls back to positional order (col0=name, col1=units/weight, col2=grade/score).
 */

function splitRow(line) {
  // Try comma first; fall back to tab, then pipe, then multiple spaces
  if (line.includes(',')) return line.split(',').map(c => c.trim())
  if (line.includes('\t')) return line.split('\t').map(c => c.trim())
  if (line.includes('|')) return line.split('|').map(c => c.trim()).filter(Boolean)
  return line.split(/\s{2,}/).map(c => c.trim()).filter(Boolean)
}

function fuzzyIndex(headers, keywords) {
  return headers.findIndex(h => keywords.some(k => h.toLowerCase().includes(k)))
}

/**
 * Parse file text for the GPA/GWA calculator.
 * @param {string} text
 * @returns {Array<{name:string, units:number, grade:string}>}
 */
export function parseGpaFile(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (lines.length === 0) return []

  const firstCols = splitRow(lines[0])
  let nameIdx = 0, unitsIdx = 1, gradeIdx = 2
  let dataStart = 0

  // Detect header row
  const lower = firstCols.map(c => c.toLowerCase())
  const hasHeader = lower.some(c => /subject|course|name|title|code/.test(c))
  if (hasHeader) {
    nameIdx  = fuzzyIndex(lower, ['subject', 'course', 'name', 'title', 'code'])
    unitsIdx = fuzzyIndex(lower, ['unit', 'credit', 'hrs', 'hours'])
    gradeIdx = fuzzyIndex(lower, ['grade', 'mark', 'score', 'point'])
    if (nameIdx  < 0) nameIdx  = 0
    if (unitsIdx < 0) unitsIdx = 1
    if (gradeIdx < 0) gradeIdx = 2
    dataStart = 1
  }

  const rows = []
  for (let i = dataStart; i < lines.length; i++) {
    const cols = splitRow(lines[i])
    if (cols.length < 2) continue
    const name  = cols[nameIdx]  ?? ''
    const units = Number(cols[unitsIdx]) || 3
    const rawGrade = (cols[gradeIdx] ?? '').replace(/[^0-9.]/g, '')
    // Accept point grades 1.00–5.00 or percentage 60–100
    let grade = ''
    const num = parseFloat(rawGrade)
    if (!Number.isNaN(num)) {
      if (num >= 1 && num <= 5) grade = String(num)
      else if (num > 5 && num <= 100) {
        // Convert percentage to nearest UP point grade
        const bands = [[96,1],[92,1.25],[88,1.5],[84,1.75],[80,2],[76,2.25],[72,2.5],[68,2.75],[60,3]]
        const found = bands.find(([min]) => num >= min)
        grade = found ? String(found[1]) : '5'
      }
    }
    if (name) rows.push({ name, units, grade })
  }
  return rows
}

/**
 * Parse file text for the Grade (component) calculator.
 * @param {string} text
 * @returns {Array<{name:string, weight:string, score:string}>}
 */
export function parseGradeFile(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (lines.length === 0) return []

  const firstCols = splitRow(lines[0])
  let nameIdx = 0, weightIdx = 1, scoreIdx = 2
  let dataStart = 0

  const lower = firstCols.map(c => c.toLowerCase())
  const hasHeader = lower.some(c => /component|name|category|item/.test(c))
  if (hasHeader) {
    nameIdx   = fuzzyIndex(lower, ['component', 'name', 'category', 'item'])
    weightIdx = fuzzyIndex(lower, ['weight', 'percent', '%'])
    scoreIdx  = fuzzyIndex(lower, ['score', 'grade', 'mark', 'raw'])
    if (nameIdx   < 0) nameIdx   = 0
    if (weightIdx < 0) weightIdx = 1
    if (scoreIdx  < 0) scoreIdx  = 2
    dataStart = 1
  }

  const rows = []
  for (let i = dataStart; i < lines.length; i++) {
    const cols = splitRow(lines[i])
    if (cols.length < 2) continue
    const name   = cols[nameIdx]   ?? ''
    const weight = cols[weightIdx] ?? ''
    const score  = cols[scoreIdx]  ?? ''
    if (name) rows.push({ name, weight: weight.replace(/[^0-9.]/g,''), score: score.replace(/[^0-9.]/g,'') })
  }
  return rows
}
