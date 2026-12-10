import type { Category } from '../types/product'
import { apiRequest } from './api'

export function getCategories(): Promise<Category[]> {
  return apiRequest<Category[]>('/api/categorias')
}

export function createCategory(nombre: string): Promise<Category> {
  return apiRequest<Category>('/api/categorias', { method: 'POST', body: { nombre } })
}

export function updateCategory(id: number, nombre: string): Promise<Category> {
  return apiRequest<Category>(`/api/categorias/${id}`, { method: 'PUT', body: { nombre } })
}

/** El backend rechaza (409) borrar una categoría que todavía tiene productos. */
export function deleteCategory(id: number): Promise<void> {
  return apiRequest<void>(`/api/categorias/${id}`, { method: 'DELETE' })
}
