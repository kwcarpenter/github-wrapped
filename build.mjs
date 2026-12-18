// Bundles everything into dist/index.html, one file with no outside requests.
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const root = new URL('.', import.meta.url).pathname
const js = await build({ entryPoints: [root + 'src/main.js'], bundle: true, minify: true, write: false,
  format: 'esm', loader: { '.json': 'json' } })
const font = readFileSync(root + 'node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2')
const fontExt = readFileSync(root + 'node_modules/@fontsource-variable/archivo/files/archivo-latin-ext-standard-normal.woff2')
const page = readFileSync(root + 'src/index.html', 'utf8')
  .replace('FONT_EXT_DATA', () => fontExt.toString('base64'))
  .replace('FONT_DATA', () => font.toString('base64'))
  .replace('/*SCRIPT*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'))
const out = process.env.PAGE || root + 'dist/index.html'
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, page)
console.log(out, Math.round(page.length / 1024) + ' KB')
