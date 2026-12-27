import { useState } from 'react'
import StartPage from './pages/StartPage'
import Dashboard from './pages/Dashboard'
import { UpdateNotice } from './components/UpdateNotice'
import { useStore } from './hooks/useStudent'
import { downloadBackup } from './lib/store'

export default function App() {
  const { data, saved } = useStore()
  const [choosing, setChoosing] = useState(false)

  function finishChoosing() {
    setChoosing(false)
    window.history.replaceState(null, '', '#checklist')
    window.scrollTo(0, 0)
    // Ask the browser not to clear this site's data when space runs low.
    navigator.storage?.persist?.().catch(() => {})
  }

  return (
    <>
      <UpdateNotice />
      {!saved && (
        <p role="alert" className="no-print bg-failed text-surface px-4 sm:px-8 py-2.5">
          <strong>This browser isn't saving your changes.</strong> Storage is full or blocked, often by private browsing.{' '}
          <button onClick={downloadBackup} className="font-bold underline underline-offset-4">Save a backup</button> before you close this tab.
        </p>
      )}
      {!data.programId || choosing
        ? <StartPage onDone={finishChoosing} />
        : <Dashboard key={data.programId} onChangeProgram={() => { setChoosing(true); window.scrollTo(0, 0) }} />}
    </>
  )
}
