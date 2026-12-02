import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest, renewSession, setAccessToken } from '../src/services/api'
import * as authService from '../src/services/authService'
import { ADMIN, fakeApi } from './support/fakeApi'

beforeEach(() => fakeApi.instalar())
afterEach(() => vi.unstubAllGlobals())

describe('Cliente de la API', () => {
  it('envía el access token en el header Authorization', async () => {
    await authService.login(ADMIN.correo, ADMIN.contrasena)
    await apiRequest('/api/usuarios')

    const [, init] = vi.mocked(fetch).mock.calls.at(-1)!
    expect(new Headers(init?.headers).get('Authorization')).toMatch(/^Bearer token-/)
    expect(init?.credentials).toBe('include')
  })

  it('si el token venció, lo renueva con la cookie y repite la petición', async () => {
    await authService.login(ADMIN.correo, ADMIN.contrasena)
    fakeApi.estado.tokens.clear() // el access token deja de ser válido

    const usuarios = await apiRequest<unknown[]>('/api/usuarios')

    expect(usuarios).toHaveLength(1)
    expect(fakeApi.llamadas().map((l) => l.ruta)).toEqual([
      '/api/auth/login',
      '/api/usuarios',
      '/api/auth/refresh',
      '/api/usuarios',
    ])
  })

  it('si tampoco hay cookie vigente, falla con 401', async () => {
    setAccessToken('token-vencido')

    await expect(apiRequest('/api/usuarios')).rejects.toMatchObject({ status: 401 })
  })

  it('varias renovaciones simultáneas hacen una sola llamada (el backend rota el refresh)', async () => {
    fakeApi.conSesion(ADMIN.correo)

    await Promise.all([renewSession(), renewSession(), renewSession()])

    expect(fakeApi.llamadas().filter((l) => l.ruta === '/api/auth/refresh')).toHaveLength(1)
  })

  it('convierte las respuestas de error en ApiError con los errores por campo', async () => {
    const error = await authService
      .register({
        run: '111111111', nombre: 'X', apellidos: 'Y', correo: ADMIN.correo, contrasena: 'clave1',
        fechaNacimiento: '2000-01-01', region: 'R', comuna: 'C', direccion: 'D',
      })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, errores: { correo: expect.any(String) } })
  })
})
