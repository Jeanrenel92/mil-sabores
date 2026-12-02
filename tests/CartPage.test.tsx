import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import Login from '../src/components/Login'
import CartPage from '../src/pages/client/CartPage'
import CatalogPage from '../src/pages/client/CatalogPage'
import ClientLayout from '../src/templates/ClientLayout'
import { fakeApi } from './support/fakeApi'
import { renderConSesion } from './support/render'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderShop(initialEntry = '/catalogo') {
  return renderConSesion(
    <Routes>
      <Route element={<ClientLayout />}>
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/carrito" element={<CartPage />} />
        <Route path="/login" element={<Login />} />
      </Route>
    </Routes>,
    initialEntry,
  )
}

async function agregarTortaDeChocolate() {
  const titulo = await screen.findByRole('heading', { name: 'Torta Cuadrada de Chocolate' })
  const productCard = titulo.closest('.card')
  if (!productCard) throw new Error('No se encontró la tarjeta del producto.')
  fireEvent.click(within(productCard as HTMLElement).getByRole('button', { name: '+ Agregar' }))
}

describe('Carrito de compras', () => {
  it('agrega productos desde el catálogo de la API y permite ajustar cantidades', async () => {
    renderShop()
    await agregarTortaDeChocolate()

    const preview = screen.getByRole('dialog', { name: 'Carrito actualizado' })
    expect(within(preview).getByText('Torta Cuadrada de Chocolate')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Carrito, 1 producto' }).querySelector('.header__cartCount')
        ?.textContent,
    ).toBe('1')

    fireEvent.click(
      within(preview).getByRole('button', {
        name: 'Agregar una unidad de Torta Cuadrada de Chocolate',
      }),
    )
    expect(screen.getByRole('link', { name: 'Carrito, 2 productos' })).toBeTruthy()

    fireEvent.click(within(preview).getByRole('link', { name: 'Ir al carrito' }))
    expect(screen.getByRole('heading', { name: 'Tu Carrito de Compras' })).toBeTruthy()
    expect(localStorage.getItem('milSabores_carrito')).toContain('"cantidad":2')

    fireEvent.click(
      screen.getByRole('button', { name: 'Quitar una unidad de Torta Cuadrada de Chocolate' }),
    )
    expect(screen.getByText('1', { selector: 'span[aria-label="Cantidad: 1"]' })).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: 'Quitar una unidad de Torta Cuadrada de Chocolate' }),
    )
    expect(screen.getByText(/Tu carrito está vacío/)).toBeTruthy()
  })

  it('pagar sin sesión lleva al login', async () => {
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))

    expect(screen.getByText(/Inicia sesión para pagar/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Proceder al pago' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(fakeApi.estado.pedidos).toHaveLength(0)
  })

  it('con sesión crea el pedido en el backend con el descuento de bienvenida', async () => {
    fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))
    await screen.findByText('Hola, Ana')

    fireEvent.click(screen.getByRole('button', { name: 'Proceder al pago' }))

    expect(await screen.findByRole('alertdialog', { name: '¡Pedido realizado!' })).toBeTruthy()
    expect(screen.getByText('Descuento de bienvenida: -$4.500')).toBeTruthy()
    expect(screen.getByText('Total pagado: $40.500')).toBeTruthy()
    expect(screen.getByText(/Tu carrito está vacío/)).toBeTruthy()

    // Solo se enviaron códigos y cantidades: el precio lo puso el servidor.
    expect(fakeApi.estado.pedidos[0].detalles).toEqual([
      expect.objectContaining({ codigo: 'TC001', cantidad: 1, precioUnitario: 45000 }),
    ])
    await waitFor(() => {
      expect(localStorage.getItem('milSabores_carrito')).toBe('[]')
    })
  })

  it('actualiza el carrito guardado con los precios vigentes de la API', async () => {
    localStorage.setItem('milSabores_carrito', JSON.stringify([
      { producto: { codigo: 'TC001', nombre: 'Torta vieja', precio: 1, imagen: 'x.png' }, cantidad: 2 },
      { producto: { codigo: 'BORRADO', nombre: 'Ya no existe', precio: 1, imagen: 'x.png' }, cantidad: 1 },
    ]))
    renderShop('/carrito')

    expect(await screen.findByText('Torta Cuadrada de Chocolate')).toBeTruthy()
    expect(screen.queryByText('Ya no existe')).toBeNull()
    expect(screen.getByText('$90.000', { selector: 'h4' })).toBeTruthy()
  })
})
