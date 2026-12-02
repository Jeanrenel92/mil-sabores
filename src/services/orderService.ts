import type { Order, OrderItemInput, OrderStatus } from '../types/order'
import { apiRequest } from './api'

/** Solo se envían códigos y cantidades: el backend calcula precios, descuento y total. */
export function createOrder(items: OrderItemInput[]): Promise<Order> {
  return apiRequest<Order>('/api/pedidos', { method: 'POST', body: { items } })
}

export function getMyOrders(): Promise<Order[]> {
  return apiRequest<Order[]>('/api/pedidos/mios')
}

export function getAllOrders(estado?: OrderStatus): Promise<Order[]> {
  return apiRequest<Order[]>(`/api/pedidos${estado ? `?estado=${estado}` : ''}`)
}

export function changeOrderStatus(id: number, estado: OrderStatus): Promise<Order> {
  return apiRequest<Order>(`/api/pedidos/${id}/estado`, { method: 'PATCH', body: { estado } })
}

/** Transiciones que permite el backend. */
export const siguientesEstados: Record<OrderStatus, OrderStatus[]> = {
  PENDIENTE: ['PAGADO', 'CANCELADO'],
  PAGADO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
}
