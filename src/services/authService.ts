import type { User } from '../types/User'
import { getUserByEmail, getUserById } from './userService'

const SESSION_KEY = 'milSabores_sesion'

/** Devuelve el usuario con sesión iniciada, o `null` si no hay sesión válida. */
export function getSessionUser(): User | null {
  const userId = localStorage.getItem(SESSION_KEY)
  if (!userId) return null

  const user = getUserById(userId)
  if (!user) {
    // El usuario fue eliminado: la sesión ya no es válida.
    localStorage.removeItem(SESSION_KEY)
    return null
  }

  return user
}

/** Comprueba las credenciales y guarda la sesión. Devuelve el usuario o `null`. */
export function login(correo: string, contrasena: string): User | null {
  const user = getUserByEmail(correo)
  if (!user || user.contrasena !== contrasena) return null

  localStorage.setItem(SESSION_KEY, user.id)
  return user
}

export function logout(): void {
  localStorage.removeItem(SESSION_KEY)
}
