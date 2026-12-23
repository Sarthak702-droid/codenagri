import confetti from 'canvas-confetti'

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function celebrateVastuCompliant(): void {
  if (prefersReducedMotion()) return

  void confetti({
    particleCount: 55,
    spread: 68,
    startVelocity: 30,
    origin: { x: 0.5, y: 0.35 },
    colors: ['#10B981', '#34D399', '#F59E0B', '#F4F4F5'],
    disableForReducedMotion: true,
    zIndex: 80,
  })
}

export function celebrateCardExport(): void {
  if (prefersReducedMotion()) return

  void confetti({
    particleCount: 36,
    angle: 60,
    spread: 52,
    origin: { x: 0.82, y: 0.72 },
    colors: ['#10B981', '#F59E0B', '#E4E4E7'],
    disableForReducedMotion: true,
    zIndex: 80,
  })
}
