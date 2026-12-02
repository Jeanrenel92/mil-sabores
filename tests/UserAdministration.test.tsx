// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import UserAdministration from '../src/components/UserAdministration'
import { getUsers, registerUser } from '../src/services/userService'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

beforeEach(() => {
  localStorage.clear()
})

function abrirFormularioCrear() {
  fireEvent.click(screen.getByRole('button', { name: '+ Crear usuario' }))
}

function escribir(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

describe('Administración de usuarios', () => {
  it('valida los campos obligatorios al crear un usuario', () => {
    render(<UserAdministration />)

    abrirFormularioCrear()
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(screen.getByText('El RUN es obligatorio.')).toBeTruthy()
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy()
    expect(screen.getByText('Los apellidos son obligatorios.')).toBeTruthy()
    expect(screen.getByText('El correo es obligatorio.')).toBeTruthy()
    expect(getUsers()).toHaveLength(0)
  })

  it('crea y guarda un usuario administrador válido', () => {
    render(<UserAdministration />)

    abrirFormularioCrear()
    escribir('RUN', '123456785')
    escribir('Nombre', 'Juan')
    escribir('Apellidos', 'Pérez')
    escribir('Correo electrónico', 'juan@gmail.com')
    escribir('Contraseña', 'abcd')
    escribir('Fecha de nacimiento', '1990-01-01')
    escribir('Dirección', 'Av. Siempre Viva 123')
    escribir('Región', 'Región de Arica y Parinacota')
    escribir('Comuna', 'Arica')
    escribir('Tipo de usuario', 'admin')
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(screen.getByText('Usuario creado correctamente.')).toBeTruthy()
    expect(screen.getByText('juan@gmail.com')).toBeTruthy()
    expect(getUsers()).toHaveLength(1)
    expect(getUsers()[0].tipoUsuario).toBe('admin')
  })

  it('elimina un usuario tras confirmar la acción', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    registerUser({
      id: '1',
      run: '123456785',
      nombre: 'Ana',
      apellidos: 'Pérez',
      correo: 'ana@gmail.com',
      contrasena: 'abcd',
      tipoUsuario: 'cliente',
    })
    render(<UserAdministration />)

    expect(screen.getByText('ana@gmail.com')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(screen.getByText('Usuario eliminado correctamente.')).toBeTruthy()
    expect(screen.getByText('No se encontraron usuarios.')).toBeTruthy()
    expect(getUsers()).toHaveLength(0)
  })
})
