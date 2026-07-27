export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled'

export interface OrderItem {
  id: number
  product_id: number
  product_name: string
  product_image?: string | null
  quantity: number
  unit_price: number
  subtotal: number
}

export interface OrderHistoryEntry {
  status: OrderStatus
  updated_at: string
}

export interface CustomerOrder {
  order_id: number
  order_date: string
  total_amount: number
  delivery_charge: number
  grand_total: number
  payment_method: string
  order_status: OrderStatus
  items: OrderItem[]
}

export interface OrderDetail extends CustomerOrder {
  customer_name: string
  mobile_number: string
  delivery_address: string
  notes?: string | null
  status_history: OrderHistoryEntry[]
}
