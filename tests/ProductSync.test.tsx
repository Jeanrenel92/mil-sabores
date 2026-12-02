import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import CartPage from '../src/pages/client/CartPage'
import CatalogPage from '../src/pages/client/CatalogPage'
import {
  addProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from '../src/services/productService'
import { getUsers } from '../src/services/userService'
import ClientLayout from '../src/templates/ClientLayout'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

beforeEach(() => {
  localStorage.clear()
})

function renderShop(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route element={<ClientLayout />}>
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/carrito" element={<CartPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('Catálogo de la tienda conectado al panel de administración', () => {
  it('muestra productos creados, editados y oculta los eliminados', () => {
    const [primero, segundo] = getProducts()
    addProduct({ ...primero, codigo: 'NX001', nombre: 'Producto nuevo del admin' })
    updateProduct(segundo.codigo, { ...segundo, nombre: 'Nombre editado' })
    deleteProduct(primero.codigo)

    renderShop('/catalogo')

    expect(screen.getByRole('heading', { name: 'Producto nuevo del admin' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Nombre editado' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: primero.nombre })).toBeNull()
  })

  it('el carrito guardado usa el precio actual y descarta productos eliminados', () => {
    const [primero, segundo] = getProducts()
    updateProduct(primero.codigo, { ...primero, precio: 1000 })
    deleteProduct(segundo.codigo)
    localStorage.setItem(
      'milSabores_carrito',
      JSON.stringify([
        { codigo: primero.codigo, cantidad: 2 },
        { codigo: segundo.codigo, cantidad: 1 },
      ]),
    )

    renderShop('/carrito')

    expect(screen.getByRole('heading', { name: primero.nombre })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: segundo.nombre })).toBeNull()
    expect(screen.getByText('$2.000', { selector: 'h4' })).toBeTruthy()
  })
})

describe('Datos corruptos en localStorage', () => {
  it('no rompe la aplicación y recupera los valores iniciales', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.setItem('milSabores_productos', '{roto')
    localStorage.setItem('milSabores_usuarios', 'no-es-json')

    expect(getProducts().length).toBeGreaterThan(0)
    expect(getUsers()[0].tipoUsuario).toBe('admin')
  })
})
