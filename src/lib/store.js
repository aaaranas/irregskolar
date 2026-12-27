/**
 * Everything the student enters, kept in this browser's local storage. Nothing is sent anywhere.
 *
 *   programId  the program being tracked, or null before one is chosen
 *   programs   study plans the student imported, each { id, code, name, subjects, prerequisites }
 *   records    { [subjectId]: { status, grade } }
 *
 * Subject ids are "programId/CODE", so re-importing a study plan keeps the marks of subjects whose code is unchanged.
 */
import { BSCS } from '../data/bscs.js'
import { isIOS } from './install.js'

const KEY = 'irregskolar'
const STATUSES = ['passed', 'failed', 'enrolled', 'waived', 'incomplete']
const EMPTY = { version: 1, programId: null, programs: [], records: {} }
export const BUILT_IN = [BSCS]

const isRow = r => Array.isArray(r) && typeof r[0] === 'string' && r[0] && typeof r[1] === 'string'

/** Rebuild saved data from its known fields. Returns null when it isn't IrregSkolar data. */
export function clean(raw) {
  if (raw?.version !== 1 || !Array.isArray(raw.programs) || !raw.records || typeof raw.records !== 'object') return null
  const programs = raw.programs
    .filter(p => typeof p?.id === 'string' && typeof p.code === 'string' && Array.isArray(p.subjects) && p.subjects.length && p.subjects.every(isRow))
    .map(p => ({
      id: p.id, code: p.code, name: String(p.name ?? p.code),
      subjects: p.subjects.map(([code, title, units, year, semester]) => [code, title, Number(units) || 0, Number(year) || null, Number(semester) || null]),
      prerequisites: (Array.isArray(p.prerequisites) ? p.prerequisites : []).filter(isRow).map(([a, b]) => [a, b]),
    }))
  const records = Object.fromEntries(Object.entries(raw.records)
    .filter(([, r]) => STATUSES.includes(r?.status))
    .map(([id, r]) => [id, { status: r.status, grade: r.grade == null ? null : String(r.grade) }]))
  const known = [...BUILT_IN, ...programs].some(p => p.id === raw.programId)
  return { version: 1, programId: known ? raw.programId : null, programs, records }
}

function read() {
  let text = null
  try { text = localStorage.getItem(KEY) } catch { return EMPTY }
  if (!text) return EMPTY
  let data = null
  try { data = clean(JSON.parse(text)) } catch { /* handled below */ }
  if (data) return data
  // Unreadable: start fresh, but keep the original so it isn't lost on the next save.
  try { localStorage.setItem(`${KEY}-unreadable`, text) } catch { /* nothing more to do */ }
  return EMPTY
}

let state = { data: read(), saved: true }
const listeners = new Set()
const emit = next => { state = next; listeners.forEach(l => l()) }

window.addEventListener('storage', e => { if (e.key === KEY || e.key === null) emit({ data: read(), saved: true }) })

export const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }
export const getState = () => state

/**
 * Apply a change and save it. If the browser refuses to save, the change still applies to this visit
 * and `saved` turns false so the app can say so.
 */
export function update(change) {
  // Start from what's stored, in case another tab has just changed it.
  const data = change(state.saved ? read() : state.data)
  let saved = true
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { saved = false }
  emit({ data, saved })
}

export const chooseProgram = programId => update(d => ({ ...d, programId }))

/** Add an imported study plan, or replace the earlier import with the same code, and switch to it. */
export function addProgram({ code, name, subjects, prerequisites }) {
  const id = `my-${code.trim().toUpperCase()}`
  update(d => ({ ...d, programId: id, programs: [...d.programs.filter(p => p.id !== id), { id, code: code.trim(), name, subjects, prerequisites }] }))
}

/** Set a status on subjects. An empty status erases the mark; `grade` is kept as it was when undefined. */
export function saveMarks(ids, status, grade) {
  update(d => {
    const records = { ...d.records }
    for (const id of ids) {
      if (status) records[id] = { status, grade: grade === undefined ? records[id]?.grade ?? null : grade }
      else delete records[id]
    }
    return { ...d, records }
  })
}

/** Put subjects back to the records they had before a change. */
export function restoreMarks(ids, before) {
  update(d => {
    const records = { ...d.records }
    for (const id of ids) { if (before[id]) records[id] = before[id]; else delete records[id] }
    return { ...d, records }
  })
}

export const replaceAll = data => update(() => data)
export function eraseAll() {
  replaceAll(EMPTY)
  try { for (const key of [`${KEY}-unreadable`, 'unit-cap', 'plan-in-order']) localStorage.removeItem(key) } catch { /* storage is blocked, so nothing is there */ }
}

/** Hand the student their data as a file. Returns false if they cancelled. */
export async function downloadBackup() {
  const now = new Date()
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-')
  const file = new File([JSON.stringify(state.data, null, 1)], `irregskolar-${day}.json`, { type: 'application/json' })

  // Installed apps on iPhone handle downloads poorly, but the Share menu can save to Files.
  if (isIOS && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true } catch (err) { if (err.name === 'AbortError') return false }
  }
  const url = URL.createObjectURL(file)
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return true
}

/** Read a backup file. Throws an Error whose message can be shown to the student. */
export async function readBackup(file) {
  let data = null
  try { data = clean(JSON.parse(await file.text())) } catch { /* not JSON */ }
  if (!data) throw new Error(`${file.name} isn't an IrregSkolar backup.`)
  return data
}
