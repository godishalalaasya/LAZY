import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Capacitor wraps the built web app (`frontend/dist`) in a native Android
 * shell. `npx cap sync android` copies the contents of `dist/` into the
 * Android project and keeps native plugins in sync.
 *
 * The same `dist/` build is used by the website and the PWA. Locally and in
 * Capacitor, Vite's base path is `/`; only GitHub Pages uses `/LAZY/`.
 */
const config: CapacitorConfig = {
  // Android application id. It must be unique on the Play Store and is used as
  // the Java package name, so keep it reverse-domain style.
  appId: 'com.studyai.app',
  appName: 'Study.AI',
  webDir: 'dist',
  server: {
    // Serve the bundled files over the secure https://localhost origin so
    // Supabase auth, service workers and microphone APIs behave like the web.
    androidScheme: 'https',
  },
}

export default config
