// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Login from '../src/components/Login'
import { registerUser } from '../src/services/userService'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

beforeEach(() => {
  localStorage.clear()
  // El componente hace console.log al iniciar sesión; lo silenciamos.
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

function renderLogin() {
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  )
}

function completarYEnviar(correo: string, contrasena: string) {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), {
    target: { value: correo },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: contrasena },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

describe('Login', () => {
  it('muestra errores cuando los campos están vacíos', () => {
    renderLogin()

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(screen.getByText('El correo es obligatorio.')).toBeTruthy()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeTruthy()
  })

  it('rechaza credenciales incorrectas', () => {
    registerUser({
      id: '1',
      run: '123456785',
      nombre: 'Ana',
      apellidos: 'Pérez',
      correo: 'ana@gmail.com',
      contrasena: 'abcd',
      tipoUsuario: 'cliente',
    })
    renderLogin()

    completarYEnviar('ana@gmail.com', 'wrong')

    expect(screen.getByText('Correo o contraseña incorrectos.')).toBeTruthy()
  })

  it('inicia sesión con credenciales correctas', () => {
    registerUser({
      id: '1',
      run: '123456785',
      nombre: 'Ana',
      apellidos: 'Pérez',
      correo: 'ana@gmail.com',
      contrasena: 'abcd',
      tipoUsuario: 'cliente',
    })
    renderLogin()

    completarYEnviar('ana@gmail.com', 'abcd')

    expect(screen.getByText('Inicio de sesión correcto.')).toBeTruthy()
  })
})
