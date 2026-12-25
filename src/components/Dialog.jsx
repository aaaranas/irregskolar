import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'

/**
 * Modal shell: focus moves in, stays in, and returns when it closes. Escape and the backdrop close it.
 * `side="sheet"` slides from the right on wide screens and from the bottom on phones.
 */
export function Dialog({ label, onClose, side = 'sheet', children }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const opener = document.activeElement
    const node = ref.current
    ;(node.querySelector('[data-autofocus]') ?? node).focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close.current() }
      if (e.key !== 'Tab') return
      const items = [...node.querySelectorAll('button:not(:disabled), input, select, a[href]')]
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      opener?.focus?.({ preventScroll: true })
    }
  }, [])

  const wide = window.matchMedia('(min-width: 640px)').matches
  const sheet = side === 'sheet'
  const away = !sheet ? { opacity: 0, y: -16 } : wide ? { x: '100%' } : { y: '100%' }
  return (
    <div className="fixed inset-0 z-50">
      <motion.div className="absolute inset-0 bg-[#0c102a]/60" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
        initial={away} animate={{ x: 0, y: 0, opacity: 1 }} exit={away} transition={{ type: 'spring', stiffness: 380, damping: 38 }}
        className={`absolute bg-surface overflow-y-auto outline-none ${sheet
          ? 'inset-x-0 bottom-0 max-h-[88vh] rounded-t-board sm:rounded-none sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[27rem] sm:max-h-none'
          : 'left-1/2 -ml-[min(18rem,calc(50vw-1rem))] top-[10vh] w-[min(36rem,calc(100vw-2rem))] max-h-[75vh] rounded-board'}`}>
        {children}
      </motion.div>
    </div>
  )
}
