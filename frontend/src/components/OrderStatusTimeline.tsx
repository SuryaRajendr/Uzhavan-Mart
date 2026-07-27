import { OrderHistoryEntry, OrderStatus } from '../types/orders'

const steps: { status: Exclude<OrderStatus, 'cancelled'>; label: string }[] = [
  { status: 'pending', label: 'Order Placed' },
  { status: 'confirmed', label: 'Order Confirmed' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'out_for_delivery', label: 'Out for Delivery' },
  { status: 'delivered', label: 'Delivered' },
]

const indexFor = (status: OrderStatus) => steps.findIndex((step) => step.status === status)

export function formatOrderStatus(status: OrderStatus) {
  return status === 'out_for_delivery' ? 'Out for Delivery' : `${status.charAt(0).toUpperCase()}${status.slice(1)}`
}

export function OrderStatusTimeline({ status, history = [] }: { status: OrderStatus; history?: OrderHistoryEntry[] }) {
  if (status === 'cancelled') {
    return <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">This order was cancelled.</div>
  }
  const activeIndex = indexFor(status)
  return (
    <ol className="space-y-4">
      {steps.map((step, index) => {
        const completed = index <= activeIndex
        const historyEntry = history.find((entry) => entry.status === step.status)
        return (
          <li key={step.status} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${completed ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{completed ? '✓' : index + 1}</span>
              {index < steps.length - 1 ? <span className={`mt-1 h-6 w-0.5 ${index < activeIndex ? 'bg-emerald-600' : 'bg-slate-200'}`} /> : null}
            </div>
            <div className="pt-0.5">
              <p className={completed ? 'font-semibold text-slate-900' : 'font-medium text-slate-500'}>{step.label}</p>
              {historyEntry ? <p className="mt-0.5 text-xs text-slate-500">{new Date(historyEntry.updated_at).toLocaleString()}</p> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
