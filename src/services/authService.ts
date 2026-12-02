import type { AuthResponse, RegistroInput, User } from '../types/User'
import { apiRequest, renewSession, setAccessToken } from './api'

/** Inicia sesión: el backend devuelve el access token y deja el refresh token en una cookie HttpOnly. */
export async function login(correo: string, contrasena: string): Promise<User> {
  const sesion = await apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: { correo, contrasena },
    retryOn401: false,
  })
  setAccessToken(sesion.accessToken)
  return sesion.usuario
}

/** Recupera la sesión al recargar la página usando la cookie de refresh. */
export async function restoreSession(): Promise<User | null> {
  const sesion = await renewSession()
  return sesion?.usuario ?? null
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>('/api/auth/logout', { method: 'POST', retryOn401: false })
  } finally {
    setAccessToken(null)
  }
}

export function register(datos: RegistroInput): Promise<User> {
  return apiRequest<User>('/api/auth/register', { method: 'POST', body: datos, retryOn401: false })
}
