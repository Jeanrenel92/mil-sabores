import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminDashboardPage from '../src/pages/admin/AdminDashboardPage'
import { fakeApi } from './support/fakeApi'
import { renderConSesion } from './support/render'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Resumen del panel administrativo', () => {
  it('muestra indicadores, distribución por categoría y accesos rápidos', async () => {
    renderConSesion(<AdminDashboardPage />)

    expect(screen.getByRole('heading', { name: 'Resumen' })).toBeTruthy()
    expect(await screen.findByText('16')).toBeTruthy()
    expect(screen.getByText('8')).toBeTruthy()
    expect(screen.getByText('Tortas Cuadradas')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: /Administrar catálogo/ }).getAttribute('href'),
    ).toBe('/admin/catalogo')
    expect(screen.getByRole('link', { name: /Ver tienda/ }).getAttribute('href')).toBe('/')
  })
})
