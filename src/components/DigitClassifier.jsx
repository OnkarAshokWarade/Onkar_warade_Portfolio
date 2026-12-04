import { useEffect, useRef } from 'react'

/* Hero card: a handwritten digit is drawn pixel by pixel, the signal runs through a small
   neural network, and the output bars settle on the prediction. Pure SVG + CSS classes;
   the sequence runs only while the card is on screen. */
const DIGITS = {
  7: ['########', '......##', '.....##.', '....##..', '...##...', '..##....', '..##....', '..##....'],
  3: ['.######.', '##....##', '......##', '..#####.', '......##', '......##', '##....##', '.######.'],
  0: ['.######.', '##....##', '##...###', '##..#.##', '##.#..##', '###...##', '##....##', '.######.'],
  9: ['.######.', '##....##', '##....##', '.#######', '......##', '......##', '##....##', '.######.'],
  2: ['.######.', '##....##', '......##', '.....##.', '...##...', '.##.....', '##......', '########'],
}
// Reads the phone number one digit at a time; confidence varies a little per read
const NUMBER = '9322070390'
const SEQUENCE = NUMBER.split('').map(Number)
const CONFIDENCE = [97.3, 96.2, 98.8, 98.1, 99.1, 98.4, 98.7, 96.9, 97.6, 99.3]

const PIXELS = Array.from({ length: 64 }, (_, i) => ({ x: 4 + (i % 8) * 13, y: 14 + Math.floor(i / 8) * 13 }))
const LAYERS = [[150, 5], [196, 5], [242, 4]].map(([x, n]) => Array.from({ length: n }, (_, i) => ({ x, y: 20 + (i + 0.5) * (104 / n) })))
const INPUT_TAPS = [{ x: 110, y: 30 }, { x: 110, y: 66 }, { x: 110, y: 102 }]
const EDGES = [
  ...LAYERS[0].flatMap((b) => INPUT_TAPS.map((a) => ({ a, b, layer: 0 }))),
  ...LAYERS[0].flatMap((a) => LAYERS[1].map((b) => ({ a, b, layer: 1 }))),
  ...LAYERS[1].flatMap((a) => LAYERS[2].map((b) => ({ a, b, layer: 2 }))),
]
const ROW = 13

function DigitClassifier() {
  const cardRef = useRef(null)
  const predRef = useRef(null)
  const statusRef = useRef(null)

  useEffect(() => {
    const card = cardRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pixels = [...card.querySelectorAll('.dc-px')]
    const edges = [...card.querySelectorAll('.dc-edge')]
    const nodes = [...card.querySelectorAll('.dc-node')]
    const bars = [...card.querySelectorAll('.dc-bar')]
    const labels = [...card.querySelectorAll('.dc-lbl')]
    let alive = true
    let onScreen = false
    let wake = null

    // sleep that also waits while the card is off screen
    const sleep = (ms) => new Promise((resolve) => {
      window.setTimeout(function check() {
        if (!alive) return
        if (onScreen) resolve()
        else wake = () => { wake = null; resolve() }
      }, ms)
    })
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen && wake) wake()
    })
    observer.observe(card)

    const showResult = (digit, index) => {
      const p = CONFIDENCE[index]
      const rest = 100 - p
      bars.forEach((bar, i) => {
        const share = i === digit ? p : rest * (i === (digit + 1) % 10 ? 0.45 : 0.55 / 8)
        bar.style.transform = `scaleX(${Math.max(0.02, share / 100)})`
        bar.classList.toggle('win', i === digit)
        labels[i].classList.toggle('win', i === digit)
      })
      predRef.current.textContent = `${digit}  ·  ${p}% confident`
      predRef.current.className = 'dc-good'
      statusRef.current.textContent = NUMBER.slice(0, index + 1)
    }

    const classify = async (digit, index) => {
      pixels.forEach((p) => p.classList.remove('on'))
      nodes.forEach((n) => n.classList.remove('on'))
      edges.forEach((e) => e.classList.remove('on'))
      bars.forEach((b, i) => { b.style.transform = 'scaleX(0)'; b.classList.remove('win'); labels[i].classList.remove('win') })
      predRef.current.textContent = '…'
      predRef.current.className = 'dc-wait'
      statusRef.current.textContent = index ? NUMBER.slice(0, index) : 'READING'
      const map = DIGITS[digit]
      for (let i = 0; i < 64 && alive; i++) {
        if (map[Math.floor(i / 8)][i % 8] === '#') { pixels[i].classList.add('on'); await sleep(22) }
      }
      await sleep(200)
      for (let layer = 0; layer < 3 && alive; layer++) {
        edges.forEach((e) => { if (+e.dataset.layer === layer) e.classList.add('on') })
        nodes.forEach((n) => { if (+n.dataset.layer === layer) n.classList.add('on') })
        await sleep(260)
      }
      showResult(digit, index)
      await sleep(index === SEQUENCE.length - 1 ? 3200 : 1500)
    }

    if (reduced) {
      // a finished, still frame: the whole number read, ending on its last digit
      const lastIndex = SEQUENCE.length - 1
      DIGITS[SEQUENCE[lastIndex]].join('').split('').forEach((c, i) => pixels[i].classList.toggle('on', c === '#'))
      nodes.forEach((n) => n.classList.add('on'))
      edges.forEach((e) => e.classList.add('on'))
      showResult(SEQUENCE[lastIndex], lastIndex)
    } else {
      ;(async () => {
        while (alive) for (let i = 0; i < SEQUENCE.length && alive; i++) await classify(SEQUENCE[i], i)
      })()
    }

    return () => { alive = false; observer.disconnect() }
  }, [])

  return (
    <div ref={cardRef} className="hero-code-animation dc-card" role="img" aria-label="A neural network reading the phone number 9322070390 one handwritten digit at a time">
      <div className="code-animation-bar"><i /><i /><i /><span>predict.py</span><strong ref={statusRef}>READING</strong></div>
      <div className="dc-body">
        <svg viewBox="0 0 336 146" aria-hidden="true">
          <text className="dc-cap" x="4" y="8">INPUT</text>
          {PIXELS.map((p) => <rect key={`${p.x}-${p.y}`} className="dc-px" x={p.x} y={p.y} width="11" height="11" rx="2" />)}
          <text className="dc-cap" x="150" y="8">HIDDEN LAYERS</text>
          {EDGES.map((e) => <line key={`${e.a.x}-${e.a.y}-${e.b.x}-${e.b.y}`} className="dc-edge" data-layer={e.layer} x1={e.a.x} y1={e.a.y} x2={e.b.x} y2={e.b.y} />)}
          {LAYERS.map((layer, l) => layer.map((n) => <circle key={`${n.x}-${n.y}`} className="dc-node" data-layer={l} cx={n.x} cy={n.y} r="5" />))}
          {Array.from({ length: 10 }, (_, d) => (
            <g key={d}>
              <text className="dc-lbl" x="266" y={12 + d * ROW + 8}>{d}</text>
              <rect className="dc-track" x="276" y={12 + d * ROW} width="56" height="9" rx="2" />
              <rect className="dc-bar" x="276" y={12 + d * ROW} width="56" height="9" rx="2" />
            </g>
          ))}
        </svg>
        <p className="dc-row"><span className="dc-muted">prediction</span> <span ref={predRef} className="dc-wait">…</span></p>
      </div>
    </div>
  )
}

export default DigitClassifier
