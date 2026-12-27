/** Switch theme, remember it, and match the browser or phone status bar. index.html does the same before first paint. */
export function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]').content = dark ? '#262629' : '#f0f0f1'
  try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch { /* applies to this visit only */ }
}
