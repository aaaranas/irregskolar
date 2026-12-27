/** Theme choice: 'light', 'dark' or 'system'. index.html applies the same rule before first paint. */
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

export function getTheme() {
  try { return localStorage.getItem('theme') ?? 'system' } catch { return 'system' }
}

function apply(theme) {
  const dark = theme === 'dark' || (theme === 'system' && systemDark.matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]').content = dark ? '#262629' : '#f0f0f1'
}

let current = getTheme()
systemDark.addEventListener('change', () => apply(current))

export function setTheme(theme) {
  current = theme
  apply(theme)
  try {
    if (theme === 'system') localStorage.removeItem('theme')
    else localStorage.setItem('theme', theme)
  } catch { /* applies to this visit only */ }
}
