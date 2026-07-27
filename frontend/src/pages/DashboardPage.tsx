import { useEffect, useState } from 'react'
import { CustomerProfile } from '../types/auth'
import { authApi } from '../services/api'
import { Link } from 'react-router-dom'

interface DashboardPageProps {
  token: string | null
  onLogout: () => void
}

export function DashboardPage({ token, onLogout }: DashboardPageProps) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    authApi.profile(token)
      .then((data) => setProfile(data))
      .catch(() => setError('Unable to load profile'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) {
    return <div className="min-h-screen bg-slate-50 px-4 py-10">Loading dashboard...</div>
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50">
          <p className="text-center text-sm text-rose-600">{error || 'Please login to access the dashboard.'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-md space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50">
        <div className="space-y-3">
          <div className="inline-flex items-center rounded-full bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-700">
            Role: Customer
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">Hello, {profile.full_name}</h1>
          <p className="text-sm text-slate-600">Welcome to your customer dashboard. Manage orders, view products, and track deliveries from here.</p>
        </div>

        <div className="space-y-3 rounded-3xl border border-slate-200 bg-emerald-50 p-4">
          <p className="text-sm text-slate-700"><span className="font-semibold">Customer ID:</span> {profile.customer_id}</p>
          <p className="text-sm text-slate-700"><span className="font-semibold">Mobile:</span> {profile.mobile_number}</p>
          <p className="text-sm text-slate-700"><span className="font-semibold">Email:</span> {profile.email}</p>
          <p className="text-sm text-slate-700"><span className="font-semibold">Village:</span> {profile.village}</p>
        </div>

        <Link to="/my-orders" className="block w-full rounded-2xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-emerald-700">View my orders</Link>

        <button
          onClick={onLogout}
          className="w-full rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
        >
          Logout
        </button>
      </div>
    </div>
  )
}
