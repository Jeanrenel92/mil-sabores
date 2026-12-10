import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminDashboardPage from '../src/pages/admin/AdminDashboardPage'
import { ADMIN, fakeApi } from './support/fakeApi'
import { renderProtegido } from './support/render'

beforeEach(() => {
  fakeApi.instalar()
  fakeApi.conSesion(ADMIN.correo)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Resumen del panel administrativo', () => {
  it('muestra indicadores, distribución por categoría y accesos rápidos', async () => {
    renderProtegido(<AdminDashboardPage />)

    expect(await screen.findByRole('heading', { name: 'Resumen' })).toBeTruthy()
    expect(await screen.findByText('16')).toBeTruthy()
    expect(screen.getByText('16 visibles en la tienda')).toBeTruthy()
    expect(screen.getByText('8')).toBeTruthy()
    expect(screen.getByText('Tortas Cuadradas')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: /Administrar catálogo/ }).getAttribute('href'),
    ).toBe('/admin/catalogo')
    expect(screen.getByRole('link', { name: /Ver tienda/ }).getAttribute('href')).toBe('/')
    expect(screen.getByText('Agrega y edita productos y categorías')).toBeTruthy()
  })

  it('cuenta también los productos no visibles y lo aclara en la nota', async () => {
    fakeApi.estado.productos[0].activo = false
    fakeApi.estado.productos[1].activo = false
    renderProtegido(<AdminDashboardPage />)

    expect(await screen.findByText('14 visibles en la tienda')).toBeTruthy()
    expect(screen.getByText('16')).toBeTruthy()
    expect(screen.getByText('16 productos')).toBeTruthy()
    // La categoría de los dos productos no visibles sigue contándolos.
    expect(screen.getByLabelText('Tortas Cuadradas: 2 productos')).toBeTruthy()
  })
})
