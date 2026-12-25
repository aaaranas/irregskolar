import { motion } from 'motion/react'
import { Jeepney } from './Jeepney'

const REGULAR = 'M60 300 H640'
const YOURS = 'M60 300 V214 Q60 190 84 190 H176 Q200 190 200 166 V104 Q200 80 224 80 H316 Q340 80 340 104 V216 Q340 240 364 240 H446 Q470 240 470 216 V154 Q470 130 494 130 H616 Q640 130 640 154 V300'
const STOPS = [
  { x: 130, y: 190, label: 'Shifted in', dy: -20 },
  { x: 270, y: 80, label: 'Retook MATH 53', dy: -20 },
  { x: 405, y: 240, label: 'Took a leave', dy: 36 },
  { x: 555, y: 130, label: 'Back on track', dy: -20 },
]

/** Two routes to the same terminal: the straight one, and yours. */
function RouteDiagram() {
  return (
    <svg viewBox="0 0 700 350" className="w-full" role="img"
      aria-label="Two routes from first year to graduation: a straight dashed line, and a longer winding line with stops that ends at the same place.">
      <path d={REGULAR} fill="none" stroke="#7f8fe8" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
      <motion.path d={YOURS} fill="none" stroke="#ffc71f" strokeWidth="14" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.6, ease: [0.5, 0, 0.2, 1], delay: 0.2 }} />
      {STOPS.map((s, i) => (
        <motion.g key={s.label} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }}
          style={{ transformBox: 'view-box', transformOrigin: `${s.x}px ${s.y}px` }}
          transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.75 + i * 0.5 }}>
          <circle cx={s.x} cy={s.y} r="10" fill="#f6f8fa" stroke="#141a3a" strokeWidth="5" />
          <text x={s.x} y={s.y + s.dy} textAnchor="middle" fontSize="19" fontWeight="600" fill="#f6f8fa">{s.label}</text>
        </motion.g>
      ))}
      <circle cx="60" cy="300" r="14" fill="#f6f8fa" stroke="#141a3a" strokeWidth="6" />
      <text x="60" y="340" textAnchor="middle" fontSize="19" fontWeight="600" fill="#f6f8fa">Year 1</text>
      <motion.g initial={{ scale: 0.8 }} animate={{ scale: [0.8, 1.12, 1] }} style={{ transformBox: 'view-box', transformOrigin: '640px 300px' }} transition={{ delay: 2.6, duration: 0.5 }}>
        <rect x="590" y="280" width="100" height="42" rx="6" fill="#c8221a" stroke="#f6f8fa" strokeWidth="4" />
        <text x="640" y="309" textAnchor="middle" fontFamily="Bungee" fontSize="22" fill="#fff">GRAD</text>
      </motion.g>
    </svg>
  )
}

export function RoutePoster() {
  return (
    <section className="on-night relative overflow-hidden bg-night text-[#f6f8fa] flex flex-col">
      <div className="px-6 pt-8 sm:px-12 lg:pt-14 max-w-3xl w-full">
        <h2 className="font-sign text-3xl sm:text-4xl xl:text-5xl leading-[1.08]">The long way still gets there</h2>
        <p className="mt-4 text-lg max-w-[46ch] text-[#d5dcff]">
          Tick off what you've passed. IrregSkolar works out what you can enroll in next and how many terms are left.
        </p>
      </div>
      <div className="hidden lg:flex flex-1 items-center px-12 py-4"><div className="w-full max-w-3xl"><RouteDiagram /></div></div>
      <div className="relative mt-6 lg:mt-0">
        <motion.div initial={{ x: '-110%' }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 26, damping: 12, delay: 0.1 }}
          className="relative z-10 w-52 sm:w-64 ml-6 sm:ml-12 -mb-3">
          <Jeepney board="LAHUG" />
        </motion.div>
        <div className="bg-[#141a3a] pt-8 pb-5 px-6 sm:px-12 relative">
          <motion.div aria-hidden="true" className="absolute left-0 top-4 h-1 w-[calc(100%+120px)]"
            animate={{ x: [0, -120] }} transition={{ repeat: Infinity, ease: 'linear', duration: 0.9 }}
            style={{ background: 'repeating-linear-gradient(90deg, #ffc71f 0 60px, transparent 60px 120px)' }} />
          <p className="text-[#d5dcff]"><strong className="text-white">Hinay-hinay, basta kanunay.</strong> Slow, as long as it's steady.</p>
        </div>
      </div>
    </section>
  )
}
