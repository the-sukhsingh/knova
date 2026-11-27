export function safeAuthNext(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return '/profile'
  try {
    const url = new URL(value, 'https://commonroom.local')
    if (url.origin !== 'https://commonroom.local' || /^\/auth(?:\/|$)/.test(url.pathname)) return '/profile'
    return `${url.pathname}${url.search}${url.hash}`
  } catch { return '/profile' }
}
