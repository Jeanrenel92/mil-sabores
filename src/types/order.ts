export type OrderStatus = 'PENDIENTE' | 'PAGADO' | 'ENTREGADO' | 'CANCELADO'

export interface OrderItemInput {
  codigo: string
  cantidad: number
}

export interface OrderDetail {
  codigo: string
  nombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

export interface Order {
  id: number
  fecha: string
  estado: OrderStatus
  subtotal: number
  descuento: number
  total: number
  cliente: { id: number; nombre: string; correo: string }
  detalles: OrderDetail[]
}
