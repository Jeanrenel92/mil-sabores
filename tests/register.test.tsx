// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Register from '../src/components/Register'
import { getUsers, registerUser } from '../src/services/userService'

afterEach(cleanup)

beforeEach(() => {
  localStorage.clear()
})

function completarFormulario(correo: string) {
  fireEvent.change(screen.getByLabelText('RUN'), {
    target: { value: '123456785' },
  })
  fireEvent.change(screen.getByLabelText('Nombre'), {
    target: { value: 'Ana' },
  })
  fireEvent.change(screen.getByLabelText('Correo electrónico'), {
    target: { value: correo },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'abcd' },
  })
}

describe('Registro', () => {
  it('valida los campos obligatorios', () => {
    render(<Register />)

    fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }))

    expect(screen.getByText('El RUN es obligatorio.')).toBeTruthy()
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy()
    expect(screen.getByText('El correo es obligatorio.')).toBeTruthy()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeTruthy()
    expect(getUsers()).toHaveLength(0)
  })

  it('registra y guarda un usuario válido', () => {
    render(<Register />)

    completarFormulario('ana@gmail.com')
    fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }))

    expect(screen.getByText('¡Cuenta creada exitosamente!')).toBeTruthy()
    expect(getUsers()).toHaveLength(1)
    expect(getUsers()[0].correo).toBe('ana@gmail.com')
    expect(getUsers()[0].tipoUsuario).toBe('cliente')
  })

  it('no permite registrar un correo que ya existe', () => {
    registerUser({
      id: '1',
      run: '111111111',
      nombre: 'Luis',
      apellidos: 'Soto',
      correo: 'ana@gmail.com',
      contrasena: 'abcd',
      tipoUsuario: 'cliente',
    })
    render(<Register />)

    completarFormulario('ana@gmail.com')
    fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }))

    expect(
      screen.getByText('Ya existe una cuenta registrada con este correo.'),
    ).toBeTruthy()
    expect(getUsers()).toHaveLength(1)
  })
})
