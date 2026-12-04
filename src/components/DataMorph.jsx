import { useEffect, useRef } from 'react'

/* 600 particles reshape in 3D: raw data → neural network → product → code.
   Plain canvas with its own tiny projection, no libraries. */
const N = 600
const HOLD = 3.4
const VIOLET = '199,125,255'
const CYAN = '85,220,231'
const GREEN = '143,220,87'

const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
const jit = (i, k, amount) => (rnd(i, k) - 0.5) * amount
const along = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]

// scatter particle i along one of the line segments of a drawing
const stroke = (i, segments) => {
  const [a, b] = segments[i % segments.length]
  const p = along(a, b, rnd(i, 9))
  return [p[0] + jit(i, 1, 0.04), p[1] + jit(i, 2, 0.04), jit(i, 3, 0.16)]
}

const cloud = (i) => {
  const u = rnd(i, 4) * 2 - 1
  const a = rnd(i, 5) * Math.PI * 2
  const r = 0.5 + rnd(i, 6) * 0.65
  const q = Math.sqrt(1 - u * u)
  return [Math.cos(a) * q * r * 1.3, u * r * 0.9, Math.sin(a) * q * r]
}

const columns = [[-1.1, 3], [-0.37, 5], [0.37, 5], [1.1, 2]]
const layers = columns.map(([x, count]) => Array.from({ length: count }, (_, j) => [x, (j - (count - 1) / 2) * 0.38, 0]))
const neurons = layers.flat()
const network = (i) => {
  if (i < N * 0.6) {
    const n = neurons[i % neurons.length]
    return [n[0] + jit(i, 1, 0.13), n[1] + jit(i, 2, 0.13), jit(i, 3, 0.13)]
  }
  const c = Math.floor(rnd(i, 7) * 3)
  const from = layers[c][Math.floor(rnd(i, 8) * layers[c].length)]
  const to = layers[c + 1][Math.floor(rnd(i, 10) * layers[c + 1].length)]
  const p = along(from, to, rnd(i, 11))
  return [p[0], p[1], 0]
}

const appSegments = [
  [[-1.15, -0.78], [1.15, -0.78]], [[1.15, -0.78], [1.15, 0.78]], [[1.15, 0.78], [-1.15, 0.78]], [[-1.15, 0.78], [-1.15, -0.78]],
  [[-1.15, -0.48], [1.15, -0.48]], [[-0.9, -0.2], [0.15, -0.2]], [[-0.9, 0.08], [-0.1, 0.08]], [[-0.9, 0.36], [0.05, 0.36]],
  [[0.42, -0.22], [0.9, -0.22]], [[0.9, -0.22], [0.9, 0.5]], [[0.9, 0.5], [0.42, 0.5]], [[0.42, 0.5], [0.42, -0.22]],
]
const codeSegments = [
  [[-0.55, -0.62], [-1.2, 0]], [[-1.2, 0], [-0.55, 0.62]], [[0.55, -0.62], [1.2, 0]], [[1.2, 0], [0.55, 0.62]], [[0.25, -0.75], [-0.25, 0.75]],
]

const points = (fn) => Array.from({ length: N }, (_, i) => fn(i))
const shapes = [
  { name: 'RAW DATA', color: CYAN, pts: points(cloud) },
  { name: 'AI / ML MODEL', color: VIOLET, pts: points(network) },
  { name: 'PRODUCT', color: GREEN, pts: points((i) => stroke(i, appSegments)) },
  { name: 'CLEAN CODE', color: CYAN, pts: points((i) => stroke(i, codeSegments)) },
]

function mount(canvas) {
  const ctx = canvas.getContext('2d')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const STILL_TIME = HOLD + 2.4 // a settled frame of the neural network
  let width = 0
  let height = 0
  let frameId = 0
  let onScreen = false
  let last = 0
  let time = 0
  let dragX = 0
  let dragY = 0
  let grab = null

  const draw = () => {
    if (!width || !height) return
    const t = reduced.matches ? STILL_TIME : time
    const step = Math.floor(t / HOLD) % shapes.length
    const from = shapes[(step + shapes.length - 1) % shapes.length]
    const to = shapes[step]
    const k = (t % HOLD) / HOLD
    const yaw = Math.sin(t * 0.6) * 0.5 + dragX
    const pitch = -0.12 + dragY
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
    const unit = Math.min(width / 3.1, height / 2.5)

    ctx.clearRect(0, 0, width, height)
    for (let i = 0; i < N; i++) {
      // each particle starts a little later than the last, then eases into place
      let m = Math.min(1, Math.max(0, (k - rnd(i, 12) * 0.12) / 0.38))
      m = m * m * (3 - 2 * m)
      const a = from.pts[i]
      const b = to.pts[i]
      const swirl = Math.sin(m * Math.PI) * 0.35
      const px = a[0] + (b[0] - a[0]) * m + Math.sin(i) * swirl
      const py = a[1] + (b[1] - a[1]) * m + Math.cos(i * 1.7) * swirl * 0.6
      const pz = a[2] + (b[2] - a[2]) * m + Math.cos(i) * swirl
      const x = px * cy - pz * sy
      const z0 = px * sy + pz * cy
      const y = py * cp - z0 * sp
      const s = 4 / (4 + py * sp + z0 * cp)
      const alpha = 0.45 + 0.5 * Math.max(0, Math.min(1, (s - 0.8) * 2.5))
      ctx.fillStyle = `rgba(${i % 5 === 0 ? VIOLET : m > 0.5 ? to.color : from.color},${alpha})`
      ctx.beginPath()
      ctx.arc(width / 2 + x * unit * s, height / 2 - 8 + y * unit * s, 1.9 * s, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = `rgba(${to.color},${Math.min(1, k * 4)})`
    ctx.font = '600 12px "JetBrains Mono Variable", ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.fillText(to.name, width / 2, height - 14)
  }

  const frame = (now) => {
    time += Math.min((now - (last || now)) / 1000, 0.05)
    last = now
    draw()
    frameId = window.requestAnimationFrame(frame)
  }
  // animate only while on screen and when motion is welcome
  const sync = () => {
    window.cancelAnimationFrame(frameId)
    last = 0
    if (onScreen && !reduced.matches) frameId = window.requestAnimationFrame(frame)
    else draw()
  }
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    draw()
  }
  const onDown = (event) => {
    grab = [event.clientX - dragX * 160, event.clientY - dragY * 160]
    canvas.setPointerCapture(event.pointerId)
  }
  const onMove = (event) => {
    if (!grab) return
    dragX = (event.clientX - grab[0]) / 160
    dragY = Math.max(-0.7, Math.min(0.7, (event.clientY - grab[1]) / 160))
    if (reduced.matches) draw()
  }
  const onUp = () => { grab = null }

  const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync() })
  const sizing = new ResizeObserver(resize)
  visibility.observe(canvas)
  sizing.observe(canvas)
  reduced.addEventListener('change', sync)
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)

  return () => {
    window.cancelAnimationFrame(frameId)
    visibility.disconnect()
    sizing.disconnect()
    reduced.removeEventListener('change', sync)
    canvas.removeEventListener('pointerdown', onDown)
    canvas.removeEventListener('pointermove', onMove)
    canvas.removeEventListener('pointerup', onUp)
    canvas.removeEventListener('pointercancel', onUp)
  }
}

function DataMorph() {
  const canvasRef = useRef(null)
  useEffect(() => mount(canvasRef.current), [])

  return (
    <figure className="approach-visual">
      <canvas ref={canvasRef} role="img" aria-label="3D particles reshaping from raw data into a neural network, a product screen and code." />
    </figure>
  )
}

export default DataMorph
