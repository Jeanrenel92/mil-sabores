import type { Product } from '../types/product'

export const esAgotado = (producto: Product) => producto.stock === 0

/** Necesita reponerse: el backend lo marcó con stock bajo o ya no quedan unidades. */
export const necesitaReposicion = (producto: Product) => producto.stockBajo || esAgotado(producto)

/**
 * true si en el carrito ya hay todas las unidades disponibles.
 * Un producto guardado sin dato de stock (carrito antiguo) no se limita: el backend valida al confirmar.
 */
export const sinMasStock = (producto: Product, cantidadEnCarrito: number) =>
  typeof producto.stock === 'number' && cantidadEnCarrito >= producto.stock

export const MENSAJE_SIN_MAS_STOCK = 'No hay más stock disponible'
