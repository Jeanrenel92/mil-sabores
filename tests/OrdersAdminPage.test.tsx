import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import OrdersAdminPage from '../src/pages/admin/OrdersAdminPage'
import { ADMIN, fakeApi } from './support/fakeApi'
import { renderProtegido } from './support/render'

beforeEach(() => {
  fakeApi.instalar()
  fakeApi.conSesion(ADMIN.correo)
  const ana = fakeApi.agregarCliente()
  fakeApi.estado.pedidos.push({
    id: 11, usuarioId: ana.id, fecha: new Date().toISOString(), estado: 'PENDIENTE', subtotal: 45000,
    descuento: 4500, total: 40500,
    detalles: [{ codigo: 'TC001', nombre: 'Torta Cuadrada de Chocolate', cantidad: 1, precioUnitario: 45000, subtotal: 45000 }],
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Administración de pedidos', () => {
  it('lista los pedidos y avanza su estado', async () => {
    renderProtegido(<OrdersAdminPage />)

    const fila = (await screen.findByText('ana@gmail.com')).closest('tr')!
    expect(within(fila).getByText('PENDIENTE')).toBeTruthy()
    expect(within(fila).getByText('$40.500')).toBeTruthy()

    fireEvent.click(within(fila).getByRole('button', { name: 'Marcar pagado' }))

    expect(await screen.findByText('Pedido N° 11 actualizado a PAGADO.')).toBeTruthy()
    expect(within(fila).getByRole('button', { name: 'Marcar entregado' })).toBeTruthy()
    expect(within(fila).queryByRole('button', { name: 'Cancelar' })).toBeNull()
    expect(fakeApi.estado.pedidos[0].estado).toBe('PAGADO')
  })

  it('cancela un pedido pendiente tras confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderProtegido(<OrdersAdminPage />)

    const fila = (await screen.findByText('ana@gmail.com')).closest('tr')!
    fireEvent.click(within(fila).getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByText('Pedido N° 11 actualizado a CANCELADO.')).toBeTruthy()
    expect(fakeApi.estado.pedidos[0].estado).toBe('CANCELADO')
  })
})
