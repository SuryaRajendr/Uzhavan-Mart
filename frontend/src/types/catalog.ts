export interface CategoryItem {
  id: number
  category_name: string
  category_image: string
  status: string
  product_count: number
}

export interface ProductItem {
  id: number
  category_id: number
  product_name: string
  description: string
  product_image: string
  price: number
  stock: number
  unit: string
  is_featured: boolean
  status: string
}

export interface SearchCatalogResponse {
  categories: CategoryItem[]
  products: ProductItem[]
}
