import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setSessionListener } from '../services/api'
import * as authService from '../services/authService'
import type { User } from '../types/User'
import { AuthContext, type AuthStatus } from './authContext'

/**
 * Mantiene el estado de la sesión.
 * - El access token vive solo en memoria (dentro de api.ts), nunca en localStorage.
 * - Al cargar la página se pide /api/auth/refresh: si la cookie HttpOnly sigue vigente,
 *   la sesión se recupera aunque el usuario haya recargado.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  useEffect(() => {
    setSessionListener({
      onRenewed: (u) => {
        setUsuario(u)
        setStatus('authenticated')
      },
      onExpired: () => {
        setUsuario(null)
        setStatus('anonymous')
      },
    })

    let activo = true
    authService.restoreSession().then((u) => {
      if (!activo) return
      setUsuario(u)
      setStatus(u ? 'authenticated' : 'anonymous')
    })

    return () => {
      activo = false
      setSessionListener(null)
    }
  }, [])

  const login = useCallback(async (correo: string, contrasena: string) => {
    const u = await authService.login(correo, contrasena)
    setUsuario(u)
    setStatus('authenticated')
    return u
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUsuario(null)
      setStatus('anonymous')
    }
  }, [])

  const value = useMemo(
    () => ({ usuario, status, isAdmin: usuario?.rol === 'ADMIN', login, logout }),
    [usuario, status, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
