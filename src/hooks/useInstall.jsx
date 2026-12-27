import { useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'motion/react'
import { Dialog } from '../components/Dialog'
import { useBackup } from './useBackup'
import { useStore } from './useStudent'
import { askToInstall, installMethod, subscribeInstall } from '../lib/install'

function IosSteps({ onClose }) {
  const { data } = useStore()
  const backup = useBackup()
  return (
    <Dialog label="Install on this device" side="center" onClose={onClose}>
      <div className="p-6 space-y-4">
        <h2 className="title">Install on this device</h2>
        {data.programId && (
          <p className="bg-band p-4"><strong>Bring your marks with you.</strong> The installed app starts empty, because it keeps its own storage.{' '}
            <button data-autofocus onClick={backup.save} className="link">Save a backup</button> first, then open it in the app.</p>
        )}
        <ol className="list-decimal pl-6 space-y-2">
          <li>Open your browser's Share menu.</li>
          <li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
          <li>Open IrregSkolar from your home screen{data.programId ? <> and choose <strong>Open your backup</strong></> : ''}.</li>
        </ol>
        <button onClick={onClose} className="btn-main">Got it</button>
      </div>
    </Dialog>
  )
}

/**
 * Installs the app, or explains how on iPhone and iPad. `available` is false where it can't be installed.
 * Render `dialog` somewhere that stays on screen after the button is gone.
 */
export function useInstall() {
  const method = useSyncExternalStore(subscribeInstall, installMethod)
  const [explaining, setExplaining] = useState(false)
  return {
    available: method !== null,
    start: () => (method === 'ios' ? setExplaining(true) : askToInstall()),
    dialog: createPortal(<AnimatePresence>{explaining && <IosSteps onClose={() => setExplaining(false)} />}</AnimatePresence>, document.body),
  }
}
