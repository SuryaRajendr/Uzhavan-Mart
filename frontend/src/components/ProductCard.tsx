import { Link } from 'react-router-dom'
import { ProductItem } from '../types/catalog'

interface ProductCardProps {
  product: ProductItem
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
      <Link to={`/product/${product.id}`}>
        <img src={product.product_image} alt={product.product_name} className="h-44 w-full object-cover" />
      </Link>
      <div className="space-y-3 p-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{product.product_name}</h3>
          <p className="mt-1 text-sm text-slate-500">{product.description}</p>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-emerald-700">₹{product.price}</span>
          <span className="text-slate-500">{product.unit}</span>
        </div>
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>Stock: {product.stock}</span>
          <Link to={`/product/${product.id}`} className="rounded-full bg-emerald-600 px-3 py-2 font-semibold text-white transition hover:bg-emerald-700">View details</Link>
        </div>
      </div>
    </div>
  )
}
