import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { catalogApi } from '../services/api'
import { CategoryItem, ProductItem } from '../types/catalog'
import { ProductCard } from '../components/ProductCard'

export function CategoryPage() {
  const { categoryId } = useParams()
  const [products, setProducts] = useState<ProductItem[]>([])
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [categoryData, productData] = await Promise.all([
          catalogApi.getCategories(),
          catalogApi.getProductsByCategory(Number(categoryId)),
        ])
        setCategories(categoryData)
        setProducts(productData)
      } catch {
        setError('Unable to load products for this category.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [categoryId])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-600">Village Fresh Farm</p>
            <h1 className="text-2xl font-semibold text-slate-900">Category products</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/home" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">Back to home</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((category) => (
            <Link key={category.id} to={`/category/${category.id}`} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${Number(categoryId) === category.id ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700'}`}>
              {category.category_name}
            </Link>
          ))}
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading products...</div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-600">{error}</div>
        ) : products.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No products available in this category yet.</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
