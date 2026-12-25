/**
 * grades.js — UP grading helpers.
 *
 * UP uses point grades in 0.25 steps: 1.00 (highest) → 3.00 (lowest passing),
 * plus 4.00 (conditional) and 5.00 (failed).
 */

export const POINT_GRADES = [1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 4.0, 5.0]
export const PASSING_MAX = 3.0

/**
 * Weighted GWA (General Weighted Average) = Σ(grade × units) / Σ(units).
 * Rows without a numeric grade or units are ignored.
 * @returns {{ gwa: number|null, units: number }}
 */
export function computeGwa(rows) {
  let units = 0
  let weighted = 0
  for (const r of rows) {
    const u = Number(r.units) || 0
    const g = Number(r.grade)
    if (!u || !g) continue
    units += u
    weighted += u * g
  }
  return { gwa: units ? weighted / units : null, units }
}

/** Approximate Latin-honor band for a GWA (indicative only — actual honors have extra rules). */
export function honorStanding(gwa) {
  if (gwa == null) return null
  if (gwa <= 1.2) return 'Summa Cum Laude range'
  if (gwa <= 1.45) return 'Magna Cum Laude range'
  if (gwa <= 1.75) return 'Cum Laude range'
  return null
}

// Common percentage → point-grade transmutation (instructors may differ).
const BANDS = [
  [96, 1.0], [92, 1.25], [88, 1.5], [84, 1.75], [80, 2.0],
  [76, 2.25], [72, 2.5], [68, 2.75], [60, 3.0],
]

/** Map a 0–100 percentage score to a UP point grade. */
export function percentToPoint(pct) {
  for (const [min, grade] of BANDS) if (pct >= min) return grade
  return 5.0
}

/** Human label for a point grade. */
export function gradeRemark(grade) {
  if (grade == null) return ''
  if (grade <= PASSING_MAX) return 'Passing'
  if (grade <= 4.0) return 'Conditional'
  return 'Failed'
}

/**
 * Average needed on the remaining units to finish at `target`.
 * @returns {{ needed: number, state: 'possible'|'secured'|'impossible' } | null}
 */
export function gradeNeeded(gwa, units, remainingUnits, target) {
  if (gwa == null || !units || !(remainingUnits > 0)) return null
  const needed = (target * (units + remainingUnits) - gwa * units) / remainingUnits
  // Lower is better: below 1.00 cannot be earned, and 3.00 is already the lowest pass.
  const state = needed < 1 ? 'impossible' : needed >= PASSING_MAX ? 'secured' : 'possible'
  return { needed, state }
}

/** PE and NSTP carry units but are not counted in the GWA. */
export const countsInGwa = code => !/^(PE|NSTP|CWTS|LTS|ROTC)\b/i.test(code.trim())
