import { useLayoutEffect, useState } from 'react'

/** Lines between the tiles of a traced subject. `links` are { from, to, direct } subject ids; `board` is the tiles' container. */
export function Connections({ board, links }) {
  const [paths, setPaths] = useState([])

  useLayoutEffect(() => {
    const node = board.current
    function measure() {
      const origin = node.getBoundingClientRect()
      const box = new Map([...node.querySelectorAll('[data-tile]')].map(tile => [tile.dataset.tile, tile.getBoundingClientRect()]))
      // The plan leaves out finished subjects, so a link can have an end that isn't on the board.
      setPaths(links.filter(l => box.has(l.from) && box.has(l.to)).map(({ from, to, direct }) => {
        const a = box.get(from), b = box.get(to)
        const x1 = a.right - origin.left, y1 = a.top + a.height / 2 - origin.top
        const x2 = b.left - origin.left, y2 = b.top + b.height / 2 - origin.top
        const bend = Math.max(18, Math.abs(x2 - x1) / 2)
        return { key: `${from}>${to}`, direct, d: `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}` }
      }))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(node)
    return () => watch.disconnect()
  }, [board, links])

  return (
    <svg aria-hidden="true" data-connections className="absolute inset-0 z-10 h-full w-full overflow-visible pointer-events-none">
      {paths.map(p => <path key={p.key} d={p.d} fill="none" stroke="rgb(var(--ink))" strokeWidth={p.direct ? 3 : 1.5} strokeOpacity={p.direct ? 1 : 0.6} />)}
    </svg>
  )
}
