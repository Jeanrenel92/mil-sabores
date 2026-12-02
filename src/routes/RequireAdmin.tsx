import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { getSessionUser } from '../services/authService'

/** Solo deja pasar a usuarios con sesión iniciada y rol "admin". */
function RequireAdmin({ children }: { children: ReactNode }) {
  const location = useLocation()
  const user = getSessionUser()

  if (!user || user.tipoUsuario !== 'admin') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}

export default RequireAdmin
