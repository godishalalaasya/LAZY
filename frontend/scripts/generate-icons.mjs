/**
 * Generate the PWA and Android icon / splash images from the same
 * graduation-cap design as `public/favicon.svg`.
 *
 * Usage (from the `frontend/` folder):
 *   node scripts/generate-icons.mjs
 *   npx capacitor-assets generate --android
 *
 * The first command uses `sharp` (a dev dependency) to write PNGs:
 * - public/icons/icon-192.png, icon-512.png: rounded green square, transparent
 *   corners ("any" icons used by the install prompt and desktop shortcuts).
 * - public/icons/icon-maskable-512.png: full-bleed background with the cap
 *   shrunk toward the centre, so Android can crop it into a circle/squircle
 *   without cutting the cap off (the "safe zone" is the middle 80%).
 * - public/icons/apple-touch-icon.png: 180px full-bleed square; iOS applies its
 *   own rounded corners and does not like transparency.
 * - assets/*.png: source images for @capacitor/assets (run the second command
 *   after this one) which fills in the Android launcher icons and splash
 *   screens.
 *
 * Re-run both commands after changing the drawing, then commit the results.
 */
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const webIconsDir = resolve(projectRoot, 'public', 'icons')
const androidAssetsDir = resolve(projectRoot, 'assets')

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

/** Wrap the cap in a group scaled around the centre of the 64x64 viewBox. */
function capScaled(scale) {
  return `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)">${cap}</g>`
}

/** A rounded green square icon (matches the favicon), transparent corners. */
function roundedIconSvg(scale = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    ${gradient}
    <rect width="64" height="64" rx="15" fill="url(#study-ai-gradient)" />
    ${scale === 1 ? cap : capScaled(scale)}
  </svg>`
}

/** A full-bleed gradient square with the cap centred at the given scale. */
function fullBleedIconSvg(scale = 0.8) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    ${gradient}
    <rect width="64" height="64" fill="url(#study-ai-gradient)" />
    ${capScaled(scale)}
  </svg>`
}

/** Just the white cap on a transparent background (Android adaptive foreground). */
function foregroundSvg(scale = 0.62) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    ${capScaled(scale)}
  </svg>`
}

/** Splash screen: brand icon centred on the dark slate background. */
function splashSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    ${gradient}
    <rect width="256" height="256" fill="#0f172a" />
    <g transform="translate(128 128) scale(0.75) translate(-32 -32)">
      <rect width="64" height="64" rx="15" fill="url(#study-ai-gradient)" />
      ${cap}
    </g>
  </svg>`
}

/** Render an SVG string to a PNG at the requested pixel size. */
async function renderPng(svg, size, outFile) {
  // Give the SVG explicit pixel dimensions so sharp renders it at the target
  // size instead of upscaling a 64px bitmap.
  const sizedSvg = svg.replace('<svg ', `<svg width="${size}" height="${size}" `)
  await sharp(Buffer.from(sizedSvg)).png().toFile(outFile)
  console.log(`wrote ${outFile.replace(projectRoot + '\\', '').replace(projectRoot + '/', '')} (${size}x${size})`)
}

mkdirSync(webIconsDir, { recursive: true })
mkdirSync(androidAssetsDir, { recursive: true })

// Browser / PWA icons
await renderPng(roundedIconSvg(), 192, resolve(webIconsDir, 'icon-192.png'))
await renderPng(roundedIconSvg(), 512, resolve(webIconsDir, 'icon-512.png'))
await renderPng(fullBleedIconSvg(0.8), 512, resolve(webIconsDir, 'icon-maskable-512.png'))
await renderPng(fullBleedIconSvg(0.86), 180, resolve(webIconsDir, 'apple-touch-icon.png'))

// Sources for @capacitor/assets (Android launcher icons and splash screens)
await renderPng(roundedIconSvg(), 1024, resolve(androidAssetsDir, 'icon-only.png'))
await renderPng(foregroundSvg(), 1024, resolve(androidAssetsDir, 'icon-foreground.png'))
await renderPng(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${gradient}<rect width="64" height="64" fill="url(#study-ai-gradient)" /></svg>`,
  1024,
  resolve(androidAssetsDir, 'icon-background.png'),
)
await renderPng(splashSvg(), 2732, resolve(androidAssetsDir, 'splash.png'))
await renderPng(splashSvg(), 2732, resolve(androidAssetsDir, 'splash-dark.png'))
