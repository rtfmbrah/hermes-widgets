import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const libRoot = process.env.HERMES_WIDGET_LIB || path.join(process.env.HOME, '.hermes', 'widget-lib')
const [sourceArg, slug, outArg] = process.argv.slice(2)
if (!sourceArg || !slug) {
  console.error('Usage: node scripts/build-derived.mjs <source-dir> <slug> [output-html]')
  process.exit(1)
}

const sourceDir = path.resolve(sourceArg)
const outFile = path.resolve(outArg ?? path.join(process.env.HOME, '.hermes', 'widgets', `${slug}.html`))
const tmp = path.join(libRoot, '.build', slug)

if (!fs.existsSync(path.join(sourceDir, 'Widget.vue'))) {
  console.error(`Missing ${path.join(sourceDir, 'Widget.vue')}`)
  process.exit(1)
}

fs.rmSync(tmp, { recursive: true, force: true })
fs.mkdirSync(tmp, { recursive: true })
fs.cpSync(sourceDir, tmp, { recursive: true })

const rel = target => path.relative(tmp, target).replaceAll('\\', '/')
let css = fs.readFileSync(path.join(libRoot, 'src/assets/index.css'), 'utf8')
css = css.replace(
  /@source "\.\.\/widgets";\n@source "\.\.\/showcase";\n@source "\.\.\/components";/,
  `@source "${rel(path.join(libRoot, 'src/components'))}";\n@source ".";`,
)
fs.writeFileSync(path.join(tmp, 'index.css'), css)

fs.writeFileSync(path.join(tmp, 'index.html'), `<!doctype html>
<html lang="en">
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
import Widget from './Widget.vue'
import './index.css'

createApp(Widget).mount('#app')
`)

await build({
  configFile: false,
  root: tmp,
  base: './',
  publicDir: false,
  logLevel: 'warn',
  resolve: { alias: { '@': path.join(libRoot, 'src') } },
  plugins: [vue(), tailwindcss(), viteSingleFile()],
  build: { outDir: path.join(tmp, 'out'), emptyOutDir: true },
})

const html = fs.readFileSync(path.join(tmp, 'out', 'index.html'), 'utf8')
fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, html)
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`${outFile}  ${(Buffer.byteLength(html) / 1024).toFixed(0)} kB`)
