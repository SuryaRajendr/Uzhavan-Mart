import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cartApi, catalogApi } from '../services/api'
import { ProductItem } from '../types/catalog'
import { getAuthenticatedCustomerId } from '../utils/jwt'

interface ProductDetail {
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
  category_name: string
}

export function ProductDetailPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [relatedProducts, setRelatedProducts] = useState<ProductItem[]>([])
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [detail, related] = await Promise.all([
          catalogApi.getProductDetails(Number(productId)),
          catalogApi.getRelatedProducts(Number(productId)),
        ])
        setProduct(detail)
        setRelatedProducts(related)
      } catch {
        setError('Unable to load this product right now.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [productId])

  const handleAddToCart = async () => {
    if (!product) return

    const customerId = getAuthenticatedCustomerId()
    if (!customerId) {
      setMessage('Please sign in to add items to your cart.')
      navigate(`/login?redirect=/product/${product.id}`)
      return
    }

    try {
      setAdding(true)
      await cartApi.addItem({ customer_id: customerId, product_id: product.id, quantity })
      setMessage('Added to cart successfully.')
    } catch {
      setMessage('Unable to add item to cart.')
    } finally {
      setAdding(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-slate-50 p-6 text-sm text-slate-500">Loading product details...</div>
  }

  if (error || !product) {
    return <div className="min-h-screen bg-slate-50 p-6 text-sm text-rose-600">{error || 'Product not found.'}</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-600">Village Fresh Farm</p>
            <h1 className="text-2xl font-semibold text-slate-900">Product details</h1>
          </div>
          <div className="flex gap-2">
            <Link to="/home" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Back to home</Link>
            <Link to="/cart" className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">View cart</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white p-3 shadow-sm">
              <img src={product.images[0] || product.product_image} alt={product.product_name} className="h-[320px] w-full rounded-[1.25rem] object-cover sm:h-[420px]" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {product.images.map((image, index) => (
                <img key={`${product.id}-${index}`} src={image} alt={`${product.product_name}-${index + 1}`} className="h-24 w-full rounded-2xl object-cover" />
              ))}
            </div>
          </div>

          <div className="space-y-5 rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-600">{product.category_name}</p>
              <h2 className="text-3xl font-semibold text-slate-900">{product.product_name}</h2>
              <p className="text-sm text-slate-600">{product.description}</p>
            </div>
            <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <div className="flex items-center justify-between"><span>Price</span><span className="font-semibold text-emerald-700">₹{product.price}</span></div>
              <div className="flex items-center justify-between"><span>Unit</span><span>{product.unit}</span></div>
              <div className="flex items-center justify-between"><span>Stock</span><span>{product.stock} available</span></div>
            </div>
            <div className="space-y-2 rounded-2xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-800">Freshness</p>
              <p className="text-sm text-slate-600">{product.freshness_info || 'Collected and packed with care.'}</p>
              <p className="text-sm font-semibold text-slate-800">Delivery</p>
              <p className="text-sm text-slate-600">{product.delivery_availability || 'Flexible delivery available in your area.'}</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm font-semibold text-slate-700">Qty</label>
              <select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} className="rounded-full border border-slate-200 px-3 py-2 text-sm">
                {[1, 2, 3, 4, 5].map((option) => (<option key={option} value={option}>{option}</option>))}
              </select>
            </div>
            {message && <p className="text-sm text-emerald-700">{message}</p>}
            <div className="flex flex-wrap gap-3">
              <button onClick={handleAddToCart} disabled={adding} className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-70">{adding ? 'Adding...' : 'Add to cart'}</button>
              <button className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Buy now</button>
            </div>
          </div>
        </div>

        <section className="mt-10">
          <h3 className="text-2xl font-semibold text-slate-900">Related products</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {relatedProducts.map((item) => (
              <Link key={item.id} to={`/product/${item.id}`} className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
                <img src={item.product_image} alt={item.product_name} className="h-36 w-full object-cover" />
                <div className="p-4">
                  <h4 className="font-semibold text-slate-900">{item.product_name}</h4>
                  <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
