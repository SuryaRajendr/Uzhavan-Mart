import { useEffect, useState } from 'react'
import { authApi } from '../services/api'

interface DeliveryDashboardResponse {
  message: string
  delivery_id: string
}

interface DeliveryDashboardPageProps {
  token: string
  onLogout: () => void
}

export function DeliveryDashboardPage({ token, onLogout }: DeliveryDashboardPageProps) {
  const [data, setData] = useState<DeliveryDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    authApi.profile(token)
      .then(() => authApi.getDeliveryDashboard(token))
      .then((result) => setData(result))
      .catch(() => setError('Unable to load delivery dashboard'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="min-h-screen bg-slate-50 px-4 py-10">Loading delivery dashboard...</div>
  if (error || !data) return <div className="min-h-screen bg-slate-50 px-4 py-10"><div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">{error || 'Dashboard not available'}</div></div>

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-md space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="inline-flex items-center rounded-full bg-amber-100 px-4 py-1 text-sm font-semibold text-amber-700">
          Role: Delivery
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">Delivery Dashboard</h1>
        <p className="text-sm text-slate-600">{data.message}</p>
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-amber-50 p-4">
          <p className="text-sm text-slate-700"><span className="font-semibold">Delivery ID:</span> {data.delivery_id}</p>
        </div>
        <button onClick={onLogout} className="w-full rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-700">Logout</button>
      </div>
    </div>
  )
}
