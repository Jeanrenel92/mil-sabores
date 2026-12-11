import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import Login from '../src/components/Login'
import CartPage from '../src/pages/client/CartPage'
import CatalogPage from '../src/pages/client/CatalogPage'
import ClientLayout from '../src/templates/ClientLayout'
import { useAuth } from '../src/context/useAuth'
import { fakeApi } from './support/fakeApi'
import { renderConSesion } from './support/render'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function EntrarComoBea() {
  const { login } = useAuth()
  return <button type="button" onClick={() => login('bea@gmail.com', 'clave1')}>Entrar como Bea</button>
}

function renderShop(initialEntry = '/catalogo') {
  return renderConSesion(
    <Routes>
      <Route element={<ClientLayout />}>
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/carrito" element={<><CartPage /><EntrarComoBea /></>} />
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

  it('confirmar sin sesión lleva al login', async () => {
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))

    expect(screen.getByText(/Inicia sesión para confirmar tu pedido/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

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

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByRole('alertdialog', { name: '¡Pedido confirmado!' })).toBeTruthy()
    expect(screen.getByText('Descuento de bienvenida: -$4.500')).toBeTruthy()
    expect(screen.getByText('Total del pedido: $40.500')).toBeTruthy()
    expect(screen.getByText(/pendiente de pago y confirmación de la tienda/)).toBeTruthy()
    expect(screen.getByText(/Tu carrito está vacío/)).toBeTruthy()

    // Solo se enviaron códigos y cantidades: el precio lo puso el servidor.
    expect(fakeApi.estado.pedidos[0].detalles).toEqual([
      expect.objectContaining({ codigo: 'TC001', cantidad: 1, precioUnitario: 45000 }),
    ])
    await waitFor(() => {
      expect(localStorage.getItem('milSabores_carrito')).toBe('[]')
    })
  })

  it('muestra el descuento de bienvenida estimado antes de confirmar el primer pedido', async () => {
    fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))

    expect(await screen.findByText('Descuento de bienvenida (10 %):')).toBeTruthy()
    expect(screen.getByText('-$4.500')).toBeTruthy()
    expect(screen.getByText('Total estimado:')).toBeTruthy()
    expect(screen.getByText('$40.500', { selector: 'h4' })).toBeTruthy()
  })

  it('no muestra descuento si ya tiene pedidos, y los cancelados no cuentan', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')
    const pedido = { usuarioId: ana.id, fecha: new Date().toISOString(), subtotal: 1000, descuento: 0, total: 1000, detalles: [] }
    fakeApi.estado.pedidos.push({ ...pedido, id: 1, estado: 'PENDIENTE' })
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))
    await screen.findByText('Hola, Ana')
    await waitFor(() => expect(fakeApi.llamadas().some((l) => l.ruta === '/api/pedidos/mios')).toBe(true))

    expect(screen.queryByText(/Descuento de bienvenida/)).toBeNull()
    expect(screen.getByText('$45.000', { selector: 'h4' })).toBeTruthy()
  })

  it('el descuento reaparece si el único pedido está cancelado', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')
    fakeApi.estado.pedidos.push({
      id: 1, usuarioId: ana.id, fecha: new Date().toISOString(), estado: 'CANCELADO',
      subtotal: 1000, descuento: 0, total: 1000, detalles: [],
    })
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))

    expect(await screen.findByText('Descuento de bienvenida (10 %):')).toBeTruthy()
  })

  it('si no puede consultar los pedidos, no muestra descuento', async () => {
    fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')
    const respuesta = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation((input, init) =>
      String(input).endsWith('/api/pedidos/mios')
        ? Promise.resolve(new Response(JSON.stringify({ mensaje: 'Falla' }), { status: 500 }))
        : respuesta(input, init),
    )
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))
    await screen.findByText('Hola, Ana')
    await waitFor(() => expect(fakeApi.llamadas().some((l) => l.ruta === '/api/pedidos/mios')).toBe(true))

    expect(screen.queryByText(/Descuento de bienvenida/)).toBeNull()
    expect(screen.getByText('Total del pedido:')).toBeTruthy()
  })

  it('no muestra el descuento de un usuario a otro mientras llega la respuesta del nuevo', async () => {
    fakeApi.agregarCliente()
    const bea = fakeApi.agregarCliente({ correo: 'bea@gmail.com', run: '190110230', nombre: 'Bea' })
    fakeApi.estado.pedidos.push({
      id: 1, usuarioId: bea.id, fecha: new Date().toISOString(), estado: 'PENDIENTE',
      subtotal: 1000, descuento: 0, total: 1000, detalles: [],
    })
    fakeApi.conSesion('ana@gmail.com')
    renderShop()
    await agregarTortaDeChocolate()
    fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))
    expect(await screen.findByText('Descuento de bienvenida (10 %):')).toBeTruthy()

    // La consulta de pedidos de Bea queda pendiente.
    const respuesta = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation((input, init) =>
      String(input).endsWith('/api/pedidos/mios') ? new Promise<Response>(() => {}) : respuesta(input, init),
    )
    // Sin pasar por otra ruta: el carrito sigue montado cuando cambia el usuario.
    fireEvent.click(screen.getByRole('button', { name: 'Entrar como Bea' }))
    await screen.findByText('Hola, Bea')

    expect(screen.queryByText(/Descuento de bienvenida/)).toBeNull()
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

  describe('stock', () => {
    const tarjeta = async (nombre: string) =>
      (await screen.findByRole('heading', { name: nombre })).closest('.card') as HTMLElement

    it('un producto agotado muestra la etiqueta y no se puede agregar', async () => {
      fakeApi.estado.productos[0].stock = 0
      renderShop()

      const card = within(await tarjeta('Torta Cuadrada de Chocolate'))
      expect(card.getByText('Agotado')).toBeTruthy()
      expect(card.getByRole('button', { name: '+ Agregar' })).toHaveProperty('disabled', true)
      expect(within(await tarjeta('Torta Cuadrada de Frutas')).queryByText('Agotado')).toBeNull()

      fireEvent.click(card.getByRole('button', { name: 'Detalle' }))
      const detalle = within(document.querySelector('.modal') as HTMLElement)
      expect(detalle.getByText('Agotado')).toBeTruthy()
    })

    it('no deja superar el stock disponible y lo explica', async () => {
      fakeApi.estado.productos[0].stock = 2
      renderShop()
      await agregarTortaDeChocolate()
      const preview = screen.getByRole('dialog', { name: 'Carrito actualizado' })
      const mas = () =>
        within(preview).getByRole('button', { name: 'Agregar una unidad de Torta Cuadrada de Chocolate' })

      expect(mas()).toHaveProperty('disabled', false)
      fireEvent.click(mas())

      expect(mas()).toHaveProperty('disabled', true)
      expect(mas().getAttribute('aria-describedby')).toBeTruthy()
      expect(within(preview).getByText('No hay más stock disponible')).toBeTruthy()
      expect(screen.getByRole('link', { name: 'Carrito, 2 productos' })).toBeTruthy()

      fireEvent.click(within(preview).getByRole('link', { name: 'Ir al carrito' }))
      const enCarrito = screen.getByRole('button', { name: 'Agregar una unidad de Torta Cuadrada de Chocolate' })
      expect(enCarrito).toHaveProperty('disabled', true)
      expect(screen.getByText('No hay más stock disponible')).toBeTruthy()
    })

    it('muestra el error de stock insuficiente que responde el backend al confirmar', async () => {
      fakeApi.agregarCliente()
      fakeApi.conSesion('ana@gmail.com')
      renderShop()
      await agregarTortaDeChocolate()
      fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))
      await screen.findByText('Hola, Ana')
      // Mientras tanto otro cliente compró casi todo el stock.
      fakeApi.estado.productos[0].stock = 0

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

      expect((await screen.findByRole('alert')).textContent).toBe(
        'No hay stock suficiente de Torta Cuadrada de Chocolate (disponible: 0).',
      )
      expect(fakeApi.estado.pedidos).toHaveLength(0)
    })

    it('confirmar descuenta el stock', async () => {
      fakeApi.agregarCliente()
      fakeApi.conSesion('ana@gmail.com')
      renderShop()
      await agregarTortaDeChocolate()
      fireEvent.click(screen.getByRole('link', { name: 'Ir al carrito' }))
      await screen.findByText('Hola, Ana')

      fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

      await screen.findByRole('alertdialog', { name: '¡Pedido confirmado!' })
      expect(fakeApi.estado.productos[0].stock).toBe(19)
    })
  })
})
