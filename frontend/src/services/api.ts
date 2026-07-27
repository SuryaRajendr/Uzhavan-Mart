import { CustomerProfile, OTPRequestResponse, TokenResponse } from '../types/auth'
import { CategoryItem, ProductItem, SearchCatalogResponse } from '../types/catalog'
import { CheckoutPayload } from '../types/cart'

export interface CartItemPayload {
  customer_id: string
  product_id: number
  quantity: number
}

export interface CartUpdatePayload {
  quantity: number
}

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'

function extractErrorMessage(body: unknown, fallback = 'Server error') {
  if (!body) return fallback

  if (typeof body === 'string') return body

  if (typeof body === 'object') {
    const detail = (body as { detail?: unknown }).detail

    if (Array.isArray(detail)) {
      const messages = detail
        .map((entry) => {
          if (typeof entry === 'object' && entry !== null) {
            const candidate = entry as { msg?: string; loc?: unknown[]; type?: string }
            if (candidate.msg) return candidate.msg
            const path = candidate.loc?.filter((item) => typeof item === 'string').join('.')
            if (path) return `${path}: validation failed`
          }
          return null
        })
        .filter(Boolean) as string[]

      if (messages.length) return messages.join(' • ')
    }

    if (typeof detail === 'string') return detail

    if (typeof body === 'object' && body !== null) {
      const record = body as Record<string, unknown>
      if (typeof record.message === 'string') return record.message
      if (typeof record.error === 'string') return record.error
    }
  }

  return fallback
}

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
    throw new Error(extractErrorMessage(body, 'Server error'))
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
  getProductDetails: (productId: number) => request<any>(`/products/${productId}`),
  getRelatedProducts: (productId: number) => request<ProductItem[]>(`/products/${productId}/related-products`),
}

export const cartApi = {
  addItem: (payload: CartItemPayload) => request<any>('/cart', { method: 'POST', body: JSON.stringify(payload) }),
  getItems: (customerId: string) => request<any[]>(`/cart/${encodeURIComponent(customerId)}`),
  updateItem: (cartId: number, payload: CartUpdatePayload) => request<any>(`/cart/${cartId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  removeItem: (cartId: number) => request<any>(`/cart/${cartId}`, { method: 'DELETE' }),
  checkout: (payload: CheckoutPayload) => request<any>('/orders/checkout', { method: 'POST', body: JSON.stringify(payload) }),
  payOrder: (orderId: number) => request<any>(`/orders/${orderId}/pay`, { method: 'POST' }),
  downloadInvoice: (orderId: number) => fetch(`${API_BASE}/orders/${orderId}/invoice`).then(async (response) => {
    const text = await response.text()
    if (!response.ok) {
      throw new Error(text || 'Unable to download invoice')
    }
    return text
  }),
}

export const ordersApi = {
  getOrders: (token: string) => request<any[]>('/customer/orders', { headers: { Authorization: `Bearer ${token}` } }),
  getOrder: (orderId: number, token: string) => request<any>(`/customer/orders/${orderId}`, { headers: { Authorization: `Bearer ${token}` } }),
  trackOrder: (orderId: number, token: string) => request<any>(`/customer/orders/${orderId}/tracking`, { headers: { Authorization: `Bearer ${token}` } }),
  cancelOrder: (orderId: number, token: string) => request<any>(`/customer/orders/${orderId}/cancel`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
  reorder: (orderId: number, token: string) => request<any[]>(`/customer/orders/${orderId}/reorder`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
}
