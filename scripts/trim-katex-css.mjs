#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const source = path.join(root, 'node_modules', 'katex', 'dist', 'katex.min.css')
const target = path.join(root, 'src', 'assets', 'katex.css')

const css = fs.readFileSync(source, 'utf8')
const trimmed = css.replace(
  /src:url\(fonts\/([^)]+\.woff2)\) format\("woff2"\),url\([^)]+\) format\("woff"\),url\([^)]+\) format\("truetype"\)/g,
  'src:url(../../node_modules/katex/dist/fonts/$1) format("woff2")',
)
const fonts = (trimmed.match(/@font-face/g) ?? []).length
const fallbacks = (trimmed.match(/\.woff\)|\.ttf\)/g) ?? []).length
if (!fonts || fallbacks) {
  console.error(`Unexpected KaTeX CSS shape: ${fonts} font faces, ${fallbacks} non-woff2 fallbacks`)
  process.exit(1)
}
fs.writeFileSync(target, trimmed)
console.log(`Wrote ${path.relative(root, target)} (${fonts} woff2 font faces, ${(Buffer.byteLength(trimmed) / 1024).toFixed(1)} kB)`)
