import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import type { UserRole } from '../types/User'

interface RequireAuthProps {
  children: ReactNode
  /** Si se indica, además de tener sesión el usuario debe tener alguno de estos roles. */
  rol?: UserRole | UserRole[]
}

/**
 * Restringe una interfaz a usuarios con sesión (y opcionalmente con un rol).
 * Es una ayuda para la experiencia de uso: la seguridad real la aplica el backend,
 * que responde 401/403 aunque alguien salte esta pantalla.
 */
function RequireAuth({ children, rol }: RequireAuthProps) {
  const { usuario, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <p className="text-center text-muted my-5" role="status">
        Verificando sesión...
      </p>
    )
  }

  if (!usuario) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (rol && !(Array.isArray(rol) ? rol : [rol]).includes(usuario.rol)) {
    return <Navigate to="/" replace />
  }

  return children
}

export default RequireAuth
