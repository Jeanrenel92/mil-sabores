import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes, useLocation } from 'react-router-dom'
import CatalogPage from '../src/pages/client/CatalogPage'
import CartPreview from '../src/components/organisms/CartPreview'
import { CartProvider } from '../src/context/CartProvider'
import { fakeApi } from './support/fakeApi'
import { renderConSesion } from './support/render'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function Ubicacion() {
  const { search } = useLocation()
  return <div data-testid="ubicacion">{search}</div>
}

function renderCatalogo(ruta = '/catalogo') {
  return renderConSesion(
    <CartProvider>
      <CartPreview />
      <Routes>
        <Route path="/catalogo" element={<CatalogPage />} />
      </Routes>
      <Ubicacion />
    </CartProvider>,
    ruta,
  )
}

const total = () => fakeApi.estado.productos.length
const buscador = () => screen.getByRole('searchbox', { name: 'Buscar por nombre o descripción' })

describe('Catálogo de la tienda: búsqueda y filtros', () => {
  it('muestra todos los productos con su contador', async () => {
    renderCatalogo()

    expect(await screen.findByText(`${total()} productos`)).toBeTruthy()
  })

  it('busca por nombre sin distinguir mayúsculas ni tildes y lo refleja en la URL', async () => {
    renderCatalogo()
    await screen.findByText('Torta Cuadrada de Chocolate')

    fireEvent.change(buscador(), { target: { value: 'CHOCOLATE' } })

    expect(screen.getByText('Torta Cuadrada de Chocolate')).toBeTruthy()
    expect(screen.queryByText('Torta Circular de Vainilla')).toBeNull()
    expect(screen.getByTestId('ubicacion').textContent).toBe('?q=CHOCOLATE')
    expect(screen.getByRole('status').textContent).toMatch(/encontrados?$/)
  })

  it('una búsqueda con tilde encuentra el texto sin tilde', async () => {
    renderCatalogo('/catalogo?q=Cuádrada')

    expect(await screen.findByText('Torta Cuadrada de Chocolate')).toBeTruthy()
    expect(screen.queryByText('Torta Circular de Vainilla')).toBeNull()
  })

  it('también busca en la descripción', async () => {
    renderCatalogo()
    await screen.findByText('Torta Cuadrada de Chocolate')

    fireEvent.change(buscador(), { target: { value: 'FRUTAS FRESCAS' } })

    expect(screen.getByText('Torta Cuadrada de Frutas')).toBeTruthy()
    expect(screen.getByText('1 producto encontrado')).toBeTruthy()
  })

  it('filtra por categoría con el id en la URL', async () => {
    renderCatalogo()
    await screen.findByText('Torta Cuadrada de Chocolate')
    const circulares = fakeApi.estado.categorias.find((c) => c.nombre === 'Tortas Circulares')!
    await waitFor(() => expect(screen.getByRole('option', { name: 'Tortas Circulares' })).toBeTruthy())

    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: String(circulares.id) } })

    expect(screen.getByText('Torta Circular de Vainilla')).toBeTruthy()
    expect(screen.queryByText('Torta Cuadrada de Chocolate')).toBeNull()
    expect(screen.getByTestId('ubicacion').textContent).toBe(`?categoria=${circulares.id}`)
  })

  it('aplica los filtros que vienen en el enlace', async () => {
    renderCatalogo('/catalogo?q=manjar')

    expect(await screen.findByText('Torta Circular de Manjar')).toBeTruthy()
    expect((buscador() as HTMLInputElement).value).toBe('manjar')
    expect(screen.queryByText('Torta Circular de Vainilla')).toBeNull()
  })

  it('sin resultados muestra el estado vacío y "Limpiar filtros" restablece todo', async () => {
    renderCatalogo('/catalogo?q=zzzz')

    expect(await screen.findByText('No hay productos que coincidan con tu búsqueda.')).toBeTruthy()
    expect(screen.getByText('0 productos encontrados')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))

    expect(await screen.findByText(`${total()} productos`)).toBeTruthy()
    expect(screen.getByTestId('ubicacion').textContent).toBe('')
    expect((buscador() as HTMLInputElement).value).toBe('')
  })

  it('cada tarjeta muestra la categoría del producto', async () => {
    renderCatalogo('/catalogo?q=vainilla')

    const titulo = await screen.findByRole('heading', { name: 'Torta Circular de Vainilla' })
    expect(within(titulo.closest('.card') as HTMLElement).getByText('Tortas Circulares')).toBeTruthy()
  })

  it('al agregar al carrito ya hay retroalimentación visible: se abre la vista previa del carrito', async () => {
    renderCatalogo('/catalogo?q=vainilla')
    const titulo = await screen.findByRole('heading', { name: 'Torta Circular de Vainilla' })

    fireEvent.click(within(titulo.closest('.card') as HTMLElement).getByRole('button', { name: '+ Agregar' }))

    expect(await screen.findByRole('dialog', { name: 'Carrito actualizado' })).toBeTruthy()
  })
})
