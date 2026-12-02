import { createContext } from 'react'
import type { User } from '../types/User'

/** loading = comprobando si hay sesión al cargar la página (no redirigir todavía). */
export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  usuario: User | null
  status: AuthStatus
  isAdmin: boolean
  login: (correo: string, contrasena: string) => Promise<User>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
