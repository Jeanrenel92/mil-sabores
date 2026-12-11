import type { Product } from '../types/product'

export const esAgotado = (producto: Product) => producto.stock === 0

/** Necesita reponerse: el backend lo marcó con stock bajo o ya no quedan unidades. */
export const necesitaReposicion = (producto: Product) => producto.stockBajo || esAgotado(producto)
