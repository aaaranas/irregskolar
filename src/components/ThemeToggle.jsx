import { useEffect, useState } from 'react'
import { Icon } from './Icon'

/** Toggles the `dark` class on <html> and persists the choice. */
export function ThemeToggle({ className = '' }) {
  const [dark, setDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch (e) {}
  }, [dark])

  return (
    <button
      onClick={() => setDark(d => !d)}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label="Toggle dark mode"
      className={`grid place-items-center transition-colors ${className}`}
    >
      <Icon name={dark ? 'sun' : 'moon'} className="w-[18px] h-[18px]" />
    </button>
  )
}
