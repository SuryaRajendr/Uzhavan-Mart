export function parseJwt(token: string): { [key: string]: any } | null {
  try {
    const [, payload] = token.split('.')
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decodeURIComponent(escape(decoded)))
  } catch {
    return null
  }
}

export function getAuthenticatedCustomerId(): string | null {
  const token = localStorage.getItem('uzhavan_mart_token')
  if (!token) return null
  const decoded = parseJwt(token)
  return decoded?.sub || decoded?.mobile_number || null
}
