import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import AdminIcon from '../components/atoms/AdminIcon'
import Header from '../components/organisms/Header'
import { ADMIN_BASE_PATH, adminHomePath, adminLinksFor } from '../data/adminConfig'
import { useAuth } from '../context/useAuth'
import '../styles/admin/adminLayout.css'

function AdminLayout() {
  const navigate = useNavigate()
  const { usuario: sessionUser, logout } = useAuth()
  // Solo se usa bajo 760px: en escritorio el menú siempre está visible.
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <Header
        logoText="Mil Sabores · Admin"
        logoHref={sessionUser ? adminHomePath(sessionUser.rol) : ADMIN_BASE_PATH}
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

          <button
            ref={menuButtonRef}
            type="button"
            className="adminDashboard__menuButton"
            aria-expanded={menuOpen}
            aria-controls="admin-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <i className="bi bi-list" aria-hidden="true" />
            Menú
          </button>

          <nav
            id="admin-menu"
            className={`adminDashboard__nav${menuOpen ? ' adminDashboard__nav--open' : ''}`}
            aria-label="Administración"
          >
            {(sessionUser ? adminLinksFor(sessionUser.rol) : []).map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                onClick={() => setMenuOpen(false)}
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
