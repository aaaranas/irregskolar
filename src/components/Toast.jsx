import { createContext, useContext, useState, useCallback, useRef } from 'react'

const ToastContext = createContext(() => {})

/** useToast()(message, type?) — type: 'success' | 'error' | 'info' */
export const useToast = () => useContext(ToastContext)

const TYPES = {
  success: { icon: '✓', ring: 'border-l-brand-500', iconBg: 'bg-brand-100 text-brand-700' },
  error:   { icon: '!', ring: 'border-l-red-500',   iconBg: 'bg-red-100 text-red-700' },
  info:    { icon: 'i', ring: 'border-l-blue-500',  iconBg: 'bg-blue-100 text-blue-700' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), [])

  const toast = useCallback((message, type = 'success') => {
    const id = ++idRef.current
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => dismiss(id), 3200)
  }, [dismiss])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[min(20rem,calc(100vw-2rem))]">
        {toasts.map(t => {
          const cfg = TYPES[t.type] || TYPES.info
          return (
            <button
              key={t.id}
              onClick={() => dismiss(t.id)}
              className={`group text-left flex items-center gap-3 bg-white dark:bg-slate-800 rounded-xl shadow-card-hover
                          border border-slate-100 dark:border-white/10 border-l-4 ${cfg.ring} px-4 py-3 animate-fade-in-up`}
            >
              <span className={`shrink-0 w-6 h-6 rounded-full grid place-items-center text-xs font-bold ${cfg.iconBg}`}>
                {cfg.icon}
              </span>
              <span className="text-sm text-slate-700 dark:text-slate-200 flex-1">{t.message}</span>
              <span className="text-slate-300 group-hover:text-slate-600 dark:hover:text-slate-300 text-xs">✕</span>
            </button>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
