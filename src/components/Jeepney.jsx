import { motion, useReducedMotion } from 'motion/react'

function Wheel({ cx, moving }) {
  return (
    <g>
      <circle cx={cx} cy="121" r="20" fill="#10142e" />
      <motion.g animate={moving ? { rotate: 360 } : { rotate: 0 }}
        transition={moving ? { repeat: Infinity, ease: 'linear', duration: 0.9 } : { duration: 0 }}>
        <circle cx={cx} cy="121" r="11" fill="#cdd5dd" />
        {[0, 72, 144, 216, 288].map(a => (
          <circle key={a} cx={cx} cy="114.5" r="2.1" fill="#10142e" transform={`rotate(${a} ${cx} 121)`} />
        ))}
        <circle cx={cx} cy="121" r="3" fill="#c8221a" />
      </motion.g>
    </g>
  )
}

/** A Cebu jeepney, side on, driving right. `sign` is painted on the panel, `board` on the roof. */
export function Jeepney({ sign = 'IRREG', board = 'GRAD', moving = true, className = '' }) {
  const go = moving && !useReducedMotion()
  return (
    <svg viewBox="0 0 330 144" className={className} aria-hidden="true">
      <motion.g animate={go ? { y: [0, -1.8, 0, -0.8, 0] } : { y: 0 }}
        transition={go ? { repeat: Infinity, duration: 0.75, ease: 'easeInOut' } : { duration: 0 }}>
        {/* roof rack and route board */}
        <path d="M22 26V17H150v9M54 17v9M86 17v9M118 17v9" fill="none" stroke="#8f9baa" strokeWidth="3" />
        <rect x="164" y="1" width="82" height="25" rx="3" fill="#ffc71f" stroke="#141a3a" strokeWidth="3" />
        <text x="205" y="20" textAnchor="middle" fontFamily="Bungee" fontSize="16" fill="#141a3a">{board}</text>
        {/* cabin */}
        <path d="M12 34H238L252 74V118H12Z" fill="#141a3a" />
        {/* passengers */}
        {[40, 78, 116, 154].map((x, i) => (
          <g key={x} fill={['#ffc71f', '#e9eef2', '#e2574c', '#7f96ff'][i]}>
            <circle cx={x} cy="56" r="7" /><path d={`M${x - 11} 78a11 13 0 0 1 22 0Z`} />
          </g>
        ))}
        {[28, 62, 98, 134, 172].map(x => <rect key={x} x={x - 3} y="34" width="5" height="44" fill="#e9eef2" />)}
        <path d="M184 40H232L242 72H184Z" fill="#a9c8e8" />
        <path d="M206 40h11l10 32h-11Z" fill="#d6e6f5" />
        <rect x="6" y="25" width="242" height="11" rx="5" fill="#e9eef2" />
        <rect x="6" y="32" width="242" height="4" fill="#c8221a" />
        {/* steel side panel */}
        <path d="M10 76H252V120H10Z" fill="#dfe6ec" />
        <path d="M10 76H252V83H10Z" fill="#ffc71f" />
        <path d="M10 110H252V120H10Z" fill="#c8221a" />
        <path d="M10 104H252V108H10Z" fill="#2236b8" />
        <text x="170" y="101" textAnchor="middle" fontFamily="Bungee" fontSize={sign.length > 8 ? 14 : 18} letterSpacing="1.5" fill="#2236b8">{sign}</text>
        {/* hood */}
        <path d="M250 72 296 78Q310 80 310 94V120H250Z" fill="#dfe6ec" />
        <path d="M256 82 298 86" stroke="#2236b8" strokeWidth="4" strokeLinecap="round" />
        <path d="M262 94H290M262 101H290" stroke="#8f9baa" strokeWidth="3" strokeLinecap="round" />
        <circle cx="306" cy="97" r="7" fill="#fff3c4" stroke="#8f9baa" strokeWidth="3" />
        <path d="M250 112H316V121H250Z" fill="#c8221a" />
        <rect x="308" y="109" width="16" height="11" rx="3" fill="#8f9baa" />
        <rect x="2" y="110" width="12" height="10" rx="3" fill="#8f9baa" />
        <path d="M44 121a24 24 0 0 1 48 0ZM248 121a24 24 0 0 1 48 0Z" fill="#141a3a" />
      </motion.g>
      <Wheel cx={68} moving={go} />
      <Wheel cx={272} moving={go} />
    </svg>
  )
}

/** Full-page loading state. */
export function JeepLoader({ children }) {
  return (
    <div className="min-h-screen grid place-content-center justify-items-center gap-5 p-6" role="status">
      <div className="w-52">
        <Jeepney />
        <div className="h-1 overflow-hidden -mt-px">
          <motion.div className="h-full w-[200%]" animate={{ x: ['0%', '-50%'] }} transition={{ repeat: Infinity, ease: 'linear', duration: 0.8 }}
            style={{ background: 'repeating-linear-gradient(90deg, rgb(var(--muted)) 0 26px, transparent 26px 52px)' }} />
        </div>
      </div>
      <p className="text-muted">{children}</p>
    </div>
  )
}
