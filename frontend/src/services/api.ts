const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'

async function request<T>(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(body.detail || 'Server error')
  }
  return body as T
}

export const authApi = {
  register: (payload: any) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  requestOtp: (payload: any) => request('/auth/request-otp', { method: 'POST', body: JSON.stringify(payload) }),
  verifyOtp: (payload: any) => request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload) }),
  profile: (token: string) => request('/customer/profile', { headers: { Authorization: `Bearer ${token}` } }),
  getAdminDashboard: (token: string) => request('/admin/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
  getDeliveryDashboard: (token: string) => request('/delivery/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
}
