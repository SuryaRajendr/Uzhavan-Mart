import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { catalogApi } from '../services/api'
import { CategoryItem, ProductItem } from '../types/catalog'
import { CategoryCard } from '../components/CategoryCard'
import { ProductCard } from '../components/ProductCard'

const categoryHighlights = [
  'Fresh from local farms',
  'Same-day neighborhood delivery',
  'Trusted by village households',
]

export function HomePage() {
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [featuredProducts, setFeaturedProducts] = useState<ProductItem[]>([])
  const [popularProducts, setPopularProducts] = useState<ProductItem[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<{ categories: CategoryItem[]; products: ProductItem[] }>({ categories: [], products: [] })
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [categoryData, featuredData, popularData] = await Promise.all([
          catalogApi.getCategories(),
          catalogApi.getFeaturedProducts(),
          catalogApi.getPopularProducts(),
        ])
        setCategories(categoryData)
        setFeaturedProducts(featuredData)
        setPopularProducts(popularData)
      } catch (err) {
        setError('Unable to load the marketplace right now. Please try again later.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (!searchTerm.trim()) {
        setSearchResults({ categories: [], products: [] })
        return
      }

      try {
        setSearching(true)
        const data = await catalogApi.search(searchTerm)
        setSearchResults(data)
      } catch {
        setSearchResults({ categories: [], products: [] })
      } finally {
        setSearching(false)
      }
    }, 250)

    return () => window.clearTimeout(timer)
  }, [searchTerm])

  const summaryText = useMemo(() => {
    if (searchTerm.trim()) {
      return `Showing results for “${searchTerm}”`
    }
    return 'Fresh produce, dairy, poultry, and seafood from trusted village farms.'
  }, [searchTerm])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-600">Village Fresh Farm</p>
            <h1 className="text-2xl font-semibold text-slate-900">Farm-to-door grocery hub</h1>
          </div>
          <nav className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-600">
            <a href="#categories" className="transition hover:text-emerald-600">Categories</a>
            <a href="#featured" className="transition hover:text-emerald-600">Featured</a>
            <a href="#popular" className="transition hover:text-emerald-600">Popular</a>
            <Link to="/login" className="rounded-full bg-emerald-600 px-4 py-2 text-white transition hover:bg-emerald-700">Sign in</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="grid gap-6 rounded-[2rem] bg-gradient-to-br from-emerald-600 via-green-600 to-lime-500 p-6 text-white shadow-xl shadow-emerald-200 lg:grid-cols-[1.2fr_0.8fr] lg:p-10">
          <div className="flex flex-col justify-center gap-4">
            <div className="inline-flex w-fit items-center rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur">
              Freshly sourced from local villages
            </div>
            <h2 className="text-3xl font-semibold sm:text-4xl">Delivering the best of the farm right to your doorstep.</h2>
            <p className="max-w-2xl text-sm text-emerald-50 sm:text-base">Explore dairy, poultry, eggs, fish, prawns, crab, and meats in a simple shopping experience built for everyday convenience.</p>
            <div className="flex flex-wrap gap-3">
              <a href="#categories" className="rounded-full bg-white px-4 py-2 font-semibold text-emerald-700 transition hover:bg-emerald-50">Browse categories</a>
              <a href="#featured" className="rounded-full border border-white/60 px-4 py-2 font-semibold text-white transition hover:bg-white/10">View featured items</a>
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-white/30 bg-white/10 p-4 backdrop-blur">
            <div className="flex flex-col gap-3">
              {categoryHighlights.map((item) => (
                <div key={item} className="rounded-2xl bg-white/15 p-3 text-sm font-medium">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <label className="mb-3 block text-sm font-semibold text-slate-700" htmlFor="search">Search farm products</label>
          <input
            id="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by product or category"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none ring-0 transition focus:border-emerald-500 focus:bg-white"
          />
          <p className="mt-3 text-sm text-slate-500">{summaryText}</p>

          {searchTerm.trim() && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              {searching ? (
                <p className="text-sm text-slate-600">Searching...</p>
              ) : searchResults.categories.length === 0 && searchResults.products.length === 0 ? (
                <p className="text-sm text-slate-600">No results found for your search.</p>
              ) : (
                <div className="space-y-4">
                  {searchResults.categories.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-700">Matching categories</h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {searchResults.categories.map((category) => (
                          <Link key={category.id} to={`/category/${category.id}`} className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
                            {category.category_name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.products.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-700">Matching products</h3>
                      <div className="mt-2 grid gap-3 md:grid-cols-2">
                        {searchResults.products.map((product) => (
                          <div key={product.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                            <p className="font-semibold text-slate-900">{product.product_name}</p>
                            <p className="mt-1 text-sm text-slate-500">{product.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        <section id="categories" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-600">Shop by category</p>
              <h2 className="text-2xl font-semibold text-slate-900">Browse fresh categories</h2>
            </div>
          </div>

          {loading ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading categories...</div>
          ) : error ? (
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-600">{error}</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          )}
        </section>

        <section id="featured" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-600">Featured products</p>
              <h2 className="text-2xl font-semibold text-slate-900">Picked for you</h2>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        <section id="popular" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-600">Popular products</p>
              <h2 className="text-2xl font-semibold text-slate-900">Most-loved essentials</h2>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {popularProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-sm text-slate-600 sm:px-6 lg:px-8">
          <p className="font-semibold text-slate-900">Village Fresh Farm Delivery Platform</p>
          <p>Fresh products delivered from village farms to your home with reliable service and attractive pricing.</p>
        </div>
      </footer>
    </div>
  )
}
