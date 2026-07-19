import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cartApi } from '../services/api'
import { CartItem, CheckoutPayload } from '../types/cart'
import { getAuthenticatedCustomerId } from '../utils/jwt'

const DELIVERY_CHARGE = 30

export function CartPage() {
  const navigate = useNavigate()
  const customerId = getAuthenticatedCustomerId()
  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checkoutState, setCheckoutState] = useState<'idle' | 'submitting' | 'success'>('idle')
  const [checkoutMessage, setCheckoutMessage] = useState('')
  const [lastOrderId, setLastOrderId] = useState<number | null>(null)
  const [form, setForm] = useState<CheckoutPayload>({
    customer_id: 'guest-user',
    customer_name: '',
    mobile_number: '',
    address: '',
    notes: '',
  })

  const loadCart = async () => {
    if (!customerId) return

    try {
      setLoading(true)
      const data = await cartApi.getItems(customerId)
      setItems(data)
    } catch {
      setError('Unable to load your cart right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!customerId) {
      navigate('/login?redirect=/cart')
      return
    }

    loadCart()
  }, [customerId, navigate])

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0), [items])
  const totalItems = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items])
  const grandTotal = subtotal + DELIVERY_CHARGE

  const updateQuantity = async (cartId: number, quantity: number) => {
    try {
      await cartApi.updateItem(cartId, { quantity })
      await loadCart()
    } catch {
      setError('Unable to update quantity.')
    }
  }

  const removeItem = async (cartId: number) => {
    try {
      await cartApi.removeItem(cartId)
      await loadCart()
    } catch {
      setError('Unable to remove item from cart.')
    }
  }

  const submitCheckout = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!customerId) {
      setError('Please sign in to place your order.')
      navigate('/login?redirect=/cart')
      return
    }

    try {
      setCheckoutState('submitting')
      setError('')
      const response = await cartApi.checkout({ ...form, customer_id: customerId })
      setLastOrderId(response.order_id)
      setCheckoutMessage(`Order placed successfully. Your order ID is #${response.order_id}.`)
      setCheckoutState('success')
      setItems([])
    } catch (err) {
      setCheckoutState('idle')
      setError(err instanceof Error ? err.message : 'Unable to place order.')
    }
  }

  const handlePayment = async () => {
    if (!lastOrderId) return
    try {
      const response = await cartApi.payOrder(lastOrderId)
      setCheckoutMessage(`${response.message} Order status: ${response.status}.`)
      const invoice = await cartApi.downloadInvoice(lastOrderId)
      const blob = new Blob([invoice], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `invoice-${lastOrderId}.html`
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete payment.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-600">Village Fresh Farm</p>
            <h1 className="text-2xl font-semibold text-slate-900">Your cart</h1>
          </div>
          <Link to="/home" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Continue shopping</Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading cart...</div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-600">{error}</div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Your cart is empty. Start adding fresh products to build your order.</div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
                  <img src={item.product.product_image} alt={item.product.product_name} className="h-28 w-full rounded-2xl object-cover sm:w-28" />
                  <div className="flex-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="font-semibold text-slate-900">{item.product.product_name}</h2>
                        <p className="text-sm text-slate-500">{item.product.description}</p>
                      </div>
                      <p className="font-semibold text-emerald-700">₹{item.product.price}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <select value={item.quantity} onChange={(event) => updateQuantity(item.id, Number(event.target.value))} className="rounded-full border border-slate-200 px-3 py-2 text-sm">
                        {[1, 2, 3, 4, 5].map((option) => (<option key={option} value={option}>{option}</option>))}
                      </select>
                      <button onClick={() => removeItem(item.id)} className="text-sm font-semibold text-rose-600">Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Cart summary</h2>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="flex items-center justify-between"><span>Total items</span><span>{totalItems}</span></div>
                <div className="flex items-center justify-between"><span>Subtotal</span><span>₹{subtotal}</span></div>
                <div className="flex items-center justify-between"><span>Delivery charge</span><span>₹{DELIVERY_CHARGE}</span></div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900"><span>Grand total</span><span>₹{grandTotal}</span></div>
              </div>

              <form onSubmit={submitCheckout} className="mt-6 space-y-3">
                <input required value={form.customer_name} onChange={(event) => setForm({ ...form, customer_name: event.target.value })} className="w-full rounded-full border border-slate-200 px-4 py-3 text-sm" placeholder="Your name" />
                <input required value={form.mobile_number} onChange={(event) => setForm({ ...form, mobile_number: event.target.value })} className="w-full rounded-full border border-slate-200 px-4 py-3 text-sm" placeholder="Mobile number" />
                <textarea required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} className="w-full rounded-[1.2rem] border border-slate-200 px-4 py-3 text-sm" rows={3} placeholder="Delivery address" />
                <textarea value={form.notes || ''} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="w-full rounded-[1.2rem] border border-slate-200 px-4 py-3 text-sm" rows={2} placeholder="Delivery notes" />
                <button disabled={checkoutState === 'submitting'} className="w-full rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70">
                  {checkoutState === 'submitting' ? 'Placing order...' : 'Proceed to checkout'}
                </button>
              </form>

              {checkoutState === 'success' && checkoutMessage ? (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{checkoutMessage}</div>
              ) : null}

              {lastOrderId ? (
                <button onClick={handlePayment} className="mt-4 w-full rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
                  Pay & download invoice
                </button>
              ) : null}

              <div className="mt-4 flex flex-col gap-3">
                <Link to="/home" className="rounded-full border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Continue shopping</Link>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}
