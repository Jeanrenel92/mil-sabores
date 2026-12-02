import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Login from '../src/components/Login'
import { getSessionUser } from '../src/services/authService'
import { ADMIN_POR_DEFECTO, registerUser } from '../src/services/userService'

afterEach(cleanup)

beforeEach(() => {
  localStorage.clear()
})

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<h1>Inicio tienda</h1>} />
        <Route path="/admin" element={<h1>Panel admin</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

function enviar(correo: string, contrasena: string) {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), {
    target: { value: correo },
  })
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: contrasena },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

describe('Inicio de sesión', () => {
  it('exige correo y contraseña', () => {
    renderLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(screen.getByText('El correo es obligatorio.')).toBeTruthy()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeTruthy()
  })

  it('rechaza dominios de correo no permitidos', () => {
    renderLogin()
    enviar('persona@hotmail.com', 'clave1')

    expect(
      screen.getByText(
        'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.',
      ),
    ).toBeTruthy()
  })

  it('valida el largo de la contraseña', () => {
    renderLogin()
    enviar('persona@gmail.com', 'abc')

    expect(
      screen.getByText('La contraseña debe tener entre 4 y 10 caracteres.'),
    ).toBeTruthy()
  })

  it('informa credenciales incorrectas sin crear sesión', () => {
    renderLogin()
    enviar(ADMIN_POR_DEFECTO.correo, 'otraClave')

    expect(screen.getByText('Correo o contraseña incorrectos.')).toBeTruthy()
    expect(getSessionUser()).toBeNull()
  })

  it('lleva al administrador al panel y guarda la sesión', () => {
    renderLogin()
    enviar(ADMIN_POR_DEFECTO.correo, ADMIN_POR_DEFECTO.contrasena)

    expect(screen.getByRole('heading', { name: 'Panel admin' })).toBeTruthy()
    expect(getSessionUser()?.id).toBe(ADMIN_POR_DEFECTO.id)
  })

  it('lleva al cliente a la tienda', () => {
    registerUser({
      id: 'cliente-1',
      run: '190110222',
      nombre: 'Ana',
      apellidos: 'Pérez',
      correo: 'ana@gmail.com',
      contrasena: 'clave1',
      tipoUsuario: 'cliente',
    })

    renderLogin()
    enviar('ANA@gmail.com', 'clave1')

    expect(screen.getByRole('heading', { name: 'Inicio tienda' })).toBeTruthy()
    expect(getSessionUser()?.id).toBe('cliente-1')
  })
})
