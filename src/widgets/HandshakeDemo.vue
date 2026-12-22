<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import * as THREE from 'three'
import ExplainerScene from '@/components/three/ExplainerScene.vue'
import type { ThreeApi } from '@/components/three/types'
import { resolveCssColor, withAlpha } from '@/lib/color'
import { makeCanvasTexture, makeShadowTexture, makeSlab, roundedRect } from '@/lib/three/canvas'
import { createRootScaling, damp } from '@/lib/three/motion'

const steps = [
  {
    label: 'SYN',
    caption: 'The client asks to open a connection and offers its starting sequence number.',
    duration: 3600,
  },
  {
    label: 'SYN-ACK',
    caption: 'The server agrees, acknowledges the client and sends its own sequence number.',
    duration: 3800,
  },
  {
    label: 'ACK',
    caption: 'The client confirms; both sides are synchronized and data can flow.',
    duration: 4000,
  },
]

const labels = [
  'TCP handshake step 1: client sends SYN to the server',
  'TCP handshake step 2: server answers with SYN-ACK',
  'TCP handshake step 3: client sends ACK and the connection is established',
]

const currentStep = ref(0)
const api = shallowRef<ThreeApi | null>(null)
let stopFrame: (() => void) | null = null
let textures: THREE.Texture[] = []

const accent = '#6f5fe6'
const connectedColor = '#2fa36b'
const arrivalTime = 1.55

function onStep(index: number) {
  currentStep.value = index
}

function makeDeviceTexture(kind: 'client' | 'server', ink: string, panel: string, border: string): THREE.CanvasTexture {
  const cw = 512
  const ch = 372
  return makeCanvasTexture(cw, ch, (ctx) => {
    const headerH = 62
    const padX = 26

    ctx.fillStyle = panel
    ctx.fillRect(0, 0, cw, ch)

    const header = ctx.createLinearGradient(0, 0, cw, headerH)
    header.addColorStop(0, '#8d7ef8')
    header.addColorStop(1, '#5c4cd8')
    ctx.fillStyle = header
    ctx.fillRect(0, 0, cw, headerH)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
    ctx.font = '700 25px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(kind === 'client' ? 'CLIENT' : 'SERVER', padX, headerH * 0.54)

    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath()
      ctx.arc(cw - padX - i * 20, headerH * 0.5, 4.5, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 255, 255, ${0.9 - i * 0.16})`
      ctx.fill()
    }

    const discX = 108
    const discY = 196
    const discR = 58
    ctx.beginPath()
    ctx.arc(discX, discY, discR, 0, Math.PI * 2)
    ctx.fillStyle = accent
    ctx.fill()

    ctx.strokeStyle = '#ffffff'
    ctx.fillStyle = '#ffffff'
    ctx.lineWidth = 7
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    if (kind === 'client') {
      ctx.font = '700 47px ui-monospace, SFMono-Regular, Menlo, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('>_', discX, discY + 2)
    } else {
      for (let i = 0; i < 3; i += 1) {
        const y = discY - 24 + i * 24
        roundedRect(ctx, discX - 30, y - 8, 60, 16, 4)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(discX - 20, y, 3, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    ctx.textAlign = 'left'
    ctx.fillStyle = ink
    ctx.font = '700 56px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(kind === 'client' ? 'Client' : 'Server', 192, 176)

    ctx.fillStyle = withAlpha(ink, 0.72)
    ctx.font = '500 24px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(kind === 'client' ? 'ephemeral port 51234' : 'listening on :443', 192, 232)

    ctx.strokeStyle = withAlpha(border, 0.95)
    ctx.lineWidth = 3
    roundedRect(ctx, padX, 292, cw - padX * 2, 44, 14)
    ctx.stroke()
    ctx.fillStyle = withAlpha(ink, 0.72)
    ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText(kind === 'client' ? 'waits for a response' : 'accepts connections', padX + 18, 314)
  }, { anisotropy: 8 })
}

function makePacketTexture(label: string, detail: string, ink: string, panel: string, border: string): THREE.CanvasTexture {
  const cw = 448
  const ch = 224
  return makeCanvasTexture(cw, ch, (ctx) => {
    roundedRect(ctx, 10, 10, cw - 20, ch - 20, 32)
    ctx.fillStyle = panel
    ctx.fill()
    ctx.strokeStyle = accent
    ctx.lineWidth = 7
    ctx.stroke()

    roundedRect(ctx, 34, 34, 72, 24, 12)
    ctx.fillStyle = accent
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TCP', 70, 47)

    ctx.fillStyle = accent
    ctx.font = '800 64px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(label, cw / 2, 106)

    ctx.fillStyle = withAlpha(ink, 0.78)
    ctx.font = '600 29px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(detail, cw / 2, 168)

    ctx.strokeStyle = withAlpha(border, 0.85)
    ctx.lineWidth = 2
    roundedRect(ctx, 10, 10, cw - 20, ch - 20, 32)
    ctx.stroke()
  }, { anisotropy: 8 })
}

function makeEstablishedTexture(panel: string): THREE.CanvasTexture {
  const cw = 512
  const ch = 128
  return makeCanvasTexture(cw, ch, (ctx) => {
    roundedRect(ctx, 8, 8, cw - 16, ch - 16, 44)
    ctx.fillStyle = panel
    ctx.fill()
    ctx.strokeStyle = connectedColor
    ctx.lineWidth = 6
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(64, ch / 2, 24, 0, Math.PI * 2)
    ctx.fillStyle = connectedColor
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(53, ch / 2 + 1)
    ctx.lineTo(61, ch / 2 + 9)
    ctx.lineTo(75, ch / 2 - 8)
    ctx.stroke()

    ctx.fillStyle = connectedColor
    ctx.font = '700 30px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('Connection established', 104, ch / 2 + 1)
  }, { anisotropy: 8 })
}

function onReady(ready: ThreeApi) {
  api.value = ready
  stopFrame?.()
  for (const texture of textures) texture.dispose()
  textures = []

  const host = ready.element
  const ink = resolveCssColor(host, '--h-fg', '#1c1d21')
  const panel = resolveCssColor(host, '--h-panel', '#f6f7f9')
  const border = resolveCssColor(host, '--h-bd', '#d9dbe2')

  const { scene, camera } = ready
  scene.add(new THREE.HemisphereLight(0xffffff, 0x55606f, 1.55))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.35)
  keyLight.position.set(0.8, 5, 7.5)
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight(0xd6dcff, 1.0)
  fillLight.position.set(-3.5, 1.5, 5)
  scene.add(fillLight)

  const root = new THREE.Group()
  root.position.y = -0.05
  scene.add(root)

  const devices = [
    { kind: 'client' as const, x: -2.05, rotY: 0.14 },
    { kind: 'server' as const, x: 2.05, rotY: -0.14 },
  ]
  const deviceMeshes = devices.map((def) => {
    const texture = makeDeviceTexture(def.kind, ink, panel, border)
    textures.push(texture)
    const slab = makeSlab(texture, 1.55, 1.15, 0.24, ink, panel)
    slab.mesh.position.set(def.x, 0.14, 0)
    slab.mesh.rotation.y = def.rotY
    root.add(slab.mesh)
    return slab.mesh
  })

  const requestCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.2, 0.2, 0.18),
    new THREE.Vector3(0, 0.64, 0.36),
    new THREE.Vector3(1.2, 0.2, 0.18),
  )
  const responseCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(1.2, 0.06, 0.18),
    new THREE.Vector3(0, -0.3, 0.36),
    new THREE.Vector3(-1.2, 0.06, 0.18),
  )

  const railMaterialFor = () => new THREE.MeshBasicMaterial({
    color: '#8b7bf7',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  const requestMaterial = railMaterialFor()
  const responseMaterial = railMaterialFor()
  const requestRail = new THREE.Mesh(new THREE.TubeGeometry(requestCurve, 48, 0.02, 8, false), requestMaterial)
  const responseRail = new THREE.Mesh(new THREE.TubeGeometry(responseCurve, 48, 0.02, 8, false), responseMaterial)
  root.add(requestRail, responseRail)

  const arrowGeometry = new THREE.ConeGeometry(0.06, 0.16, 10)
  const arrowUp = new THREE.Vector3(0, 1, 0)
  const addArrow = (curve: THREE.Curve<THREE.Vector3>, t: number, material: THREE.MeshBasicMaterial) => {
    const arrow = new THREE.Mesh(arrowGeometry, material)
    arrow.position.copy(curve.getPointAt(t))
    arrow.quaternion.setFromUnitVectors(arrowUp, curve.getTangentAt(t).normalize())
    root.add(arrow)
  }
  addArrow(requestCurve, 0.9, requestMaterial)
  addArrow(responseCurve, 0.9, responseMaterial)

  const packetDefs = [
    { label: 'SYN', detail: 'seq 100', curve: requestCurve },
    { label: 'SYN-ACK', detail: 'seq 300 · ack 101', curve: responseCurve },
    { label: 'ACK', detail: 'seq 101 · ack 301', curve: requestCurve },
  ]
  const packetGeometry = new THREE.PlaneGeometry(0.86, 0.43)
  const packets = packetDefs.map((def) => {
    const texture = makePacketTexture(def.label, def.detail, ink, panel, border)
    textures.push(texture)
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(packetGeometry, material)
    mesh.visible = false
    root.add(mesh)
    return mesh
  })

  const ringGeometry = new THREE.TorusGeometry(1.0, 0.018, 8, 72)
  const accentColor = new THREE.Color(accent)
  const railBase = new THREE.Color('#8b7bf7')
  const greenColor = new THREE.Color(connectedColor)
  const rings = devices.map((def) => {
    const material = new THREE.MeshBasicMaterial({
      color: accentColor.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(ringGeometry, material)
    mesh.position.set(def.x, 0.14, 0.2)
    mesh.visible = false
    root.add(mesh)
    return mesh
  })

  const establishedTexture = makeEstablishedTexture(panel)
  textures.push(establishedTexture)
  const established = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.45),
    new THREE.MeshBasicMaterial({
      map: establishedTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  )
  established.visible = false
  root.add(established)

  const shadowTexture = makeShadowTexture(ink)
  textures.push(shadowTexture)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 2.3),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.85, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -0.78, 0.05)
  root.add(shadow)

  const updateRootScale = createRootScaling(camera, root, {
    fallbackRadius: 5.7,
    fallbackAspect: 2.4,
    divisor: 6.4,
    min: 0.72,
    max: 1.25,
  })
  const greenAmt = [0, 0]
  const pulseAmt = [0, 0]
  let wasStep = -1
  let stepElapsed = 0
  let establishedAmt = 0
  let requestAmt = 0.42
  let responseAmt = 0.42

  stopFrame = ready.onFrame(({ dt, elapsed }) => {
    updateRootScale()
    const step = currentStep.value
    if (step !== wasStep) {
      wasStep = step
      stepElapsed = 0
    }
    stepElapsed += dt

    deviceMeshes.forEach((mesh, i) => {
      const def = devices[i]!
      mesh.position.y = 0.14 + Math.sin(elapsed * 1.15 + i * 1.7) * 0.018
      mesh.rotation.y = def.rotY + Math.sin(elapsed * 0.45 + i) * 0.02
    })

    const arrived = stepElapsed >= arrivalTime
    const connected = step === 2 && arrived
    const senderIndex = step === 1 ? 1 : 0
    const receiverIndex = step === 1 ? 0 : 1
    const senderActive = !arrived
    const receiverActive = arrived && stepElapsed < arrivalTime + 1.0

    for (let i = 0; i < 2; i += 1) {
      const targetGreen = connected ? 1 : 0
      greenAmt[i] = damp(greenAmt[i]!, targetGreen, dt, 6)
      const activeTarget = (i === senderIndex && senderActive) || (i === receiverIndex && receiverActive) ? 1 : 0
      pulseAmt[i] = damp(pulseAmt[i]!, activeTarget, dt, 9)
      const ring = rings[i]!
      const material = ring.material as THREE.MeshBasicMaterial
      const green = greenAmt[i]!
      const pulse = connected ? 0 : pulseAmt[i]!
      if (green > 0.01 || pulse > 0.01) {
        const cycle = (((elapsed * 0.72 + i * 0.22) % 1) + 1) % 1
        ring.visible = true
        material.color.copy(accentColor).lerp(greenColor, green)
        ring.scale.setScalar(green > 0.5 ? 1 + cycle * 0.035 : 0.98 + cycle * 0.13)
        material.opacity = green > 0.5
          ? (0.22 + (1 - cycle) * 0.3) * green
          : (1 - cycle) * 0.62 * pulse
      } else {
        ring.visible = false
      }
    }

    const requestTarget = step === 1 ? 0.34 : connected ? 0.78 : 0.68
    const responseTarget = step === 1 ? 0.68 : connected ? 0.78 : 0.34
    requestAmt = damp(requestAmt, requestTarget, dt, 6)
    responseAmt = damp(responseAmt, responseTarget, dt, 6)
    const greenEase = Math.max(greenAmt[0]!, greenAmt[1]!)
    requestMaterial.opacity = requestAmt
    responseMaterial.opacity = responseAmt
    requestMaterial.color.copy(railBase).lerp(greenColor, greenEase)
    responseMaterial.color.copy(railBase).lerp(greenColor, greenEase)

    for (let i = 0; i < packets.length; i += 1) {
      const packet = packets[i]!
      const material = packet.material as THREE.MeshBasicMaterial
      const active = i === step
      packet.visible = active
      if (!active) continue
      const raw = THREE.MathUtils.clamp(stepElapsed / arrivalTime, 0, 1)
      const eased = raw * raw * (3 - 2 * raw)
      const point = packetDefs[i]!.curve.getPointAt(0.24 + eased * 0.52)
      const appear = THREE.MathUtils.clamp(stepElapsed / 0.16, 0, 1)
      const vanish = THREE.MathUtils.clamp(1 - (stepElapsed - arrivalTime) / 0.32, 0, 1)
      packet.position.set(point.x, point.y, point.z + 0.2)
      packet.quaternion.copy(camera.quaternion)
      packet.scale.setScalar(0.86 + 0.14 * appear)
      material.opacity = appear * vanish
    }

    const establishedTarget = connected ? 1 : 0
    establishedAmt = damp(establishedAmt, establishedTarget, dt, 6)
    established.visible = establishedAmt > 0.01
    const estMaterial = established.material as THREE.MeshBasicMaterial
    estMaterial.opacity = establishedAmt
    established.position.set(0, 1.0 + Math.sin(elapsed * 1.4) * 0.015, 0.32)
    established.quaternion.copy(camera.quaternion)
    established.scale.setScalar(0.88 + 0.12 * establishedAmt)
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
    :camera-position="[0.05, 1.3, 5.55]"
    :fov="32"
    :pitch-limit="0.22"
    :zoom-min="4.5"
    :zoom-max="7.4"
    @change="onStep"
    @ready="onReady"
  />
</template>
