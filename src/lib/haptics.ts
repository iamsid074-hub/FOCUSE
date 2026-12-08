/**
 * Triggers subtle mobile tactile feedback where supported (Android Chrome / PWA).
 * Safely no-ops on desktop and unsupported browsers (e.g. iOS Safari).
 */
export function triggerHaptic(pattern: number | number[] = 12) {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration calls
  }
}
