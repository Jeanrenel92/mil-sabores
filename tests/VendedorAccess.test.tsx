import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'
import { ADMIN, VENDEDOR, fakeApi } from './support/fakeApi'

beforeEach(() => {
  fakeApi.instalar()
  fakeApi.agregarVendedor()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderApp(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
}

const escrituras = () => fakeApi.llamadas().filter((l) => l.metodo !== 'GET' && !l.ruta.startsWith('/api/auth'))

describe('Panel del vendedor', () => {
  beforeEach(() => fakeApi.conSesion(VENDEDOR.correo))

  it('el menú solo ofrece Productos y Pedidos', async () => {
    renderApp('/admin/catalogo')
    await screen.findByRole('heading', { name: 'Productos' })

    const menu = within(screen.getByRole('navigation', { name: 'Administración' }))
    expect(menu.getAllByRole('link').map((l) => l.textContent)).toEqual(['Productos', 'Pedidos'])
    expect(screen.queryByRole('link', { name: 'Vista tienda' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy()
  })

  it.each(['/admin', '/admin/resumen', '/admin/usuarios', '/admin/otra'])(
    '%s redirige al catálogo',
    async (ruta) => {
      renderApp(ruta)

      expect(await screen.findByRole('heading', { name: 'Productos' })).toBeTruthy()
      expect(fakeApi.llamadas().some((l) => l.ruta === '/api/usuarios')).toBe(false)
    },
  )

  it('el catálogo no ofrece escritura y permite ver el detalle en solo lectura', async () => {
    renderApp('/admin/catalogo')
    await screen.findByText('Torta Cuadrada de Chocolate')

    expect(screen.queryByRole('button', { name: 'Agregar producto' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Eliminar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Administrar categorías' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Ver detalle de Torta Cuadrada de Chocolate' }))

    const detalle = within(await screen.findByRole('dialog', { name: 'Detalle del producto' }))
    expect(detalle.getByLabelText('Nombre del producto')).toHaveProperty('value', 'Torta Cuadrada de Chocolate')
    expect(detalle.getByLabelText('Código').matches(':disabled')).toBe(true)
    expect(detalle.getByLabelText('Stock')).toHaveProperty('value', '20')
    expect(detalle.getByLabelText('Stock crítico')).toHaveProperty('value', '5')
    expect(detalle.getByLabelText('Visible en la tienda')).toHaveProperty('checked', true)
    expect(detalle.getByAltText('Vista previa de la imagen del producto')).toBeTruthy()
    expect(detalle.queryByRole('button', { name: 'Guardar cambios' })).toBeNull()

    fireEvent.click(detalle.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(escrituras()).toEqual([])
  })

  it('los pedidos se listan sin controles para cambiar el estado', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.estado.pedidos.push({
      id: 7, usuarioId: ana.id, fecha: new Date().toISOString(), estado: 'PENDIENTE', subtotal: 5000, descuento: 0,
      total: 5000, detalles: [{ codigo: 'PI001', nombre: 'Mousse de Chocolate', cantidad: 2, precioUnitario: 2500, subtotal: 5000 }],
    })
    renderApp('/admin/pedidos')

    expect(await screen.findByText('2 × Mousse de Chocolate')).toBeTruthy()
    expect(screen.getByText('PENDIENTE', { selector: 'td' })).toBeTruthy()
    expect(screen.queryByRole('columnheader', { name: 'Acciones' })).toBeNull()
    expect(screen.queryByRole('button', { name: /pagado|entregado|cancelar/i })).toBeNull()
  })

  it('tras iniciar sesión entra al catálogo', async () => {
    fakeApi.estado.sesionCookie = null
    renderApp('/login')

    fireEvent.change(await screen.findByLabelText('Correo electrónico'), { target: { value: VENDEDOR.correo } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: VENDEDOR.contrasena } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Productos' })).toBeTruthy()
  })

  it('en la tienda el menú de cuenta ofrece Panel vendedor hacia el catálogo', async () => {
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: /^Hola/ }))

    const enlace = within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Panel vendedor' })
    expect(enlace.getAttribute('href')).toBe('/admin/catalogo')
    expect(screen.queryByRole('menuitem', { name: 'Panel admin' })).toBeNull()
  })
})

describe('Panel del administrador', () => {
  it('conserva el resumen, los usuarios y las acciones de escritura', async () => {
    fakeApi.conSesion(ADMIN.correo)
    renderApp('/admin')

    expect(await screen.findByRole('heading', { name: 'Resumen' })).toBeTruthy()
    const menu = within(screen.getByRole('navigation', { name: 'Administración' }))
    expect(menu.getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Resumen', 'Catálogo', 'Usuarios', 'Pedidos', 'Vista tienda',
    ])

    fireEvent.click(menu.getByRole('link', { name: 'Catálogo' }))
    expect(await screen.findByRole('button', { name: 'Agregar producto' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Ver detalle/ })).toBeNull()
  })

  it('un vendedor no puede abrir el panel de otro rol: el cliente sigue fuera', async () => {
    fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')
    renderApp('/admin/catalogo')

    expect(await screen.findByText('Hola, Ana')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Productos' })).toBeNull()
  })
})
