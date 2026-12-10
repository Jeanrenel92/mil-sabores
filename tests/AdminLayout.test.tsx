import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'
import { adminHeaderLinks } from '../src/data/adminConfig'
import { ADMIN, fakeApi } from './support/fakeApi'

beforeEach(() => {
  fakeApi.instalar()
  fakeApi.conSesion(ADMIN.correo)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Menú del panel', () => {
  it('cada enlace declara un ícono distinto en la configuración', () => {
    const claves = adminHeaderLinks.map((link) => link.icon)
    expect(new Set(claves).size).toBe(adminHeaderLinks.length)
  })

  it('dibuja el ícono configurado de cada enlace, oculto para lectores de pantalla', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/resumen']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Resumen' })

    const menu = screen.getByRole('navigation', { name: 'Administración' })
    for (const link of adminHeaderLinks) {
      const enlace = screen.getByRole('link', { name: link.label })
      expect(menu.contains(enlace)).toBe(true)
      const icono = enlace.querySelector('svg')!
      expect(icono.getAttribute('data-icon')).toBe(link.icon)
      expect(icono.getAttribute('aria-hidden')).toBe('true')
    }
  })

  it('el encabezado del panel es una fila simple, sin lista de enlaces vacía', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/resumen']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Resumen' })

    const encabezado = document.querySelector('header.header')!
    expect(encabezado.className).toContain('header--simple')
    expect(encabezado.querySelector('.header__menu')).toBeNull()
    expect(screen.getByText(ADMIN.correo)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy()
  })

  describe('menú desplegable en móvil', () => {
    async function renderPanel() {
      render(
        <MemoryRouter initialEntries={['/admin/resumen']}>
          <App />
        </MemoryRouter>,
      )
      await screen.findByRole('heading', { name: 'Resumen' })
      return screen.getByRole('button', { name: 'Menú' })
    }

    it('el botón Menú empieza cerrado y controla la navegación', async () => {
      const boton = await renderPanel()
      const nav = screen.getByRole('navigation', { name: 'Administración' })

      expect(boton.getAttribute('aria-expanded')).toBe('false')
      expect(boton.getAttribute('aria-controls')).toBe(nav.id)
      expect(nav.className).not.toContain('adminDashboard__nav--open')

      fireEvent.click(boton)
      expect(boton.getAttribute('aria-expanded')).toBe('true')
      expect(nav.className).toContain('adminDashboard__nav--open')
    })

    it('se cierra al navegar a otra sección', async () => {
      const boton = await renderPanel()
      fireEvent.click(boton)

      fireEvent.click(screen.getByRole('link', { name: 'Pedidos' }))

      expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeTruthy()
      expect(boton.getAttribute('aria-expanded')).toBe('false')
    })

    it('Escape lo cierra y devuelve el foco al botón', async () => {
      const boton = await renderPanel()
      fireEvent.click(boton)

      fireEvent.keyDown(document, { key: 'Escape' })

      expect(boton.getAttribute('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(boton)
    })
  })
})
