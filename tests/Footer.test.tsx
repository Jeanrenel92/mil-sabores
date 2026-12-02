import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ClientRoutes from '../src/routes/ClientRoutes'
import { fakeApi } from './support/fakeApi'
import { renderConSesion } from './support/render'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Footer', () => {
  it('navega a las páginas de los enlaces rápidos', async () => {
    renderConSesion(<ClientRoutes />)

    const getFooter = () => within(screen.getByRole('contentinfo'))

    fireEvent.click(getFooter().getByRole('link', { name: 'Productos' }))
    expect(
      await screen.findByRole('heading', { name: 'Nuestro Catálogo' }),
    ).toBeTruthy()

    fireEvent.click(getFooter().getByRole('link', { name: 'Sobre nosotros' }))
    expect(screen.getByText('Una historia hecha con dulzura')).toBeTruthy()

    fireEvent.click(getFooter().getByRole('link', { name: 'Inicio' }))
    expect(
      screen.getByRole('heading', { name: 'Bienvenido a 1000 Sabores' }),
    ).toBeTruthy()

    expect(getFooter().queryByRole('link', { name: 'Blog' })).toBeNull()
    expect(getFooter().queryByRole('link', { name: 'Contáctanos' })).toBeNull()
  })

  it('conecta las redes con búsquedas de Mil Sabores en una pestaña nueva', () => {
    renderConSesion(<ClientRoutes />)

    const footer = within(screen.getByRole('contentinfo'))

    for (const network of ['Instagram', 'Facebook', 'TikTok']) {
      const link = footer.getByRole('link', { name: network })
      expect(link.getAttribute('href')).toContain('Mil%20Sabores')
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toContain('noopener')
    }
  })
})
