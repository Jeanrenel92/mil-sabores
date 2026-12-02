import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'
import { ADMIN, fakeApi } from './support/fakeApi'

beforeEach(() => fakeApi.instalar())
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

describe('Acceso según el rol', () => {
  it('redirige al login si no hay sesión', async () => {
    renderApp('/admin/catalogo')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('un cliente no entra al panel y no ve el enlace al panel', async () => {
    fakeApi.agregarCliente()
    fakeApi.conSesion('ana@gmail.com')

    renderApp('/admin')

    expect(await screen.findByText('Hola, Ana')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Panel admin' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Resumen' })).toBeNull()
  })

  it('tras iniciar sesión vuelve a la página de admin solicitada', async () => {
    renderApp('/admin/catalogo')

    fireEvent.change(await screen.findByLabelText('Correo electrónico'), { target: { value: ADMIN.correo } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: ADMIN.contrasena } })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Catálogo de productos' })).toBeTruthy()
    expect(screen.getByText(ADMIN.correo)).toBeTruthy()
  })

  it('la sesión se recupera al recargar gracias a la cookie de refresh', async () => {
    fakeApi.conSesion(ADMIN.correo)

    renderApp('/admin/resumen')

    expect(await screen.findByRole('heading', { name: 'Resumen' })).toBeTruthy()
    // No se guardó ningún token en localStorage.
    expect(JSON.stringify(localStorage)).not.toContain('token')
  })

  it('cerrar sesión termina la sesión en el backend y vuelve al login', async () => {
    fakeApi.conSesion(ADMIN.correo)
    renderApp('/admin/resumen')

    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(fakeApi.estado.sesionCookie).toBeNull()
  })

  it('"Mis pedidos" exige sesión y muestra los pedidos del cliente', async () => {
    renderApp('/mis-pedidos')
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    cleanup()

    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    fakeApi.estado.pedidos.push({
      id: 7, usuarioId: ana.id, fecha: new Date().toISOString(), estado: 'PAGADO', subtotal: 5000, descuento: 500,
      total: 4500, detalles: [{ codigo: 'PI001', nombre: 'Mousse de Chocolate', cantidad: 1, precioUnitario: 5000, subtotal: 5000 }],
    })
    renderApp('/mis-pedidos')

    expect(await screen.findByText('Pedido N° 7')).toBeTruthy()
    expect(screen.getByText('Pagado')).toBeTruthy()
    expect(screen.getByText('Total: $4.500')).toBeTruthy()
  })
})
