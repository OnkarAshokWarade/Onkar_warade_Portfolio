import { useEffect, useRef } from 'react'
import { dot, label, line, mountScene, rgba, rnd, text } from '../lib/scene3d'
import { technologies, technologyCategories } from '../data/portfolioData'

/* Skill Tesseract: a 4D hypercube turning through dimensions. Its 16 corners are skills,
   its 4 axes are the 4 skill categories. Colours match the light Current focus section:
   teal and lime accents, the plum button colour, and dark ink text on white. */
const TEAL = '23,174,181'
const LIME = '95,154,23'
const PLUM = '59,15,64'
const SLATE = '138,150,153'
const INK = '21,24,29'
const AXIS_COLORS = [TEAL, LIME, PLUM, SLATE]

const NAMES = ['AI / ML', ...technologies.map((t) => t.name)].slice(0, 16)
const AXES = technologyCategories.map((c) => c.label)
const VERTICES = Array.from({ length: 16 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1])
const EDGES = []
for (let i = 0; i < 16; i++) {
  for (let axis = 0; axis < 4; axis++) {
    const j = i ^ (1 << axis)
    if (j > i) EDGES.push([i, j, axis])
  }
}

// rotate point p in the plane of axes i and j
const rotate = (p, i, j, angle) => {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const q = p.slice()
  q[i] = p[i] * c - p[j] * s
  q[j] = p[i] * s + p[j] * c
  return q
}

function createScene() {
  const pulses = Array.from({ length: 7 }, (_, k) => ({ from: (k * 5) % 16, to: ((k * 5) % 16) ^ (1 << (k % 4)), f: k / 7, n: k }))
  let lastT = null

  return (ctx, t, camera, W, H) => {
    const dt = lastT === null ? 0 : Math.min(Math.max(t - lastT, 0), 0.1)
    lastT = t
    const view = camera(t * 0.1, -0.3)
    // text shrinks with the canvas on phones
    const f = Math.min(1, Math.max(0.74, W / 460))

    // turn in three planes at once, then project 4D → 3D → screen
    const P = VERTICES.map((v) => {
      let p = rotate(v, 0, 3, t * 0.45)
      p = rotate(p, 1, 2, t * 0.27)
      p = rotate(p, 2, 3, t * 0.19)
      const k = (1.9 / (3.1 - p[3])) * 0.78
      return view([p[0] * k, p[1] * k, p[2] * k])
    })
    const nearness = (s) => Math.max(0, Math.min(1, s - 0.55))

    EDGES.map((e) => ({ e, z: (P[e[0]].z + P[e[1]].z) / 2 }))
      .sort((a, b) => b.z - a.z)
      .forEach(({ e }) => {
        const a = P[e[0]]
        const b = P[e[1]]
        const depth = Math.max(0.1, nearness((a.s + b.s) / 2))
        line(ctx, a, b, AXIS_COLORS[e[2]], 0.25 + depth * 0.75, 1 + depth * 1.8)
      })

    pulses.forEach((p) => {
      p.f += dt * 0.7
      if (p.f >= 1) {
        p.f = 0
        p.from = p.to
        p.n += 1
        p.to = p.from ^ (1 << Math.floor(rnd(p.n, 7) * 4))
      }
      const a = P[p.from]
      const b = P[p.to]
      const q = { x: a.x + (b.x - a.x) * p.f, y: a.y + (b.y - a.y) * p.f, s: a.s + (b.s - a.s) * p.f }
      const c = AXIS_COLORS[Math.round(Math.log2(p.from ^ p.to))]
      dot(ctx, q, 8, c, 0.18)
      dot(ctx, q, 3.4, c, 1)
    })

    P.map((p, i) => ({ p, i }))
      .sort((a, b) => b.p.z - a.p.z)
      .forEach(({ p, i }) => {
        const depth = nearness(p.s)
        const lead = i === 0
        dot(ctx, p, lead ? 7.5 : 4.5, '255,255,255', 1)
        dot(ctx, p, lead ? 5.5 : 3, lead ? PLUM : INK, 0.5 + depth * 0.5)
        label(ctx, NAMES[i], p.x, p.y - 15 * p.s * f, lead ? PLUM : INK, 0.35 + depth * 0.65, (lead ? 13 : 11) * p.s * f)
      })

    // legend: a column at the bottom-left, or a 2 x 2 strip along the bottom on narrow canvases
    const narrow = W < 420
    AXES.forEach((name, k) => {
      const x = narrow ? 14 * f + (k % 2) * (W / 2) : 18 * f
      const y = narrow ? H - (30 - Math.floor(k / 2) * 15) * f : H - (78 - k * 16) * f
      ctx.fillStyle = rgba(AXIS_COLORS[k], 1)
      ctx.fillRect(x, y, 16 * f, 4)
      text(ctx, name, x + 24 * f, y + 2, INK, 0.7, 10 * f)
    })
    text(ctx, '4 DIMENSIONS · 16 SKILLS · 1 ENGINEER', W - 18 * f, 22 * f, INK, 0.55, 10 * f, 'right')
  }
}

function SkillTesseract() {
  const canvasRef = useRef(null)
  useEffect(() => mountScene(canvasRef.current, createScene()), [])

  return (
    <figure className="focus-visual">
      <canvas ref={canvasRef} role="img" aria-label="A rotating four-dimensional cube whose 16 corners are skills and whose 4 axes are the skill categories: AI and data, frontend, backend, and database and tools." />
    </figure>
  )
}

export default SkillTesseract
