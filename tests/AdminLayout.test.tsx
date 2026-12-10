import { cleanup, render, screen } from '@testing-library/react'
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
})
