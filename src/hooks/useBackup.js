import { useToast } from '../components/Toast'
import { downloadBackup, eraseAll, getState, readBackup, replaceAll } from '../lib/store'

/** Save, open and erase the student's data, with messages and Undo. */
export function useBackup() {
  const toast = useToast()

  /** Replace everything, offering a way back when there was something to lose. */
  function swap(change, text) {
    const before = getState().data
    change()
    toast(text, before.programId ? { undo: () => replaceAll(before) } : undefined)
  }
  return {
    async save() { if (await downloadBackup()) toast('Backup saved. Open it in IrregSkolar on any device.') },
    async open(file) {
      if (!file) return
      try {
        const data = await readBackup(file)
        swap(() => replaceAll(data), `Opened ${file.name}.`)
      } catch (err) { toast(err.message, { error: true }) }
    },
    erase() { swap(eraseAll, 'Everything erased from this browser.') },
  }
}
