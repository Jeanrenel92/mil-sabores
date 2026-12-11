export interface Category {
  id: number
  nombre: string
}

/** Producto tal como lo usan las pantallas (el servicio lo adapta desde la API). */
export interface Product {
  codigo: string
  categoria: string
  categoriaId: number
  nombre: string
  precio: number
  descripcion: string
  imagen: string
  activo: boolean
  /** Unidades disponibles. */
  stock: number
  /** Nivel desde el cual se avisa que queda poco; null = sin alerta. */
  stockCritico: number | null
  /** El backend lo calcula: stock <= stockCritico. */
  stockBajo: boolean
}

/** Datos que se envían para crear o editar un producto. */
export interface ProductInput {
  codigo: string
  categoriaId: number
  nombre: string
  precio: number
  descripcion: string
  imagen: string
  /** false = el producto no se muestra en la tienda. */
  activo: boolean
  stock: number
  stockCritico: number | null
}
