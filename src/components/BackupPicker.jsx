import { useRef } from 'react'
import { useBackup } from '../hooks/useBackup'

/** A button that opens a backup file. */
export function BackupPicker({ className, children, onPicked }) {
  const input = useRef(null)
  const { open } = useBackup()
  return (
    <>
      <input ref={input} type="file" hidden data-testid="backup-file" accept=".json,application/json"
        onChange={async e => { const file = e.target.files?.[0]; e.target.value = ''; await open(file); onPicked?.() }} />
      <button type="button" className={className} onClick={() => input.current.click()}>{children}</button>
    </>
  )
}
