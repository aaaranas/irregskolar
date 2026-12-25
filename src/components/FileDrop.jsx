import { useRef, useState } from 'react'
import { Icon } from './Icon'
import { readFileText } from '../lib/gradeFileParser'

/** Pick or drop a grades file. `parse` turns its text into rows; `onRows` receives them. */
export function FileDrop({ columns, example, parse, onRows }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null) // { ok, text }

  async function handle(file) {
    if (!file) return
    setBusy(true); setResult(null)
    try {
      const rows = parse(await readFileText(file))
      if (!rows.length) throw new Error(`No rows found in ${file.name}. It needs columns for ${columns}.`)
      onRows(rows)
      setResult({ ok: true, text: `Read ${rows.length} row${rows.length !== 1 ? 's' : ''} from ${file.name}. Check them, then calculate.` })
    } catch (err) {
      setResult({ ok: false, text: err.message || 'That file could not be read.' })
    } finally { setBusy(false) }
  }

  return (
    <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files?.[0]) }}
      className={`rounded-board border-2 border-dashed p-4 transition-colors ${over ? 'border-route bg-route/10' : 'border-muted/50'}`}>
      <input ref={input} type="file" hidden data-testid="grades-file" accept=".csv,.tsv,.txt,.pdf" onChange={e => { handle(e.target.files?.[0]); e.target.value = '' }} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button onClick={() => input.current.click()} disabled={busy} className="btn-plain"><Icon name="upload" className="w-4 h-4" /> {busy ? 'Reading…' : 'Upload grades'}</button>
        <p className="flex-1 min-w-[14rem] text-muted leading-snug">CSV, text or PDF with columns for {columns}. For example: <span className="text-ink">{example}</span></p>
      </div>
      {result && <p role={result.ok ? 'status' : 'alert'} className={`mt-3 font-bold ${result.ok ? 'text-passed' : 'text-failed'}`}>{result.text}</p>}
    </div>
  )
}
