#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const widgetsDir = path.join(root, 'src', 'widgets')
const outDir = path.join(root, 'dist', 'widgets')
const tmpBase = path.join(root, '.export-tmp')

function kebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

const available = fs.readdirSync(widgetsDir).filter(f => f.endsWith('.vue')).map(f => f.replace(/\.vue$/, ''))
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : available

fs.mkdirSync(outDir, { recursive: true })

let failed = false

for (const raw of names) {
  const name = raw.endsWith('.vue') ? raw.slice(0, -4) : raw
  if (!available.includes(name)) {
    console.error(`Unbekanntes Widget: ${raw}. Vorhanden: ${available.join(', ')}`)
    failed = true
    continue
  }

  const slug = kebab(name)
  const tmp = path.join(tmpBase, slug)
  fs.rmSync(tmp, { recursive: true, force: true })
  fs.mkdirSync(tmp, { recursive: true })

  fs.writeFileSync(path.join(tmp, 'index.html'), `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${slug}</title>
</head>
<body>
<div id="app"></div>
<script type="module" src="./main.ts"></script>
</body>
</html>
`)

  fs.writeFileSync(path.join(tmp, 'main.ts'), `import { createApp } from 'vue'
import Widget from '@/widgets/${name}.vue'
import '@/assets/index.css'

createApp(Widget).mount('#app')
`)

  await build({
    configFile: false,
    root: tmp,
    base: './',
    publicDir: false,
    logLevel: 'warn',
    resolve: { alias: { '@': path.join(root, 'src') } },
    plugins: [vue(), tailwindcss(), viteSingleFile()],
    build: {
      outDir: path.join(tmp, 'out'),
      emptyOutDir: true,
    },
  })

  const html = fs.readFileSync(path.join(tmp, 'out', 'index.html'), 'utf8')
  const target = path.join(outDir, `${slug}.html`)
  fs.writeFileSync(target, html)
  console.log(`${path.relative(root, target)}  ${(Buffer.byteLength(html) / 1024).toFixed(0)} kB`)
  fs.rmSync(tmp, { recursive: true, force: true })
}

fs.rmSync(tmpBase, { recursive: true, force: true })
if (failed)
  process.exitCode = 1
