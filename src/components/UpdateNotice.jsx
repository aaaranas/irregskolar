import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Sets up offline use, and offers new versions instead of applying them mid-task. */
export function UpdateNotice() {
  const [registration, setRegistration] = useState(null)
  const { needRefresh: [ready, setReady], updateServiceWorker } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistration(r ?? null) })

  // An installed app can stay open for days, so look for a new version whenever it comes back into view.
  useEffect(() => {
    if (!registration) return
    const check = () => { if (document.visibilityState === 'visible' && navigator.onLine) registration.update().catch(() => {}) }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [registration])

  if (!ready) return null
  return (
    <div role="status" className="no-print bg-ink text-surface px-4 sm:px-8 py-1.5 flex flex-wrap items-center gap-x-5">
      <p className="py-1.5">A new version of IrregSkolar is ready. Your marks stay as they are.</p>
      <button onClick={() => updateServiceWorker(true)} className="py-1.5 font-bold underline underline-offset-4">Update</button>
      <button onClick={() => setReady(false)} className="py-1.5 underline underline-offset-4">Later</button>
    </div>
  )
}
