import * as THREE from 'three'
import { withAlpha } from '@/lib/color'

export function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

export interface CanvasTextureOptions {
  anisotropy?: number
}

export function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void,
  options: CanvasTextureOptions = {},
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  draw(ctx, canvas)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = options.anisotropy ?? 1
  texture.needsUpdate = true
  return texture
}

export interface ShadowTextureOptions {
  innerAlpha?: number
  midAlpha?: number
  midStop?: number
}

export function makeShadowTexture(ink: string, options: ShadowTextureOptions = {}): THREE.CanvasTexture {
  const {
    innerAlpha = 0.2,
    midAlpha = 0.07,
    midStop = 0.55,
  } = options
  return makeCanvasTexture(256, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(128, 64, 4, 128, 64, 124)
    gradient.addColorStop(0, withAlpha(ink, innerAlpha))
    gradient.addColorStop(midStop, withAlpha(ink, midAlpha))
    gradient.addColorStop(1, withAlpha(ink, 0))
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 128)
  })
}

export interface SlabOptions {
  transparent?: boolean
}

export function makeSlab(
  texture: THREE.Texture,
  w: number,
  h: number,
  depth: number,
  ink: string,
  panel: string,
  options: SlabOptions = {},
): { mesh: THREE.Mesh, materials: THREE.MeshStandardMaterial[] } {
  const transparent = options.transparent ?? false
  const base = new THREE.Color(panel)
  const inkColor = new THREE.Color(ink)
  const side = (shade: number) => new THREE.MeshStandardMaterial({
    color: base.clone().lerp(inkColor, shade),
    roughness: 0.58,
    metalness: 0.04,
    transparent,
  })
  const face = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.48,
    metalness: 0.02,
    transparent,
  })
  const materials: THREE.MeshStandardMaterial[] = [
    side(0.1),
    side(0.16),
    side(0.06),
    side(0.2),
    face,
    side(0.2),
  ]
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), materials)
  return { mesh, materials }
}
