import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'

const ToastContext = createContext(() => {})

/** useToast()(message, { error?, undo? }). One message at a time: a new one replaces the last. */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null)
  const timer = useRef(0)

  const toast = useCallback((text, { error = false, undo } = {}) => {
    clearTimeout(timer.current)
    setMessage({ text, error, undo })
    timer.current = setTimeout(() => setMessage(null), error || undo ? 8000 : 4000)
  }, [])
  const close = () => { clearTimeout(timer.current); setMessage(null) }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div role="status" className="toast no-print pointer-events-none fixed z-[70] bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6 inset-x-4 flex justify-center">
        <AnimatePresence>
          {message && (
            <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}
              className="pointer-events-auto flex items-center gap-5 max-w-xl bg-ink text-surface rounded pl-4 pr-2 py-1.5">
              <p className="py-1.5 leading-snug">{message.error && <strong>Problem: </strong>}{message.text}</p>
              <button onClick={() => { message.undo?.(); close() }} className="px-3 py-2 font-bold underline underline-offset-4">{message.undo ? 'Undo' : 'Close'}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
