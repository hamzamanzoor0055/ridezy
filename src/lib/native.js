import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

/** True only inside the Capacitor native shell (Android / iOS), false in browsers. */
export function isNativeApp() {
  return Capacitor.isNativePlatform()
}

/**
 * Matches the Android status bar background and icon contrast to the current
 * Ridezy theme (`dark` obsidian vs `light` slate/white). No-ops on web.
 */
export async function syncNativeStatusBar(theme) {
  if (!Capacitor.isNativePlatform()) return
  const isDark = theme === 'dark'
  try {
    await StatusBar.setOverlaysWebView({ overlay: false })
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light })
    await StatusBar.setBackgroundColor({ color: isDark ? '#09090b' : '#ffffff' })
  } catch {
    // Ignore on platforms or WebViews where StatusBar customization is unavailable.
  }
}
