import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Register from '../src/components/Register'
import { getUserByEmail } from '../src/services/userService'

afterEach(cleanup)

beforeEach(() => {
  localStorage.clear()
})

function renderRegister() {
  return render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>,
  )
}

function completar(valores: Partial<Record<string, string>> = {}) {
  const datos = {
    RUN: '19.011.022-2',
    Nombre: 'Ana',
    Apellidos: 'Pérez Soto',
    'Correo electrónico': 'ana@gmail.com',
    Contraseña: 'clave1',
    'Fecha de nacimiento': '2000-05-10',
    Región: 'Región Metropolitana de Santiago',
    Comuna: 'Santiago',
    Dirección: 'Av. Siempre Viva 123',
    ...valores,
  }

  // La región va antes que la comuna: al cambiarla se reinicia la comuna.
  for (const etiqueta of Object.keys(datos)) {
    fireEvent.change(screen.getByLabelText(etiqueta), {
      target: { value: datos[etiqueta as keyof typeof datos] },
    })
  }
}

function enviar() {
  fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }))
}

describe('Registro de clientes', () => {
  it('muestra los errores de los campos obligatorios', () => {
    renderRegister()
    enviar()

    expect(screen.getByText('El RUN es obligatorio.')).toBeTruthy()
    expect(screen.getByText('Los apellidos son obligatorios.')).toBeTruthy()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeTruthy()
    expect(screen.getByText('La fecha de nacimiento es obligatoria.')).toBeTruthy()
    expect(screen.getByText('La dirección es obligatoria.')).toBeTruthy()
  })

  it('rechaza un RUN con dígito verificador incorrecto', () => {
    renderRegister()
    completar({ RUN: '19011022K' })
    enviar()

    expect(screen.getByText('El RUN no es válido.')).toBeTruthy()
    expect(getUserByEmail('ana@gmail.com')).toBeUndefined()
  })

  it('rechaza contraseñas que luego no permitirían iniciar sesión', () => {
    renderRegister()
    completar({ Contraseña: 'ab' })
    enviar()
    expect(
      screen.getByText('La contraseña debe tener entre 4 y 10 caracteres.'),
    ).toBeTruthy()

    completar({ Contraseña: ' abcd' })
    enviar()
    expect(
      screen.getByText('La contraseña no puede empezar ni terminar con espacios.'),
    ).toBeTruthy()

    expect(getUserByEmail('ana@gmail.com')).toBeUndefined()
  })

  it('crea la cuenta con el RUN normalizado y una contraseña válida para el login', () => {
    renderRegister()
    completar()
    enviar()

    expect(screen.getByText(/¡Cuenta creada exitosamente!/)).toBeTruthy()

    const usuario = getUserByEmail('ana@gmail.com')
    expect(usuario?.run).toBe('190110222')
    expect(usuario?.tipoUsuario).toBe('cliente')
    expect(usuario?.comuna).toBe('Santiago')
    expect(usuario?.contrasena).toBe('clave1')
  })

  it('no permite registrar dos veces el mismo correo o RUN', () => {
    renderRegister()
    completar()
    enviar()

    completar({ 'Correo electrónico': 'otra@gmail.com' })
    enviar()

    expect(
      screen.getByText('Ya existe una cuenta registrada con este RUN o correo.'),
    ).toBeTruthy()
    expect(getUserByEmail('otra@gmail.com')).toBeUndefined()
  })
})
