import { useEffect, useState } from 'react'
import { authApi } from '../services/api'

interface AdminDashboardResponse {
  message: string
  customers: number
  delivery_men: number
}

interface AdminDashboardPageProps {
  token: string
  onLogout: () => void
}

export function AdminDashboardPage({ token, onLogout }: AdminDashboardPageProps) {
  const [data, setData] = useState<AdminDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    authApi.profile(token)
      .then(() => authApi.getAdminDashboard(token))
      .then((result) => setData(result))
      .catch(() => setError('Unable to load admin dashboard'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="min-h-screen bg-slate-50 px-4 py-10">Loading admin dashboard...</div>
  if (error || !data) return <div className="min-h-screen bg-slate-50 px-4 py-10"><div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">{error || 'Dashboard not available'}</div></div>

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-md space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="inline-flex items-center rounded-full bg-sky-100 px-4 py-1 text-sm font-semibold text-sky-700">
          Role: Admin
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">Admin Dashboard</h1>
        <p className="text-sm text-slate-600">{data.message}</p>
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-emerald-50 p-4">
          <p className="text-sm text-slate-700"><span className="font-semibold">Customers:</span> {data.customers}</p>
          <p className="text-sm text-slate-700"><span className="font-semibold">Delivery Men:</span> {data.delivery_men}</p>
        </div>
        <button onClick={onLogout} className="w-full rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-700">Logout</button>
      </div>
    </div>
  )
}
