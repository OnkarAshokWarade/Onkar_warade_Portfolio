import { useEffect, useRef } from 'react'
import { capabilities } from '../data/portfolioData'

/* "From signal to product": data enters on the left, flows through a small neural
   network, and lands in an app window that builds itself. Pure SVG, no libraries. */
const INPUTS = [{ x: 56, y: 110 }, { x: 56, y: 180 }, { x: 56, y: 250 }]
const HIDDEN_A = [{ x: 170, y: 75 }, { x: 170, y: 145 }, { x: 170, y: 215 }, { x: 170, y: 285 }]
const HIDDEN_B = [{ x: 285, y: 110 }, { x: 285, y: 180 }, { x: 285, y: 250 }]
const OUTPUT = { x: 355, y: 180 }

const edges = [
  ...INPUTS.flatMap((a) => HIDDEN_A.map((b) => [a, b])),
  ...HIDDEN_A.flatMap((a) => HIDDEN_B.map((b) => [a, b])),
  ...HIDDEN_B.map((a) => [a, OUTPUT]),
]

// Routes the travelling signals take through the network
const routes = [
  [INPUTS[0], HIDDEN_A[0], HIDDEN_B[0], OUTPUT],
  [INPUTS[1], HIDDEN_A[1], HIDDEN_B[1], OUTPUT],
  [INPUTS[2], HIDDEN_A[2], HIDDEN_B[2], OUTPUT],
  [INPUTS[1], HIDDEN_A[3], HIDDEN_B[2], OUTPUT],
  [INPUTS[0], HIDDEN_A[1], HIDDEN_B[0], OUTPUT],
].map((points) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' '))

const SIGNAL_DURATION = 3.6

function ApproachVisual() {
  const svgRef = useRef(null)

  // Run the SMIL signal animations only while the visual is on screen, and never
  // when the visitor prefers reduced motion (CSS handles the rest of the motion).
  useEffect(() => {
    const svg = svgRef.current
    if (!svg?.pauseAnimations) return undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let onScreen = false
    const sync = () => (onScreen && !reduced.matches ? svg.unpauseAnimations() : svg.pauseAnimations())
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync() })
    observer.observe(svg)
    reduced.addEventListener('change', sync)
    sync()
    return () => { observer.disconnect(); reduced.removeEventListener('change', sync) }
  }, [])

  return (
    <figure className="approach-visual">
      <svg ref={svgRef} viewBox="0 0 480 360" role="img" aria-labelledby="approach-visual-title">
        <title id="approach-visual-title">Animated diagram: data flows through a neural network and becomes a finished product.</title>
        <defs>
          <linearGradient id="av-bar" x1="0" x2="1">
            <stop offset="0" stopColor="#c77dff" />
            <stop offset="1" stopColor="#55dce7" />
          </linearGradient>
          {routes.map((d, i) => <path key={d} id={`av-route-${i}`} d={d} />)}
        </defs>

        {/* slow orbit behind the network */}
        <ellipse className="av-orbit" cx="240" cy="180" rx="210" ry="128" />
        <ellipse className="av-orbit av-orbit-inner" cx="240" cy="180" rx="150" ry="92" />

        {/* connections */}
        <g className="av-edges">
          {edges.map(([a, b]) => <line key={`${a.x}-${a.y}-${b.x}-${b.y}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)}
        </g>
        <g className="av-routes">
          {routes.map((d) => <path key={d} d={d} />)}
        </g>

        {/* travelling signals */}
        {routes.map((d, i) => (
          <g key={`signal-${d}`} className={i % 2 ? 'av-signal av-signal-violet' : 'av-signal'} opacity="0">
            <circle r="7" className="av-signal-halo" />
            <circle r="3.4" className="av-signal-core" />
            <animateMotion dur={`${SIGNAL_DURATION}s`} begin={`${(i * SIGNAL_DURATION) / routes.length}s`} repeatCount="indefinite" calcMode="linear">
              <mpath href={`#av-route-${i}`} />
            </animateMotion>
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.86;1" dur={`${SIGNAL_DURATION}s`} begin={`${(i * SIGNAL_DURATION) / routes.length}s`} repeatCount="indefinite" />
          </g>
        ))}

        {/* network nodes */}
        {[...INPUTS, ...HIDDEN_A, ...HIDDEN_B].map((n, i) => (
          <g key={`${n.x}-${n.y}`} className={n.x === 56 ? 'av-node av-node-input' : 'av-node'} style={{ '--d': `${(i % 5) * 0.55}s` }}>
            <circle className="av-node-ping" cx={n.x} cy={n.y} r="7" />
            <circle className="av-node-ring" cx={n.x} cy={n.y} r="7" />
            <circle className="av-node-core" cx={n.x} cy={n.y} r="2.6" />
          </g>
        ))}

        {/* the product: an app window that builds itself */}
        <g className="av-window">
          <rect className="av-window-frame" x="355" y="118" width="112" height="124" rx="12" />
          <line className="av-window-divider" x1="355" y1="140" x2="467" y2="140" />
          <circle cx="368" cy="129" r="3" fill="#c77dff" />
          <circle cx="379" cy="129" r="3" fill="#55dce7" />
          <circle cx="390" cy="129" r="3" fill="#8fdc57" />
          <rect className="av-bar av-bar-1" x="368" y="154" width="84" height="8" rx="4" />
          <rect className="av-bar av-bar-2" x="368" y="172" width="62" height="8" rx="4" />
          <rect className="av-bar av-bar-3" x="368" y="190" width="74" height="8" rx="4" />
          <rect className="av-bar av-bar-4" x="368" y="208" width="44" height="8" rx="4" />
          <g className="av-check">
            <circle cx="449" cy="223" r="11" />
            <path d="M444 223.5l3.4 3.4 6.4-7" />
          </g>
        </g>

        {/* column labels */}
        <g className="av-labels">
          <text x="56" y="336">INPUT</text>
          <text x="228" y="336">MODEL</text>
          <text x="411" y="336">PRODUCT</text>
        </g>
      </svg>
    </figure>
  )
}

function ApproachSection() {
  return (
    <section className="block block-approach" id="about">
      <div className="block-inner">
        <div className="approach-top">
          <header className="block-head">
            <span className="block-label">The approach</span>
            <h2>Engineering ideas into <em>intelligent experiences.</em></h2>
            <p>I combine AI/ML problem-solving with full-stack web development to create useful, scalable software that feels considered from the first interaction to the last line of code.</p>
          </header>
          <ApproachVisual />
        </div>
        <ol className="principles">
          {capabilities.map((item) => (
            <li className="principle" key={item.number}>
              <span className="principle-num" aria-hidden="true">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default ApproachSection
