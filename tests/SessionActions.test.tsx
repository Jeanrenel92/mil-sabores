import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ClientLayout from '../src/templates/ClientLayout'
import { AuthProvider } from '../src/context/AuthProvider'
import { ADMIN, fakeApi } from './support/fakeApi'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderTienda() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <Routes>
          <Route element={<ClientLayout />}>
            <Route path="/" element={<p>Página de inicio</p>} />
            <Route path="/mis-pedidos" element={<p>Mis pedidos (página)</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

const botonCuenta = (nombre: string) => screen.findByRole('button', { name: `Hola, ${nombre}` })

describe('Menú de la cuenta en la tienda', () => {
  it('sin sesión mantiene los accesos de ingresar y registrarse', async () => {
    renderTienda()

    expect(await screen.findByRole('link', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Registrarse' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Hola/ })).toBeNull()
  })

  it('con sesión agrupa las opciones en un único botón, cerrado al inicio', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()

    const boton = await botonCuenta('Ana')

    expect(boton.getAttribute('aria-haspopup')).toBe('menu')
    expect(boton.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Mis pedidos' })).toBeNull()
  })

  it('un cliente ve Mis pedidos y Cerrar sesión, pero no Panel admin', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()

    fireEvent.click(await botonCuenta('Ana'))

    const menu = screen.getByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: 'Mis pedidos' })).toBeTruthy()
    expect(within(menu).getByRole('menuitem', { name: 'Cerrar sesión' })).toBeTruthy()
    expect(within(menu).queryByRole('menuitem', { name: 'Panel admin' })).toBeNull()
  })

  it('un administrador también ve Panel admin', async () => {
    fakeApi.conSesion(ADMIN.correo)
    renderTienda()

    fireEvent.click(await screen.findByRole('button', { name: /^Hola/ }))

    expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Panel admin' })).toBeTruthy()
  })

  it('Escape cierra el menú y devuelve el foco al botón', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()
    const boton = await botonCuenta('Ana')
    fireEvent.click(boton)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('menu')).toBeNull()
    expect(boton.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(boton)
  })

  it('un clic fuera cierra el menú', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()
    fireEvent.click(await botonCuenta('Ana'))

    fireEvent.mouseDown(screen.getByText('Página de inicio'))

    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('ArrowDown en el botón abre el menú y enfoca la primera opción; las flechas se mueven entre opciones', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()
    const boton = await botonCuenta('Ana')

    fireEvent.keyDown(boton, { key: 'ArrowDown' })
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem')
    expect(document.activeElement).toBe(items[0])

    fireEvent.keyDown(items[0], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[1])
    fireEvent.keyDown(items[1], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
  })

  it('elegir Mis pedidos navega y cierra el menú', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()
    fireEvent.click(await botonCuenta('Ana'))

    fireEvent.click(screen.getByRole('menuitem', { name: 'Mis pedidos' }))

    expect(await screen.findByText('Mis pedidos (página)')).toBeTruthy()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('Cerrar sesión termina la sesión y vuelve a mostrar ingresar', async () => {
    const ana = fakeApi.agregarCliente()
    fakeApi.conSesion(ana.correo)
    renderTienda()
    fireEvent.click(await botonCuenta('Ana'))

    fireEvent.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('link', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(fakeApi.estado.sesionCookie).toBeNull()
  })
})
