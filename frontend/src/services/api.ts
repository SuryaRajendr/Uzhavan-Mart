import { CustomerProfile, OTPRequestResponse, TokenResponse } from '../types/auth'
import { CategoryItem, ProductItem, SearchCatalogResponse } from '../types/catalog'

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
    throw new Error((body as { detail?: string }).detail || 'Server error')
  }
  return body as T
}

export const authApi = {
  register: (payload: any) => request<CustomerProfile>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => request<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  requestOtp: (payload: any) => request<OTPRequestResponse>('/auth/request-otp', { method: 'POST', body: JSON.stringify(payload) }),
  verifyOtp: (payload: any) => request<TokenResponse>('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload) }),
  profile: (token: string) => request<CustomerProfile>('/customer/profile', { headers: { Authorization: `Bearer ${token}` } }),
  getAdminDashboard: (token: string) => request<{ message: string; customers: number; delivery_men: number }>('/admin/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
  getDeliveryDashboard: (token: string) => request<{ message: string; delivery_id: string }>('/delivery/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
}

export const catalogApi = {
  getCategories: () => request<CategoryItem[]>('/catalog/categories'),
  getProductsByCategory: (categoryId: number) => request<ProductItem[]>(`/catalog/categories/${categoryId}/products`),
  getFeaturedProducts: () => request<ProductItem[]>('/catalog/featured-products'),
  getPopularProducts: () => request<ProductItem[]>('/catalog/popular-products'),
  search: (query: string) => request<SearchCatalogResponse>(`/catalog/search?query=${encodeURIComponent(query)}`),
}
