const DEFAULT_SITE_URL = 'https://liennghi.com'

export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXTAUTH_URL,
    process.env.AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    DEFAULT_SITE_URL,
  ]

  for (const candidate of candidates) {
    if (!candidate) continue

    try {
      const url = new URL(candidate)
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return url.origin
      }
    } catch {
      // Thử nguồn cấu hình tiếp theo và luôn kết thúc bằng URL mặc định hợp lệ.
    }
  }

  return DEFAULT_SITE_URL
}

export function getMetadataBase(): URL {
  return new URL(getSiteUrl())
}
