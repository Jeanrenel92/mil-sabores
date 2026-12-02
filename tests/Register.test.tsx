import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Register from '../src/components/Register'
import { fakeApi } from './support/fakeApi'

beforeEach(() => fakeApi.instalar())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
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

const registrados = () => fakeApi.estado.usuarios.filter((u) => u.rol === 'CLIENTE')

describe('Registro de clientes', () => {
  it('muestra los errores de los campos obligatorios sin llamar al backend', () => {
    renderRegister()
    enviar()

    expect(screen.getByText('El RUN es obligatorio.')).toBeTruthy()
    expect(screen.getByText('Los apellidos son obligatorios.')).toBeTruthy()
    expect(screen.getByText('La contraseña es obligatoria.')).toBeTruthy()
    expect(screen.getByText('La fecha de nacimiento es obligatoria.')).toBeTruthy()
    expect(screen.getByText('La dirección es obligatoria.')).toBeTruthy()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('rechaza un RUN con dígito verificador incorrecto', () => {
    renderRegister()
    completar({ RUN: '19011022K' })
    enviar()

    expect(screen.getByText('El RUN no es válido.')).toBeTruthy()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('rechaza contraseñas que luego no permitirían iniciar sesión', () => {
    renderRegister()
    completar({ Contraseña: 'ab' })
    enviar()
    expect(screen.getByText('La contraseña debe tener entre 4 y 10 caracteres.')).toBeTruthy()

    completar({ Contraseña: ' abcd' })
    enviar()
    expect(screen.getByText('La contraseña no puede empezar ni terminar con espacios.')).toBeTruthy()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('crea la cuenta en el backend con el RUN normalizado', async () => {
    renderRegister()
    completar()
    enviar()

    expect(await screen.findByText(/¡Cuenta creada exitosamente!/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Inicia sesión' })).toBeTruthy()
    expect(registrados()).toEqual([
      expect.objectContaining({ run: '190110222', correo: 'ana@gmail.com', comuna: 'Santiago' }),
    ])
  })

  it('muestra el error del backend si el correo o el RUN ya existen', async () => {
    fakeApi.agregarCliente({ correo: 'ana@gmail.com', run: '111111112' })
    renderRegister()
    completar()
    enviar()

    expect(
      await screen.findByText('Ya existe una cuenta registrada con este RUN o correo.'),
    ).toBeTruthy()
    expect(screen.getByText('Ya existe un usuario registrado con este correo.')).toBeTruthy()
    expect(registrados()).toHaveLength(1)
  })
})
