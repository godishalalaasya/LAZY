/**
 * Generate the PWA / Android launcher icons from the same graduation-cap
 * design as `public/favicon.svg`.
 *
 * Usage (from the `frontend/` folder):
 *   node scripts/generate-icons.mjs
 *
 * The script uses `sharp` (a dev dependency) to turn a small SVG into PNGs:
 * - icon-192.png / icon-512.png: rounded green square, transparent corners
 *   ("any" icons used by the install prompt and desktop shortcuts).
 * - icon-maskable-512.png: full-bleed background with the cap shrunk toward
 *   the centre, so Android can crop it into a circle/squircle without cutting
 *   the cap off (the "safe zone" is the middle 80%).
 * - apple-touch-icon.png: 180px full-bleed square; iOS applies its own rounded
 *   corners and does not like transparency.
 *
 * Re-run this after changing the drawing, then commit the PNGs in public/icons.
 */
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(projectRoot, 'public', 'icons')

const gradient = `
  <defs>
    <linearGradient id="study-ai-gradient" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#34d399" />
      <stop offset="1" stop-color="#047857" />
    </linearGradient>
  </defs>
`

// The two white paths from public/favicon.svg: the cap's top and its base.
const cap = `
  <path d="M32 16 11 27l21 11 17-8.9V42h4V27L32 16Z" fill="#ffffff" />
  <path d="M20 35v7c0 4.4 5.4 8 12 8s12-3.6 12-8v-7l-12 6.3L20 35Z" fill="#ffffff" opacity="0.88" />
`

/** A full icon whose corner radius matches the favicon. */
function roundedIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    ${gradient}
    <rect width="64" height="64" rx="15" fill="url(#study-ai-gradient)" />
    ${cap}
  </svg>`
}

/**
 * A full-bleed icon for maskable / Apple touch use. The cap is scaled to 80%
 * around the centre so it stays inside Android's circular safe zone.
 */
function fullBleedIconSvg(scale = 0.8) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    ${gradient}
    <rect width="64" height="64" fill="url(#study-ai-gradient)" />
    <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
      ${cap}
    </g>
  </svg>`
}

const outputs = [
  { file: 'icon-192.png', size: 192, svg: roundedIconSvg() },
  { file: 'icon-512.png', size: 512, svg: roundedIconSvg() },
  { file: 'icon-maskable-512.png', size: 512, svg: fullBleedIconSvg(0.8) },
  { file: 'apple-touch-icon.png', size: 180, svg: fullBleedIconSvg(0.86) },
]

mkdirSync(outDir, { recursive: true })

for (const { file, size, svg } of outputs) {
  // Give the SVG explicit pixel dimensions so sharp renders it at the target
  // size instead of upscaling a 64px bitmap.
  const sizedSvg = svg.replace(
    '<svg ',
    `<svg width="${size}" height="${size}" `,
  )

  await sharp(Buffer.from(sizedSvg)).png().toFile(resolve(outDir, file))
  console.log(`wrote public/icons/${file} (${size}x${size})`)
}
