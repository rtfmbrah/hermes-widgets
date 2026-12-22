<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import * as THREE from 'three'
import ExplainerScene from '@/components/three/ExplainerScene.vue'
import type { ThreeApi } from '@/components/three/types'
import { resolveCssColor, withAlpha } from '@/lib/color'
import { makeCanvasTexture, makeShadowTexture, makeSlab, roundedRect } from '@/lib/three/canvas'
import { createRootScaling, damp } from '@/lib/three/motion'

type IconKey = 'shirt' | 'dollar' | 'box'

interface RowData {
  icon: IconKey
  label: string
}

const rows: RowData[] = [
  { icon: 'shirt', label: 'Catalog' },
  { icon: 'dollar', label: 'Checkout' },
  { icon: 'box', label: 'Shipping' },
]

const steps = [
  {
    label: 'Monolith',
    caption: 'Everything lives in one program: three functions, one window, one deployment.',
    duration: 3400,
  },
  {
    label: 'Microservices',
    caption: 'Each function becomes its own service, connected through narrow interfaces.',
    duration: 3800,
  },
  {
    label: 'One order',
    caption: 'One click triggers several calls; each service answers on its own.',
    duration: 4200,
  },
]

const labels = [
  'Monolith: one window with three functions',
  'Microservices: three connected services with messages between them',
  'One order travels as a message through the three services',
]

const currentStep = ref(0)
const api = shallowRef<ThreeApi | null>(null)
let stopFrame: (() => void) | null = null
let textures: THREE.Texture[] = []

const accent = '#6f5fe6'

function onStep(index: number) {
  currentStep.value = index
}

function drawGlyph(ctx: CanvasRenderingContext2D, icon: IconKey, cx: number, cy: number, radius: number) {
  const s = radius / 12
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(s, s)
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.7
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (icon === 'shirt') {
    ctx.beginPath()
    ctx.moveTo(-5, -6.5)
    ctx.lineTo(-9.5, -4)
    ctx.lineTo(-7.5, -1)
    ctx.lineTo(-5.5, -2)
    ctx.lineTo(-5.5, 6.5)
    ctx.lineTo(5.5, 6.5)
    ctx.lineTo(5.5, -2)
    ctx.lineTo(7.5, -1)
    ctx.lineTo(9.5, -4)
    ctx.lineTo(5, -6.5)
    ctx.quadraticCurveTo(0, -2.8, -5, -6.5)
    ctx.closePath()
    ctx.fill()
  } else if (icon === 'dollar') {
    ctx.font = '700 19px ui-sans-serif, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('$', 0, 0.5)
  } else {
    ctx.beginPath()
    ctx.moveTo(-7.5, -4.5)
    ctx.lineTo(0, -8)
    ctx.lineTo(7.5, -4.5)
    ctx.lineTo(7.5, 4.5)
    ctx.lineTo(0, 8)
    ctx.lineTo(-7.5, 4.5)
    ctx.closePath()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-7.5, -4.5)
    ctx.lineTo(0, -1)
    ctx.lineTo(7.5, -4.5)
    ctx.moveTo(0, -1)
    ctx.lineTo(0, 8)
    ctx.stroke()
  }
  ctx.restore()
}

function makeWindowTexture(
  rowsData: RowData[],
  width: number,
  height: number,
  ink: string,
  panel: string,
  border: string,
): THREE.CanvasTexture {
  const cw = 512
  const ch = Math.max(160, Math.round((cw * height) / width))
  return makeCanvasTexture(cw, ch, (ctx) => {
    const headerH = Math.round(ch * 0.15)
    const padX = Math.round(cw * 0.045)

    ctx.fillStyle = panel
    ctx.fillRect(0, 0, cw, ch)

    const header = ctx.createLinearGradient(0, 0, cw, headerH)
    header.addColorStop(0, '#8d7ef8')
    header.addColorStop(1, '#5c4cd8')
    ctx.fillStyle = header
    ctx.fillRect(0, 0, cw, headerH)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
    ctx.font = `700 ${Math.round(headerH * 0.46)}px ui-monospace, SFMono-Regular, Menlo, monospace`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('</>', padX, headerH * 0.54)

    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath()
      ctx.arc(cw - padX - i * headerH * 0.26, headerH * 0.5, headerH * 0.062, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 255, ${0.9 - i * 0.16})`
      ctx.fill()
    }

    const areaTop = headerH + Math.round(ch * 0.04)
    const areaH = ch - areaTop - Math.round(ch * 0.045)
    const n = Math.max(1, rowsData.length)
    const gap = Math.round(areaH * (n === 1 ? 0 : 0.055))
    const rowH = (areaH - gap * (n - 1)) / n
    const rowW = cw - padX * 2

    rowsData.forEach((row, i) => {
      const y = areaTop + i * (rowH + gap)
      roundedRect(ctx, padX, y, rowW, rowH, Math.min(22, rowH * 0.22))
      ctx.fillStyle = withAlpha(ink, 0.055)
      ctx.fill()
      ctx.strokeStyle = withAlpha(border, 0.95)
      ctx.lineWidth = 2
      ctx.stroke()

      const discR = Math.min(rowH * 0.32, cw * 0.058)
      const discX = padX + rowH * 0.16 + discR
      const discY = y + rowH / 2
      ctx.beginPath()
      ctx.arc(discX, discY, discR, 0, Math.PI * 2)
      ctx.fillStyle = accent
      ctx.fill()
      drawGlyph(ctx, row.icon, discX, discY, discR * 0.86)

      const fontSize = Math.round(Math.min(rowH * 0.27, cw * 0.045))
      ctx.fillStyle = ink
      ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(row.label, discX + discR + cw * 0.032, discY)

      if (n > 1) {
        const barX = padX + rowW * 0.66
        const barH = Math.max(4, rowH * 0.055)
        ctx.fillStyle = withAlpha(ink, 0.34)
        roundedRect(ctx, barX, discY - barH * 1.75, rowW * 0.24, barH, barH / 2)
        ctx.fill()
        ctx.fillStyle = withAlpha(ink, 0.16)
        roundedRect(ctx, barX, discY + barH * 0.75, rowW * 0.16, barH, barH / 2)
        ctx.fill()
      }
    })
  }, { anisotropy: 8 })
}

function makeEnvelopeTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(192, 128, (ctx) => {
    roundedRect(ctx, 8, 8, 176, 112, 16)
    ctx.fillStyle = accent
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(16, 22)
    ctx.lineTo(96, 76)
    ctx.lineTo(176, 22)
    ctx.stroke()
  })
}

function setOpacity(materials: THREE.MeshStandardMaterial[], value: number) {
  for (const material of materials) material.opacity = value
}

function onReady(ready: ThreeApi) {
  api.value = ready
  stopFrame?.()
  for (const texture of textures) texture.dispose()
  textures = []

  const host = ready.element
  const ink = resolveCssColor(host, '--h-fg', '#1c1d21')
  const panel = resolveCssColor(host, '--h-panel', '#f6f7f9')
  const border = resolveCssColor(host, '--h-bd', '#d8dce3')
  const scene = ready.scene

  scene.add(new THREE.HemisphereLight(0xffffff, 0x55606f, 1.55))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5)
  keyLight.position.set(3.5, 5, 6)
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight(0x9aa8ff, 0.75)
  fillLight.position.set(-4, -1, 3)
  scene.add(fillLight)

  const root = new THREE.Group()
  root.position.set(0.06, 0.02, 0)
  scene.add(root)

  const monoTexture = makeWindowTexture(rows, 2.35, 1.98, ink, panel, border)
  textures.push(monoTexture)
  const mono = makeSlab(monoTexture, 2.35, 1.98, 0.22, ink, panel, { transparent: true })
  mono.mesh.position.set(0, 0.12, 0)
  root.add(mono.mesh)

  const serviceDefs = [
    { x: -1.95, y: 0.12, z: -0.14, rotY: -0.08, row: rows[0]!, w: 1.45, h: 1.18 },
    { x: 0, y: 0.12, z: 0.02, rotY: 0, row: rows[1]!, w: 1.45, h: 1.18 },
    { x: 1.95, y: 0.12, z: -0.14, rotY: 0.08, row: rows[2]!, w: 1.45, h: 1.18 },
  ]
  const services = serviceDefs.map((def) => {
    const texture = makeWindowTexture([def.row], def.w, def.h, ink, panel, border)
    textures.push(texture)
    const slab = makeSlab(texture, def.w, def.h, 0.16, ink, panel, { transparent: true })
    slab.mesh.rotation.y = def.rotY
    slab.mesh.position.set(def.x, def.y, def.z)
    slab.mesh.visible = false
    setOpacity(slab.materials, 0)
    root.add(slab.mesh)
    return { ...slab, base: def }
  })

  const linkPaths = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.16, 0.1, 0.0),
      new THREE.Vector3(-0.96, 0.64, 0.32),
      new THREE.Vector3(-0.7, 0.16, 0.06),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.7, 0.16, 0.06),
      new THREE.Vector3(0.98, 0.68, 0.32),
      new THREE.Vector3(1.18, 0.1, 0.0),
    ]),
  ]
  const linkMaterials: THREE.MeshStandardMaterial[] = []
  const links = linkPaths.map((curve) => {
    const material = new THREE.MeshStandardMaterial({
      color: '#8b7bf7',
      emissive: '#4c3fd0',
      emissiveIntensity: 0.28,
      roughness: 0.42,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
    })
    linkMaterials.push(material)
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.02, 8, false), material)
    mesh.visible = false
    root.add(mesh)
    return mesh
  })

  const envelopeTexture = makeEnvelopeTexture()
  textures.push(envelopeTexture)
  const packetGeometry = new THREE.PlaneGeometry(0.42, 0.28)
  const packets = linkPaths.map(() => {
    const material = new THREE.MeshBasicMaterial({
      map: envelopeTexture,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(packetGeometry, material)
    mesh.visible = false
    root.add(mesh)
    return mesh
  })

  const rings = serviceDefs.map((def) => {
    const material = new THREE.MeshBasicMaterial({
      color: '#8b7bf7',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.016, 8, 72), material)
    mesh.position.set(def.x, def.y, def.z + 0.16)
    mesh.visible = false
    root.add(mesh)
    return mesh
  })

  const shadowTexture = makeShadowTexture(ink, { innerAlpha: 0.22, midAlpha: 0.08 })
  textures.push(shadowTexture)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.9),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.85, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -1.16, 0.05)
  root.add(shadow)

  const updateRootScale = createRootScaling(ready.camera, root, {
    fallbackRadius: 5.34,
    fallbackAspect: 2,
    divisor: 6.8,
    min: 0.7,
    max: 1.25,
  })

  let wasStep = -1
  let revealAt = -10
  let monoAmt = 1
  const svcAmt = [0, 0, 0]
  const ringAmt = [0, 0, 0]
  let linkAmt = 0

  stopFrame = ready.onFrame(({ dt, elapsed }) => {
    updateRootScale()
    const step = currentStep.value
    if (step !== wasStep) {
      if (step >= 1 && wasStep <= 0) revealAt = elapsed
      if (step === 0) revealAt = elapsed
      wasStep = step
    }

    monoAmt = damp(monoAmt, step === 0 ? 1 : 0, dt, 7)
    mono.mesh.visible = monoAmt > 0.01
    mono.mesh.scale.setScalar(0.86 + 0.14 * monoAmt)
    mono.mesh.position.y = 0.12 - (1 - monoAmt) * 0.22 + Math.sin(elapsed * 1.1) * 0.02 * monoAmt
    mono.mesh.position.z = -(1 - monoAmt) * 0.3
    mono.mesh.rotation.y = Math.sin(elapsed * 0.35) * 0.05 * monoAmt
    setOpacity(mono.materials, monoAmt)

    for (let i = 0; i < services.length; i += 1) {
      const svc = services[i]!
      const target = step >= 1 && elapsed - revealAt > i * 0.14 ? 1 : 0
      svcAmt[i] = damp(svcAmt[i]!, target, dt, 8)
      const amt = svcAmt[i]!
      svc.mesh.visible = amt > 0.01
      svc.mesh.scale.setScalar(0.74 + 0.26 * amt)
      svc.mesh.position.set(
        svc.base.x,
        svc.base.y - (1 - amt) * 0.28 + Math.sin(elapsed * 1.2 + i * 1.4) * 0.025 * amt,
        svc.base.z,
      )
      setOpacity(svc.materials, amt)

      const ringTarget = step === 2 && amt > 0.5 ? 1 : 0
      ringAmt[i] = damp(ringAmt[i]!, ringTarget, dt, 5)
      const ring = rings[i]!
      const ringMaterial = ring.material as THREE.MeshBasicMaterial
      if (ringAmt[i]! > 0.01) {
        const cycle = (((elapsed * 0.5 - i * 0.18) % 1) + 1) % 1
        ring.visible = true
        ring.scale.setScalar(0.9 + cycle * 0.32)
        ringMaterial.opacity = (1 - cycle) * 0.55 * ringAmt[i]!
      } else {
        ring.visible = false
      }
    }

    const linkTarget = step >= 1 && elapsed - revealAt > 0.22 ? 1 : 0
    linkAmt = damp(linkAmt, linkTarget, dt, 7)
    for (const link of links) {
      link.visible = linkAmt > 0.01
      setOpacity(linkMaterials, linkAmt * 0.9)
    }

    for (let i = 0; i < packets.length; i += 1) {
      const packet = packets[i]!
      const material = packet.material as THREE.MeshBasicMaterial
      const active = step >= 1 && linkAmt > 0.35
      packet.visible = active
      if (active) {
        const speed = step === 2 ? 0.46 : 0.36
        const t = (((elapsed * speed + i * 0.46) % 1) + 1) % 1
        const curve = linkPaths[i]!
        const point = curve.getPointAt(t)
        packet.position.copy(point)
        packet.position.z += 0.12
        packet.position.y += Math.sin(t * Math.PI) * 0.06
        packet.rotation.z = Math.sin(elapsed * 3.2 + i) * 0.08
        material.opacity = Math.min(1, (linkAmt - 0.25) * 1.5)
      }
    }
  })
}

onBeforeUnmount(() => {
  stopFrame?.()
  stopFrame = null
  for (const texture of textures) texture.dispose()
  textures = []
})
</script>

<template>
  <ExplainerScene
    :steps="steps"
    :aria-label="labels.join('. ')"
    :camera-position="[1.15, 1.65, 4.95]"
    :fov="34"
    :pitch-limit="0.24"
    :zoom-min="4.3"
    :zoom-max="7.1"
    @change="onStep"
    @ready="onReady"
  />
</template>
