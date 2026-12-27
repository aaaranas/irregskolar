/** Whether this browser can install the app, and how. */
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

let promptEvent = null
const listeners = new Set()
const setPrompt = event => { promptEvent = event; listeners.forEach(l => l()) }

// Chrome, Edge and Samsung Internet offer this once, possibly before the app has rendered.
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); setPrompt(event) })
window.addEventListener('appinstalled', () => setPrompt(null))

export const subscribeInstall = listener => { listeners.add(listener); return () => listeners.delete(listener) }

/** 'prompt': the browser can ask. 'ios': the student has to use the Share menu. null: installed or not supported. */
export const installMethod = () => (standalone ? null : promptEvent ? 'prompt' : isIOS ? 'ios' : null)

export function askToInstall() {
  const event = promptEvent
  setPrompt(null) // each event can only be used once
  event?.prompt()
}
