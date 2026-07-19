export interface CartProduct {
  id: number
  category_id: number
  product_name: string
  description: string
  product_image: string
  images: string[]
  price: number
  stock: number
  unit: string
  freshness_info?: string | null
  delivery_availability?: string | null
  is_featured: boolean
  status: string
}

export interface CartItem {
  id: number
  customer_id: string
  product_id: number
  quantity: number
  product: CartProduct
}

export interface CheckoutPayload {
  customer_id: string
  customer_name: string
  mobile_number: string
  address: string
  notes?: string
}
