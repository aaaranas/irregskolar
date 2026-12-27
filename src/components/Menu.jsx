import { useEffect, useRef, useState } from 'react'
import { BackupPicker } from './BackupPicker'
import { useBackup } from '../hooks/useBackup'
import { useInstall } from '../hooks/useInstall'
import { setTheme } from '../lib/theme'

export function Menu({ onChangeProgram }) {
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const root = useRef(null)
  const backup = useBackup()
  const install = useInstall()

  useEffect(() => {
    if (!open) return
    const away = e => { if (!root.current.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') { setOpen(false); root.current.querySelector('button').focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key) }
  }, [open])

  function toggleTheme() {
    setTheme(!dark)
    setDark(!dark)
  }
  const item = 'block w-full text-left px-4 py-2.5 hover:bg-sunken'
  const pick = action => () => { setOpen(false); action() }

  return (
    <div ref={root} className="relative">
      <button aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex items-center gap-1.5 h-10 px-2 font-bold hover:underline underline-offset-4">
        Menu
        <svg viewBox="0 0 10 6" className={`w-2.5 ${open ? 'rotate-180' : ''}`} aria-hidden="true"><path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-60 bg-surface border border-ink rounded py-1 z-50">
          {install.available && <button className={`${item} border-b border-line font-bold`} onClick={pick(install.start)}>Install app</button>}
          <button className={item} onClick={pick(backup.save)}>Save a backup</button>
          <BackupPicker className={item} onPicked={() => setOpen(false)}>Open a backup</BackupPicker>
          <button className={`${item} border-t border-line`} onClick={pick(onChangeProgram)}>Change or import program</button>
          <button className={item} onClick={toggleTheme}>{dark ? 'Use light theme' : 'Use dark theme'}</button>
          <button className={`${item} border-t border-line text-failed`} onClick={pick(backup.erase)}>Erase everything</button>
        </div>
      )}
      {install.dialog}
    </div>
  )
}
