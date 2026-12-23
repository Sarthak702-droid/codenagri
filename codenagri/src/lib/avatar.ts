const avatarCache = new Map<string, string>()

export function buildInitialsSvgDataUrl(
  login: string,
  name: string | null = null,
): string {
  const source = (name?.trim() || login || 'GH').replace(/^@+/, '')
  const parts = source.split(/\s+/).filter(Boolean)
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : source.slice(0, 2).toUpperCase()
  const safe = initials.replace(/[^A-Z0-9]/g, '') || 'GH'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" rx="24" fill="#18181B"/><text x="80" y="98" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="56" font-weight="600" fill="#E4E4E7">${safe}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function isAbortLike(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  )
}

function tryImageCanvasDataUrl(url: string): Promise<string | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null)
  }
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const size = Math.min(240, Math.max(64, img.naturalWidth || 160))
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }
        ctx.drawImage(img, 0, 0, size, size)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}

export async function fetchAvatarDataUrl(
  avatarUrl: string,
  login: string,
  name: string | null = null,
  signal?: AbortSignal,
): Promise<string> {
  const fallback = buildInitialsSvgDataUrl(login, name)
  if (!avatarUrl) return fallback
  const cached = avatarCache.get(avatarUrl)
  if (cached) return cached

  const sizedUrl = avatarUrl.includes('?')
    ? `${avatarUrl}&s=240`
    : `${avatarUrl}?s=240`

  // Attempt 1: CORS fetch -> Blob -> Data URL (preserves crisp photo for html-to-image export)
  try {
    const res = await fetch(sizedUrl, { mode: 'cors', signal })
    if (res.ok) {
      const blob = await res.blob()
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onloadend = () => {
          if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
            resolve(reader.result)
          } else {
            reject(new Error('Failed to read avatar'))
          }
        }
        reader.onerror = () => reject(new Error('Avatar read failed'))
        reader.readAsDataURL(blob)
      })
      avatarCache.set(avatarUrl, dataUrl)
      return dataUrl
    }
  } catch (err) {
    if (isAbortLike(err)) throw err
  }

  // Attempt 2: Image + crossOrigin anonymous -> canvas PNG data URL
  const canvasDataUrl = await tryImageCanvasDataUrl(sizedUrl)
  if (canvasDataUrl && canvasDataUrl.startsWith('data:image/')) {
    avatarCache.set(avatarUrl, canvasDataUrl)
    return canvasDataUrl
  }

  // Do NOT cache fallback initials so a transient failure can retry on next load
  return fallback
}

export function resolveBestAvatarSrc(
  dataUrl: string | undefined,
  remoteUrl: string | undefined,
  login: string,
  name: string | null = null,
): string {
  const isRealDataUrl =
    typeof dataUrl === 'string' &&
    dataUrl.startsWith('data:image/') &&
    !dataUrl.startsWith('data:image/svg+xml')
  if (isRealDataUrl) return dataUrl
  if (remoteUrl && remoteUrl.trim().length > 0) return remoteUrl
  return buildInitialsSvgDataUrl(login, name)
}
