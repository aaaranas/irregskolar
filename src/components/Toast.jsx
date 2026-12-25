import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { StatusMark } from './StatusMark'

const ToastContext = createContext(() => {})

/** useToast()(message, type?), type: 'success' | 'error' */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)
  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), [])
  const toast = useCallback((message, type = 'success') => {
    const id = ++idRef.current
    setToasts(t => [...t.slice(-2), { id, message, type }])
    setTimeout(() => dismiss(id), type === 'error' ? 7000 : 4500)
  }, [dismiss])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" className="no-print fixed z-[70] bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 flex flex-col gap-2 w-[min(28rem,calc(100vw-2rem))]">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.button layout key={t.id} onClick={() => dismiss(t.id)} title="Dismiss"
              initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }}
              className="text-left flex items-start gap-3 bg-ink text-surface rounded-sheet px-4 py-3">
              <StatusMark status={t.type === 'error' ? 'failed' : 'passed'} className="mt-0.5" />
              <span className="flex-1 leading-snug">{t.message}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
