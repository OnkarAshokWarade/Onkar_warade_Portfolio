import { useEffect, useRef } from 'react'
import { dot, label, line, mountScene, rgba, text } from '../lib/scene3d'

/* Request City: the full stack as a small 3D city. Requests travel from the user through
   React, FastAPI, the AI model and Postgres and back, while Docker replicas scale with load.
   Colours match the dark Approach section. */
const VIOLET = '199,125,255'
const CYAN = '85,220,231'
const GREEN = '143,220,87'
const WHITE = '245,242,247'

const S = 0.88 // overall city scale
const GY = 0.62 // ground height
const BUILDINGS = [
  { id: 'user', name: 'USER', x: -1.3, z: 0.7, w: 0.12, d: 0.12, h: 0.2, c: WHITE },
  { id: 'ui', name: 'REACT UI', x: -0.72, z: 0, w: 0.17, d: 0.17, h: 0.7, c: CYAN },
  { id: 'api', name: 'FASTAPI', x: 0, z: 0.62, w: 0.2, d: 0.14, h: 0.42, c: VIOLET },
  { id: 'model', name: 'AI MODEL', x: 0.74, z: -0.15, w: 0.19, d: 0.19, h: 0.9, c: VIOLET },
  { id: 'db', name: 'POSTGRES', x: 1.3, z: 0.62, w: 0.16, d: 0.16, h: 0.34, c: GREEN },
]
const BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]))
const ROUTE = ['user', 'ui', 'api', 'model', 'db', 'model', 'api', 'ui', 'user']
const HOPS = ['click', 'GET /predict', 'model.predict()', 'SELECT features', 'rows', 'prediction', '200 OK · JSON', 'render']
const WIRES = [['user', 'ui'], ['ui', 'api'], ['api', 'model'], ['model', 'db']]
const REPLICA_SLOTS = [[-0.3, 0.2], [0, 0.2], [0.3, 0.2], [-0.3, -0.06], [0, -0.06], [0.3, -0.06]]
const HOP = 0.62
const TRIP = HOP * HOPS.length
const OFFSETS = [0, TRIP / 3, (2 * TRIP) / 3] // three requests in flight at once

const ground = (b) => [b.x * S, GY - 0.02, b.z * S]

// An upright box standing on the ground, faces drawn back to front
function box(ctx, view, x, z, w, d, h, c, glow) {
  const y0 = GY
  const y1 = GY - h
  const V = [
    [x - w, y0, z - d], [x + w, y0, z - d], [x + w, y0, z + d], [x - w, y0, z + d],
    [x - w, y1, z - d], [x + w, y1, z - d], [x + w, y1, z + d], [x - w, y1, z + d],
  ].map((p) => view([p[0] * S, p[1], p[2] * S]))
  const faces = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]
  faces
    .map((f) => ({ f, z: f.reduce((sum, i) => sum + V[i].z, 0) / 4 }))
    .sort((a, b) => b.z - a.z)
    .forEach(({ f }) => {
      ctx.beginPath()
      f.forEach((i, k) => (k ? ctx.lineTo(V[i].x, V[i].y) : ctx.moveTo(V[i].x, V[i].y)))
      ctx.closePath()
      ctx.fillStyle = rgba(c, 0.1 + glow * 0.3)
      ctx.fill()
      ctx.strokeStyle = rgba(c, 0.4 + glow * 0.6)
      ctx.lineWidth = 1.2
      ctx.stroke()
    })
}

function createScene() {
  const glow = {}
  let lastT = null

  return (ctx, t, camera, W, H) => {
    const dt = lastT === null ? 0 : Math.min(Math.max(t - lastT, 0), 0.1)
    lastT = t
    const view = camera(0.75 + Math.sin(t * 0.12) * 0.35, -0.62)
    // text shrinks with the canvas on phones
    const f = Math.min(1, Math.max(0.74, W / 460))

    for (let gx = -5; gx <= 5; gx++) line(ctx, view([gx * 0.3 * S, GY, -0.8 * S]), view([gx * 0.3 * S, GY, 1.1 * S]), VIOLET, 0.08)
    for (let gz = -3; gz <= 4; gz++) line(ctx, view([-1.55 * S, GY, gz * 0.27 * S]), view([1.55 * S, GY, gz * 0.27 * S]), VIOLET, 0.08)
    WIRES.forEach(([a, b]) => line(ctx, view(ground(BY_ID[a])), view(ground(BY_ID[b])), CYAN, 0.25, 1.5))

    BUILDINGS.forEach((b) => { glow[b.id] = Math.max(0, (glow[b.id] || 0) - dt * 1.6) })
    const packets = OFFSETS.map((offset) => {
      const tp = (t + offset) % TRIP
      const k = Math.floor(tp / HOP)
      const f = (tp % HOP) / HOP
      const e = f * f * (3 - 2 * f)
      const to = BY_ID[ROUTE[k + 1]]
      if (f > 0.82) glow[to.id] = 1
      const A = ground(BY_ID[ROUTE[k]])
      const B = ground(to)
      return {
        p: view([A[0] + (B[0] - A[0]) * e, A[1] - Math.sin(e * Math.PI) * 0.14, A[2] + (B[2] - A[2]) * e]),
        hop: HOPS[k],
        back: k >= 4,
      }
    })

    // Docker replicas grow and shrink with a slow load wave (2 to 6)
    const load = 2 + (Math.sin(t * 0.35) + 1) * 2
    const solids = BUILDINGS.map((b) => ({ z: view([b.x * S, GY, b.z * S]).z, draw: () => box(ctx, view, b.x, b.z, b.w, b.d, b.h, b.c, glow[b.id] || 0) }))
    REPLICA_SLOTS.forEach(([x, z], m) => {
      const amount = Math.max(0, Math.min(1, load - m))
      if (amount > 0.02) solids.push({ z: view([x * S, GY, z * S]).z, draw: () => box(ctx, view, x, z, 0.07, 0.07, 0.16 * amount, CYAN, (glow.api || 0) * 0.5) })
    })
    solids.sort((a, b) => b.z - a.z).forEach((o) => o.draw())

    packets.forEach(({ p, hop, back }) => {
      const c = back ? GREEN : CYAN
      dot(ctx, p, 14, c, 0.2)
      dot(ctx, p, 5, c, 1)
      text(ctx, hop, p.x + 10 * f, p.y - 14 * f, c, 0.9, 10 * f)
    })
    BUILDINGS.forEach((b) => {
      const p = view([b.x * S, GY - b.h - 0.1, b.z * S])
      label(ctx, b.name, p.x, p.y, b.c, 0.6 + (glow[b.id] || 0) * 0.4, 11 * f)
    })

    const served = OFFSETS.reduce((sum, offset) => sum + Math.floor((t + offset) / TRIP), 0)
    text(ctx, `REQUESTS SERVED  ${String(served).padStart(4, '0')}`, 18 * f, 22 * f, WHITE, 0.85, 11 * f)
    text(ctx, `P95 LATENCY  ${118 + Math.round((Math.sin(t * 0.7) + 1) * 15)} ms`, 18 * f, 40 * f, GREEN, 0.9, 11 * f)
    text(ctx, `DOCKER REPLICAS  ${Math.round(load)}`, 18 * f, 58 * f, CYAN, 0.9, 11 * f)
    label(ctx, 'ONE CLICK  →  FULL STACK  →  ONE ANSWER', W / 2, H - 20 * f, WHITE, 0.6, 11 * f)
  }
}

function RequestCity() {
  const canvasRef = useRef(null)
  useEffect(() => mountScene(canvasRef.current, createScene()), [])

  return (
    <figure className="approach-visual">
      <canvas ref={canvasRef} role="img" aria-label="3D city of the full stack: requests travel from the user through React, FastAPI, an AI model and Postgres and back, while Docker replicas scale with the load." />
    </figure>
  )
}

export default RequestCity
