import type { Category, Product, ProductInput } from '../types/product'
import { apiRequest } from './api'

/** Forma en que la API entrega un producto. */
interface ProductoApi {
  codigo: string
  nombre: string
  descripcion: string
  precio: number
  imagenUrl: string
  activo: boolean
  categoria: Category
  stock: number
  stockCritico: number | null
  stockBajo: boolean
}

function desdeApi(p: ProductoApi): Product {
  return {
    codigo: p.codigo,
    categoria: p.categoria.nombre,
    categoriaId: p.categoria.id,
    nombre: p.nombre,
    precio: p.precio,
    descripcion: p.descripcion,
    imagen: p.imagenUrl,
    activo: p.activo,
    stock: p.stock,
    stockCritico: p.stockCritico ?? null,
    stockBajo: p.stockBajo,
  }
}

function haciaApi(p: ProductInput) {
  return {
    codigo: p.codigo,
    categoriaId: p.categoriaId,
    nombre: p.nombre,
    precio: p.precio,
    descripcion: p.descripcion,
    imagenUrl: p.imagen,
    activo: p.activo,
    stock: p.stock,
    stockCritico: p.stockCritico,
  }
}

interface ProductFilters {
  q?: string
  categoriaId?: number
  /** Solo un administrador o vendedor puede pedir productos desactivados. */
  incluirInactivos?: boolean
}

export async function getProducts(filtros: ProductFilters = {}): Promise<Product[]> {
  const params = new URLSearchParams()
  if (filtros.q) params.set('q', filtros.q)
  if (filtros.categoriaId) params.set('categoriaId', String(filtros.categoriaId))
  if (filtros.incluirInactivos) params.set('incluirInactivos', 'true')
  const query = params.toString()
  const productos = await apiRequest<ProductoApi[]>(`/api/productos${query ? `?${query}` : ''}`)
  return productos.map(desdeApi)
}

export async function createProduct(producto: ProductInput): Promise<Product> {
  return desdeApi(await apiRequest<ProductoApi>('/api/productos', { method: 'POST', body: haciaApi(producto) }))
}

export async function updateProduct(codigo: string, producto: ProductInput): Promise<Product> {
  return desdeApi(await apiRequest<ProductoApi>(`/api/productos/${encodeURIComponent(codigo)}`, {
    method: 'PUT',
    body: haciaApi(producto),
  }))
}

/**
 * Elimina un producto. Si ya tiene pedidos, el backend lo desactiva en vez de borrarlo
 * y devuelve el producto actualizado; si se borró, devuelve `null`.
 */
export async function deleteProduct(codigo: string): Promise<Product | null> {
  const resultado = await apiRequest<ProductoApi | undefined>(
    `/api/productos/${encodeURIComponent(codigo)}`,
    { method: 'DELETE' },
  )
  return resultado ? desdeApi(resultado) : null
}
