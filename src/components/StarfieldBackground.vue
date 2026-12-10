<template>
  <canvas
    ref="canvasEl"
    aria-hidden="true"
    class="starfield-canvas pointer-events-none fixed inset-0 z-0 h-full w-full transition-opacity duration-500"
    :class="isDark ? 'opacity-80' : 'opacity-55'"
  ></canvas>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasEl = ref(null)
const isDark = ref(false)

let context = null
let width = 0
let height = 0
let pixelRatio = 1
let stars = []
let pointer = null
let frameId = 0
let lastFrame = 0
let reducedMotion = false
let motionQuery = null
let themeObserver = null

const makeStars = () => {
  const count = Math.min(160, Math.max(34, Math.round((width * height) / 10500)))
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 0.45 + Math.random() * 1.15,
    phase: Math.random() * Math.PI * 2,
    drift: 0.5 + Math.random() * 1.5,
  }))
}

const resizeCanvas = () => {
  const canvas = canvasEl.value
  if (!canvas) return

  width = window.innerWidth
  height = window.innerHeight
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  context = canvas.getContext('2d', { alpha: true })
  if (!context) return
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  makeStars()
  draw(0)
}

const draw = (time = 0) => {
  if (!context) return

  context.clearRect(0, 0, width, height)
  const positions = stars.map((star) => {
    const driftX = reducedMotion ? 0 : Math.sin(time * 0.00014 + star.phase) * star.drift
    const driftY = reducedMotion ? 0 : Math.cos(time * 0.00012 + star.phase) * star.drift
    let x = star.x + driftX
    let y = star.y + driftY
    let influence = 0

    if (pointer && !reducedMotion) {
      const dx = x - pointer.x
      const dy = y - pointer.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      const radius = 150
      if (distance < radius && distance > 0) {
        influence = (1 - distance / radius) ** 2
        const bend = influence * 30
        x += (dx / distance) * bend
        y += (dy / distance) * bend
      }
    }

    return { x, y, influence, star }
  })

  const lineColor = isDark.value ? '147, 197, 253' : '37, 99, 235'
  const dotColor = isDark.value ? '191, 219, 254' : '37, 99, 235'
  const linkDistance = 118

  for (let i = 0; i < positions.length; i += 1) {
    for (let j = i + 1; j < positions.length; j += 1) {
      const first = positions[i]
      const second = positions[j]
      const dx = first.x - second.x
      const dy = first.y - second.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance >= linkDistance) continue

      const proximity = 1 - distance / linkDistance
      const pointerBoost = Math.max(first.influence, second.influence) * 0.15
      context.beginPath()
      context.moveTo(first.x, first.y)
      context.lineTo(second.x, second.y)
      context.strokeStyle = `rgba(${lineColor}, ${0.045 + proximity * 0.075 + pointerBoost})`
      context.lineWidth = 0.7
      context.stroke()
    }
  }

  positions.forEach(({ x, y, influence, star }) => {
    const twinkle = reducedMotion ? 0.72 : 0.58 + (Math.sin(time * 0.0012 + star.phase) + 1) * 0.16
    const alpha = Math.min(0.92, twinkle + influence * 0.3)
    context.beginPath()
    context.arc(x, y, star.size + influence * 0.45, 0, Math.PI * 2)
    context.fillStyle = `rgba(${dotColor}, ${alpha})`
    context.fill()
  })

  if (pointer && !reducedMotion) {
    const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 115)
    glow.addColorStop(0, isDark.value ? 'rgba(96, 165, 250, 0.065)' : 'rgba(59, 130, 246, 0.045)')
    glow.addColorStop(1, 'rgba(59, 130, 246, 0)')
    context.fillStyle = glow
    context.fillRect(pointer.x - 115, pointer.y - 115, 230, 230)
  }
}

const animate = (time) => {
  if (reducedMotion || document.hidden) {
    frameId = 0
    return
  }
  if (time - lastFrame >= 33) {
    draw(time)
    lastFrame = time
  }
  frameId = window.requestAnimationFrame(animate)
}

const startAnimation = () => {
  if (!reducedMotion && !document.hidden && !frameId) {
    frameId = window.requestAnimationFrame(animate)
  } else {
    draw(0)
  }
}

const handlePointerMove = (event) => {
  if (reducedMotion || event.pointerType === 'touch') return
  pointer = { x: event.clientX, y: event.clientY }
  if (!frameId) startAnimation()
}

const handlePointerLeave = () => {
  pointer = null
  if (reducedMotion) draw(0)
}

const handleMotionPreference = (event) => {
  reducedMotion = event.matches
  if (reducedMotion && frameId) {
    window.cancelAnimationFrame(frameId)
    frameId = 0
  }
  draw(0)
  startAnimation()
}

const handleVisibilityChange = () => {
  if (document.hidden && frameId) {
    window.cancelAnimationFrame(frameId)
    frameId = 0
  } else {
    startAnimation()
  }
}

onMounted(() => {
  isDark.value = document.documentElement.classList.contains('dark')
  themeObserver = new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains('dark')
  })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionPreference)

  resizeCanvas()
  window.addEventListener('resize', resizeCanvas, { passive: true })
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerleave', handlePointerLeave, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange)
  startAnimation()
})

onBeforeUnmount(() => {
  if (frameId) window.cancelAnimationFrame(frameId)
  window.removeEventListener('resize', resizeCanvas)
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerleave', handlePointerLeave)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  motionQuery?.removeEventListener('change', handleMotionPreference)
  themeObserver?.disconnect()
})
</script>

<style scoped>
.starfield-canvas {
  mix-blend-mode: normal;
}
</style>
