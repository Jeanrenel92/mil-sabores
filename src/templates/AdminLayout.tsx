import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import AdminIcon from '../components/atoms/AdminIcon'
import Header from '../components/organisms/Header'
import { ADMIN_BASE_PATH, adminHeaderLinks } from '../data/adminConfig'
import { useAuth } from '../context/useAuth'
import '../styles/admin/adminLayout.css'

function AdminLayout() {
  const navigate = useNavigate()
  const { usuario: sessionUser, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <Header
        logoText="Mil Sabores · Admin"
        logoHref={ADMIN_BASE_PATH}
        links={[]}
        accountEmail={sessionUser?.correo ?? null}
        actions={
          <button
            type="button"
            className="btn btn-outline-danger btn-sm rounded-pill fw-bold"
            onClick={handleLogout}
          >
            Cerrar sesión
          </button>
        }
      />

      <div className="adminDashboard">
        <aside className="adminDashboard__sidebar">
          <div className="adminDashboard__heading">
            <span className="adminDashboard__eyebrow">MENÚ PRINCIPAL</span>
          </div>

          <nav className="adminDashboard__nav" aria-label="Administración">
            {adminHeaderLinks.map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                className={({ isActive }) =>
                  `adminDashboard__link${isActive ? ' adminDashboard__link--active' : ''}`
                }
              >
                <span className="adminDashboard__linkIcon" aria-hidden="true">
                  <AdminIcon name={link.icon} />
                </span>
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="adminDashboard__main">
          <Outlet />
        </main>
      </div>
    </>
  )
}

export default AdminLayout
