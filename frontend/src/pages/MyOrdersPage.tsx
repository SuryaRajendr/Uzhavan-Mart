import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatOrderStatus } from '../components/OrderStatusTimeline'
import { ordersApi } from '../services/api'
import { CustomerOrder } from '../types/orders'

export function MyOrdersPage({ token }: { token: string }) {
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    ordersApi.getOrders(token).then(setOrders).catch((err) => setError(err.message || 'Unable to load your orders.')).finally(() => setLoading(false))
  }, [token])

  return <div className="min-h-screen bg-slate-50 text-slate-800">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6"><div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-600">Village Fresh Farm</p><h1 className="text-2xl font-bold text-slate-900">My orders</h1></div><Link to="/home" className="text-sm font-semibold text-emerald-700">Continue shopping</Link></div></header>
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {loading ? <div className="rounded-3xl bg-white p-8 text-sm text-slate-500 shadow-sm">Loading your orders...</div> : null}
      {!loading && error ? <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{error}</div> : null}
      {!loading && !error && orders.length === 0 ? <div className="rounded-3xl bg-white p-10 text-center shadow-sm"><h2 className="text-lg font-semibold text-slate-900">No orders yet</h2><p className="mt-2 text-sm text-slate-500">Your placed orders will appear here.</p><Link to="/home" className="mt-5 inline-block rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">Start shopping</Link></div> : null}
      <div className="space-y-4">{orders.map((order) => <article key={order.order_id} onClick={() => navigate(`/my-orders/${order.order_id}`)} className="cursor-pointer rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order #{order.order_id}</p><p className="mt-1 text-sm text-slate-500">{new Date(order.order_date).toLocaleDateString()}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${order.order_status === 'cancelled' ? 'bg-rose-100 text-rose-700' : order.order_status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{formatOrderStatus(order.order_status)}</span></div><div className="mt-4 flex gap-3 overflow-x-auto pb-1">{order.items.slice(0, 4).map((item) => <div key={item.id} className="flex min-w-[180px] items-center gap-3"><img src={item.product_image || 'https://placehold.co/80x80?text=Product'} alt="" className="h-12 w-12 rounded-xl object-cover"/><div><p className="text-sm font-semibold text-slate-800">{item.product_name}</p><p className="text-xs text-slate-500">Qty {item.quantity} · ₹{item.subtotal.toFixed(2)}</p></div></div>)}</div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-sm text-slate-500">{order.payment_method}</span><span className="font-bold text-slate-900">₹{order.grand_total.toFixed(2)} <span className="ml-2 text-sm text-emerald-700">View details →</span></span></div></article>)}</div>
    </main>
  </div>
}
