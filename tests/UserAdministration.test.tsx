import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import UserAdministration from '../src/components/UserAdministration'
import { login } from '../src/services/authService'
import {
  ADMIN_POR_DEFECTO,
  getUserByEmail,
  getUsers,
  registerUser,
} from '../src/services/userService'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

beforeEach(() => {
  localStorage.clear()
  login(ADMIN_POR_DEFECTO.correo, ADMIN_POR_DEFECTO.contrasena)
})

const cliente = {
  id: 'cliente-1',
  run: '190110222',
  nombre: 'Ana',
  apellidos: 'Pérez',
  correo: 'ana@gmail.com',
  contrasena: 'clave1',
  fechaNacimiento: '2000-05-10',
  region: 'Región Metropolitana de Santiago',
  comuna: 'Santiago',
  direccion: 'Av. Siempre Viva 123',
  tipoUsuario: 'cliente' as const,
}

function filaDe(texto: string) {
  const fila = screen.getByText(texto).closest('tr')
  if (!fila) throw new Error(`No se encontró la fila de ${texto}`)
  return within(fila)
}

describe('Administración de usuarios', () => {
  it('lista y filtra usuarios', () => {
    registerUser(cliente)
    render(<UserAdministration />)

    expect(screen.getByText(ADMIN_POR_DEFECTO.correo)).toBeTruthy()
    expect(screen.getByText('ana@gmail.com')).toBeTruthy()

    fireEvent.change(screen.getByPlaceholderText('Buscar usuario...'), {
      target: { value: 'ana' },
    })

    expect(screen.queryByText(ADMIN_POR_DEFECTO.correo)).toBeNull()
    expect(screen.getByText('ana@gmail.com')).toBeTruthy()
  })

  it('valida el formulario antes de crear un usuario', () => {
    render(<UserAdministration />)

    fireEvent.click(screen.getByRole('button', { name: '+ Crear usuario' }))
    fireEvent.change(screen.getByLabelText('RUN'), {
      target: { value: '19011022K' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(screen.getByText('El RUN no es válido.')).toBeTruthy()
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy()
    expect(getUsers()).toHaveLength(1)
  })

  it('crea un usuario válido aceptando RUN con puntos y guion', () => {
    render(<UserAdministration />)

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
    }
    for (const [etiqueta, valor] of Object.entries(campos)) {
      fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(screen.getByText('Usuario creado correctamente.')).toBeTruthy()
    expect(getUserByEmail('ana@gmail.com')?.run).toBe('190110222')
  })

  it('al editar sin contraseña conserva la anterior', () => {
    registerUser(cliente)
    render(<UserAdministration />)

    fireEvent.click(filaDe('ana@gmail.com').getByRole('button', { name: 'Editar' }))
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana María' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(screen.getByText('Usuario actualizado correctamente.')).toBeTruthy()
    const usuario = getUserByEmail('ana@gmail.com')
    expect(usuario?.nombre).toBe('Ana María')
    expect(usuario?.contrasena).toBe('clave1')
  })

  it('elimina un usuario tras confirmar', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    registerUser(cliente)
    render(<UserAdministration />)

    fireEvent.click(filaDe('ana@gmail.com').getByRole('button', { name: 'Eliminar' }))

    expect(screen.queryByText('ana@gmail.com')).toBeNull()
    expect(getUserByEmail('ana@gmail.com')).toBeUndefined()
  })

  it('impide que el administrador elimine su propia cuenta', () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<UserAdministration />)

    fireEvent.click(
      filaDe(ADMIN_POR_DEFECTO.correo).getByRole('button', { name: 'Eliminar' }),
    )

    expect(screen.getByText('No puedes eliminar tu propia cuenta.')).toBeTruthy()
    expect(confirmar).not.toHaveBeenCalled()
    expect(getUserByEmail(ADMIN_POR_DEFECTO.correo)).toBeTruthy()
  })

  it('impide que el administrador se quite el rol de admin', () => {
    render(<UserAdministration />)

    fireEvent.click(
      filaDe(ADMIN_POR_DEFECTO.correo).getByRole('button', { name: 'Editar' }),
    )
    fireEvent.change(screen.getByLabelText('Tipo de usuario'), {
      target: { value: 'cliente' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(screen.getByText('No puedes quitarte el rol de administrador.')).toBeTruthy()
    expect(getUserByEmail(ADMIN_POR_DEFECTO.correo)?.tipoUsuario).toBe('admin')
  })
})
