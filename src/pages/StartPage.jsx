import { useState } from 'react'
import { BackupPicker } from '../components/BackupPicker'
import { Brand } from '../components/Brand'
import { ModeToggle } from '../components/ModeToggle'
import StudyPlanUpload from '../components/StudyPlanUpload'
import { useInstall } from '../hooks/useInstall'
import { useStore } from '../hooks/useStudent'
import { BUILT_IN, chooseProgram } from '../lib/store'

/** Choose a program: the first screen on a new device, and "Change program" later on. */
export default function StartPage({ onDone }) {
  const { data } = useStore()
  const [importing, setImporting] = useState(false)
  const install = useInstall()
  const returning = Boolean(data.programId)

  return (
    <div className="min-h-screen">
      <header className="bg-band"><div className="max-w-page mx-auto px-4 sm:px-8 h-14 lg:h-16 flex items-center justify-between"><Brand className="!text-xl lg:!text-2xl" /><ModeToggle /></div></header>
      <main className="max-w-page mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16">
        {importing ? (
          <div className="max-w-4xl space-y-5">
            <h1 className="title">Import a study plan</h1>
            <StudyPlanUpload onSaved={onDone} onCancel={() => setImporting(false)} />
          </div>
        ) : (
          <div className="max-w-2xl">
            <h1 className="title">What are you studying?</h1>
            <p className="mt-3 max-w-[58ch]">{returning
              ? 'Your marks in each program are kept, so you can switch back.'
              : <>Tick off what you've passed, and IrregSkolar <span className="bg-mark text-on-mark px-1">highlights</span> what you can take next and plans the terms you have left. No account needed.</>}</p>
            <ul className="mt-7 border-t border-ink">
              {[...BUILT_IN, ...data.programs].map(p => (
                <li key={p.id} className="border-b border-line">
                  <button onClick={() => { chooseProgram(p.id); onDone() }} className="w-full flex items-center justify-between gap-4 px-3 py-4 text-left hover:bg-sunken">
                    <span><strong className="block text-lg leading-snug">{p.name}</strong><span className="text-muted">{p.note ?? 'Imported by you'}</span></span>
                    <span className="shrink-0 font-bold text-ink">{p.id === data.programId ? 'Current' : returning ? 'Switch' : 'Start'}</span>
                  </button>
                </li>
              ))}
              <li className="border-b border-line">
                <button onClick={() => setImporting(true)} className="w-full flex items-center justify-between gap-4 px-3 py-4 text-left hover:bg-sunken">
                  <span><strong className="block text-lg leading-snug">Another program</strong><span className="text-muted">Import the PDF of its study plan</span></span>
                  <span className="shrink-0 font-bold text-ink">Import</span>
                </button>
              </li>
            </ul>
            <p className="mt-6">{returning ? <button onClick={onDone} className="link">Back to my checklist</button>
              : <>Used IrregSkolar on another device? <BackupPicker className="link">Open your backup</BackupPicker></>}</p>
            {!returning && install.available && <p className="mt-3">Want it on your home screen? <button onClick={install.start} className="link">Install the app</button>, ideally before you start.</p>}
            {!returning && <p className="mt-10 pt-4 border-t border-line text-muted max-w-[58ch]">What you enter stays in this browser and isn't sent anywhere. On a shared computer, use Erase everything in the menu when you're done.</p>}
          </div>
        )}
      </main>
      {install.dialog}
      <footer className="max-w-page mx-auto px-4 sm:px-8 pb-10 text-muted">
        Built by <a href="https://andre-milan-aranas.vercel.app" className="link">Andre Milan Arañas</a>
      </footer>
    </div>
  )
}
