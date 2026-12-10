import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, setAccessToken } from '../src/services/api'
import { createCategory, deleteCategory, getCategories, updateCategory } from '../src/services/categoryService'
import { ADMIN, fakeApi } from './support/fakeApi'

beforeEach(async () => {
  fakeApi.instalar()
  const respuesta = await fetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ correo: ADMIN.correo, contrasena: ADMIN.contrasena }),
  })
  setAccessToken(((await respuesta.json()) as { accessToken: string }).accessToken)
})
afterEach(() => vi.unstubAllGlobals())

describe('Servicio de categorías', () => {
  it('crea, renombra y elimina una categoría', async () => {
    const creada = await createCategory('  Galletas ')
    expect(creada.nombre).toBe('Galletas')
    expect((await getCategories()).map((c) => c.nombre)).toContain('Galletas')

    expect((await updateCategory(creada.id, 'Galletas finas')).nombre).toBe('Galletas finas')

    await deleteCategory(creada.id)
    expect((await getCategories()).some((c) => c.id === creada.id)).toBe(false)
  })

  it('rechaza nombres repetidos, vacíos o muy largos y categorías con productos', async () => {
    const [primera] = await getCategories()
    await expect(createCategory(primera.nombre.toUpperCase())).rejects.toMatchObject({ status: 409 })
    await expect(createCategory('   ')).rejects.toMatchObject({ status: 400 })
    await expect(createCategory('x'.repeat(61))).rejects.toBeInstanceOf(ApiError)
    await expect(deleteCategory(primera.id)).rejects.toMatchObject({ status: 409 })
  })
})
