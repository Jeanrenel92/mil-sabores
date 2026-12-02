import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { ADMIN_BASE_PATH } from '../../data/adminConfig'

/** Acciones de cuenta del encabezado: cambian según haya sesión y según el rol. */
function SessionActions() {
  const { usuario, status, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  if (status === 'loading') return null

  if (!usuario) {
    return (
      <div className="header__actions">
        <Link to="/login" className="btn btn-outline-danger btn-sm rounded-pill fw-bold">
          Iniciar sesión
        </Link>
        <Link to="/registro" className="btn btn-danger btn-sm rounded-pill fw-bold">
          Registrarse
        </Link>
      </div>
    )
  }

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="header__actions">
      <span className="small text-muted">Hola, {usuario.nombre}</span>
      {isAdmin && (
        <Link to={ADMIN_BASE_PATH} className="btn btn-outline-dark btn-sm rounded-pill fw-bold">
          Panel admin
        </Link>
      )}
      <Link to="/mis-pedidos" className="btn btn-outline-danger btn-sm rounded-pill fw-bold">
        Mis pedidos
      </Link>
      <button type="button" className="btn btn-danger btn-sm rounded-pill fw-bold" onClick={handleLogout}>
        Cerrar sesión
      </button>
    </div>
  )
}

export default SessionActions
