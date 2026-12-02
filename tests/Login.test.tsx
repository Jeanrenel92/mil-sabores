import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import Login from '../src/components/Login'
import { ADMIN, fakeApi } from './support/fakeApi'
import { renderConSesion } from './support/render'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderLogin() {
  return renderConSesion(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<h1>Inicio tienda</h1>} />
      <Route path="/admin" element={<h1>Panel admin</h1>} />
    </Routes>,
    '/login',
  )
}

function enviar(correo: string, contrasena: string) {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: correo } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: contrasena } })
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

describe('Inicio de sesión', () => {
  it('exige correo y contraseña sin llamar al backend', () => {
    renderLogin()
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(screen.getByText('El correo es obligatorio.')).toBeTruthy()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeTruthy()
    expect(fakeApi.llamadas().some((l) => l.ruta === '/api/auth/login')).toBe(false)
  })

  it('rechaza dominios de correo no permitidos', () => {
    renderLogin()
    enviar('persona@hotmail.com', 'clave1')

    expect(
      screen.getByText('Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.'),
    ).toBeTruthy()
  })

  it('muestra el mensaje del backend si las credenciales son incorrectas', async () => {
    renderLogin()
    enviar(ADMIN.correo, 'otraClave')

    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeTruthy()
    expect(fakeApi.estado.sesionCookie).toBeNull()
  })

  it('lleva al administrador al panel', async () => {
    renderLogin()
    enviar(ADMIN.correo, ADMIN.contrasena)

    expect(await screen.findByRole('heading', { name: 'Panel admin' })).toBeTruthy()
  })

  it('lleva al cliente a la tienda', async () => {
    fakeApi.agregarCliente()
    renderLogin()
    enviar('ANA@gmail.com', 'clave1')

    expect(await screen.findByRole('heading', { name: 'Inicio tienda' })).toBeTruthy()
  })

  it('avisa si el backend no está disponible', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    renderLogin()
    await screen.findByRole('button', { name: 'Iniciar sesión' })
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    enviar(ADMIN.correo, ADMIN.contrasena)

    expect(await screen.findByText(/No se pudo conectar con el servidor/)).toBeTruthy()
  })
})
