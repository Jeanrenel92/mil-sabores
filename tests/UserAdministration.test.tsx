import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import UserAdministration from '../src/components/UserAdministration'
import { ADMIN, fakeApi } from './support/fakeApi'
import { renderProtegido } from './support/render'

beforeEach(() => {
  fakeApi.instalar()
  fakeApi.conSesion(ADMIN.correo)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function filaDe(texto: string) {
  const fila = screen.getByText(texto).closest('tr')
  if (!fila) throw new Error(`No se encontró la fila de ${texto}`)
  return within(fila)
}

async function renderPagina() {
  renderProtegido(<UserAdministration />)
  await screen.findByText(ADMIN.correo)
}

const usuario = (correo: string) => fakeApi.estado.usuarios.find((u) => u.correo === correo)

describe('Administración de usuarios', () => {
  it('lista los usuarios del backend y los filtra', async () => {
    fakeApi.agregarCliente()
    await renderPagina()

    expect(screen.getByText('ana@gmail.com')).toBeTruthy()

    fireEvent.change(screen.getByPlaceholderText('Buscar usuario...'), { target: { value: 'ana' } })

    expect(screen.queryByText(ADMIN.correo)).toBeNull()
    expect(screen.getByText('ana@gmail.com')).toBeTruthy()
  })

  it('valida el formulario antes de enviarlo', async () => {
    await renderPagina()

    fireEvent.click(screen.getByRole('button', { name: '+ Crear usuario' }))
    fireEvent.change(screen.getByLabelText('RUN'), { target: { value: '19011022K' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(screen.getByText('El RUN no es válido.')).toBeTruthy()
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy()
    expect(fakeApi.llamadas().some((l) => l.metodo === 'POST' && l.ruta === '/api/usuarios')).toBe(false)
  })

  it('crea un usuario con el rol en el formato de la API', async () => {
    await renderPagina()

    fireEvent.click(screen.getByRole('button', { name: '+ Crear usuario' }))
    const campos: Record<string, string> = {
      RUN: '19.011.022-2',
      Nombre: 'Ana',
      Apellidos: 'Pérez',
      'Correo electrónico': 'ana@gmail.com',
      Contraseña: 'clave1',
      'Fecha de nacimiento': '2000-05-10',
      Dirección: 'Av. Siempre Viva 123',
      Región: 'Región Metropolitana de Santiago',
      Comuna: 'Santiago',
      'Tipo de usuario': 'admin',
    }
    for (const [etiqueta, valor] of Object.entries(campos)) {
      fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(await screen.findByText('Usuario creado correctamente.')).toBeTruthy()
    expect(usuario('ana@gmail.com')).toMatchObject({ run: '190110222', rol: 'ADMIN' })
  })

  it('al editar sin contraseña conserva la anterior', async () => {
    fakeApi.agregarCliente()
    await renderPagina()

    fireEvent.click(filaDe('ana@gmail.com').getByRole('button', { name: 'Editar' }))
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana María' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Usuario actualizado correctamente.')).toBeTruthy()
    expect(usuario('ana@gmail.com')).toMatchObject({ nombre: 'Ana María', contrasena: 'clave1' })
  })

  it('elimina un usuario tras confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    fakeApi.agregarCliente()
    await renderPagina()

    fireEvent.click(filaDe('ana@gmail.com').getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Usuario eliminado correctamente.')).toBeTruthy()
    expect(screen.queryByText('ana@gmail.com')).toBeNull()
    expect(usuario('ana@gmail.com')).toBeUndefined()
  })

  it('impide que el administrador elimine su propia cuenta', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await renderPagina()
    await screen.findByText('Administrador Mil Sabores')

    fireEvent.click(filaDe(ADMIN.correo).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('No puedes eliminar tu propia cuenta.')).toBeTruthy()
    expect(confirmar).not.toHaveBeenCalled()
  })

  it('impide que el administrador se quite el rol de admin', async () => {
    await renderPagina()
    await screen.findByText('Administrador Mil Sabores')

    fireEvent.click(filaDe(ADMIN.correo).getByRole('button', { name: 'Editar' }))
    fireEvent.change(screen.getByLabelText('Tipo de usuario'), { target: { value: 'cliente' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No puedes quitarte el rol de administrador.')).toBeTruthy()
    expect(usuario(ADMIN.correo)?.rol).toBe('ADMIN')
  })
})
