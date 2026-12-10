import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ClientLayout from '../src/templates/ClientLayout'
import { AuthProvider } from '../src/context/AuthProvider'
import { fakeApi } from './support/fakeApi'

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
            <Route path="/" element={<p>Inicio</p>} />
            <Route path="/nosotros" element={<p>Página nosotros</p>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Encabezado de la tienda: menú hamburguesa', () => {
  it('el botón empieza cerrado y apunta al menú', () => {
    renderTienda()
    const boton = screen.getByRole('button', { name: 'Abrir menú' })

    expect(boton.getAttribute('aria-expanded')).toBe('false')
    expect(boton.getAttribute('aria-controls')).toBe(
      screen.getByRole('navigation', { name: 'Principal' }).id,
    )
    expect(document.querySelector('header.header')!.className).not.toContain('header--open')
  })

  it('al abrirlo marca aria-expanded y el carrito sigue fuera del menú', () => {
    renderTienda()
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    const menu = screen.getByRole('navigation', { name: 'Principal' })

    fireEvent.click(boton)

    expect(boton.getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelector('header.header')!.className).toContain('header--open')
    expect(menu.contains(screen.getByRole('link', { name: /^Carrito/ }))).toBe(false)
  })

  it('se cierra al navegar', () => {
    renderTienda()
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    fireEvent.click(boton)

    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Sobre nosotros' }),
    )

    expect(screen.getByText('Página nosotros')).toBeTruthy()
    expect(boton.getAttribute('aria-expanded')).toBe('false')
  })

  it('se cierra con Escape y devuelve el foco al botón', () => {
    renderTienda()
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    fireEvent.click(boton)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(boton.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(boton)
  })

  it('el enlace al catálogo se llama igual en el menú, el pie y el título de la página', () => {
    renderTienda()

    const menu = within(screen.getByRole('navigation', { name: 'Principal' }))
    const pie = within(screen.getByRole('contentinfo'))
    expect(menu.getByRole('link', { name: 'Productos' }).getAttribute('href')).toBe('/catalogo')
    expect(pie.getByRole('link', { name: 'Productos' }).getAttribute('href')).toBe('/catalogo')
    expect(menu.queryByRole('link', { name: 'Catálogo' })).toBeNull()
  })
})
