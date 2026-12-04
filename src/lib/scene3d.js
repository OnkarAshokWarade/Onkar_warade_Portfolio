/* A tiny canvas "3D" engine shared by the section animations: a yaw/pitch camera with
   perspective, drag to rotate, and animation that runs only while on screen and never
   when the visitor prefers reduced motion. No libraries. */

export const rgba = (c, a) => `rgba(${c},${a})`
export const mix = (a, b, t) => {
  const A = a.split(',')
  const B = b.split(',')
  return A.map((v, i) => Math.round(+v + (B[i] - v) * t)).join(',')
}
export const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }

export const dot = (ctx, p, r, c, a) => {
  ctx.fillStyle = rgba(c, a)
  ctx.beginPath()
  ctx.arc(p.x, p.y, Math.max(r * p.s, 0.2), 0, Math.PI * 2)
  ctx.fill()
}
export const line = (ctx, a, b, c, alpha, width = 1) => {
  ctx.strokeStyle = rgba(c, alpha)
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
}
const FONT = '"JetBrains Mono Variable", ui-monospace, monospace'
export const text = (ctx, s, x, y, c, a, size = 11, align = 'left') => {
  ctx.fillStyle = rgba(c, a)
  ctx.font = `600 ${size}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(s, x, y)
}
export const label = (ctx, s, x, y, c, a, size) => text(ctx, s, x, y, c, a, size, 'center')

// Frame shown to visitors who prefer reduced motion
const STILL_TIME = 2.4

export function mountScene(canvas, scene) {
  const ctx = canvas.getContext('2d')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0
  let height = 0
  let frameId = 0
  let onScreen = false
  let last = 0
  let time = 0
  let dragX = 0
  let dragY = 0
  let grab = null

  // camera(yaw, pitch) returns a projector from scene units to canvas pixels
  const camera = (yaw, pitch) => {
    const cy = Math.cos(yaw + dragX)
    const sy = Math.sin(yaw + dragX)
    const cp = Math.cos(pitch + dragY)
    const sp = Math.sin(pitch + dragY)
    const unit = Math.min(width / 3.4, height / 2.9)
    return ([px, py, pz]) => {
      const x = px * cy - pz * sy
      const z0 = px * sy + pz * cy
      const y = py * cp - z0 * sp
      const z = py * sp + z0 * cp
      const s = 4 / (4 + z)
      return { x: width / 2 + x * unit * s, y: height / 2 + y * unit * s, z, s }
    }
  }

  const draw = () => {
    if (!width || !height) return
    ctx.clearRect(0, 0, width, height)
    scene(ctx, reduced.matches ? STILL_TIME : time, camera, width, height)
  }
  const frame = (now) => {
    time += Math.min((now - (last || now)) / 1000, 0.05)
    last = now
    draw()
    frameId = window.requestAnimationFrame(frame)
  }
  const sync = () => {
    window.cancelAnimationFrame(frameId)
    frameId = 0
    last = 0
    if (onScreen && !reduced.matches) frameId = window.requestAnimationFrame(frame)
    else draw()
  }
  const resize = () => {
    // small screens draw at a lower density: plenty sharp, much less fill work per frame
    const dpr = Math.min(window.devicePixelRatio || 1, canvas.clientWidth < 600 ? 1.5 : 2)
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
