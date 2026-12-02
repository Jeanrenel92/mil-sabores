import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'
import { getSessionUser, login } from '../src/services/authService'
import { ADMIN_POR_DEFECTO, registerUser } from '../src/services/userService'

afterEach(cleanup)

beforeEach(() => {
  localStorage.clear()
})

function renderApp(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Acceso al panel de administración', () => {
  it('redirige al login si no hay sesión', () => {
    renderApp('/admin/catalogo')

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('no deja entrar a un cliente', () => {
    registerUser({
      id: 'cliente-1',
      run: '190110222',
      nombre: 'Ana',
      apellidos: 'Pérez',
      correo: 'ana@gmail.com',
      contrasena: 'clave1',
      tipoUsuario: 'cliente',
    })
    login('ana@gmail.com', 'clave1')

    renderApp('/admin')

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })

  it('tras iniciar sesión vuelve a la página de admin solicitada', () => {
    renderApp('/admin/catalogo')

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: ADMIN_POR_DEFECTO.correo },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: ADMIN_POR_DEFECTO.contrasena },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      screen.getByRole('heading', { name: 'Catálogo de productos' }),
    ).toBeTruthy()
    expect(screen.getByText(ADMIN_POR_DEFECTO.correo)).toBeTruthy()
  })

  it('cerrar sesión termina la sesión y vuelve al login', () => {
    login(ADMIN_POR_DEFECTO.correo, ADMIN_POR_DEFECTO.contrasena)
    renderApp('/admin/resumen')

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(getSessionUser()).toBeNull()
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })
})
