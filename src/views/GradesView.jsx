import { useState } from 'react'
import { motion } from 'motion/react'
import { GwaCalculator } from '../components/GwaCalculator'
import { GradeCalculator } from '../components/GradeCalculator'

const TABS = [['gwa', 'GWA'], ['subject', 'One subject']]

export function GradesView() {
  const [tab, setTab] = useState('gwa')
  return (
    <div>
      <h1 className="title">Grades</h1>
      <div className="flex gap-6 border-b border-line mt-4 mb-7" role="group" aria-label="Calculator">
        {TABS.map(([key, label]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)} className={`relative py-3 font-bold ${tab === key ? '' : 'text-muted hover:text-ink'}`}>
            {label}{tab === key && <motion.span layoutId="calc-tab" className="absolute inset-x-0 -bottom-px h-1 bg-route" />}
          </button>
        ))}
      </div>
      <div hidden={tab !== 'gwa'}><GwaCalculator /></div>
      <div hidden={tab !== 'subject'}><GradeCalculator /></div>
    </div>
  )
}
