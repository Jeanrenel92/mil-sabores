import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { ADMIN_BASE_PATH, adminHomePath } from '../../data/adminConfig'
import '../../styles/organisms/accountMenu.css'

/** Acciones de cuenta del encabezado: cambian según haya sesión y según el rol. */
function SessionActions() {
  const { usuario, status, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  // Si se abrió con el teclado, el foco pasa al primer elemento del menú.
  const focusFirst = useRef(false)

  useEffect(() => {
    if (!open) return
    if (focusFirst.current) {
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
      focusFirst.current = false
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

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
    setOpen(false)
    await logout()
    navigate('/', { replace: true })
  }

  const handleButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusFirst.current = true
      setOpen(true)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    )
    const index = items.indexOf(document.activeElement as HTMLElement)
    const move = (target: number) => {
      event.preventDefault()
      items[(target + items.length) % items.length]?.focus()
    }
    if (event.key === 'ArrowDown') move(index + 1)
    else if (event.key === 'ArrowUp') move(index - 1)
    else if (event.key === 'Home') move(0)
    else if (event.key === 'End') move(items.length - 1)
    else if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div className="header__actions">
      <div className="accountMenu" ref={wrapperRef}>
        <button
          ref={buttonRef}
          type="button"
          className="accountMenu__button btn btn-outline-danger btn-sm rounded-pill fw-bold"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => {
            focusFirst.current = false
            setOpen((current) => !current)
          }}
          onKeyDown={handleButtonKeyDown}
        >
          Hola, {usuario.nombre}
          <i className="bi bi-caret-down-fill accountMenu__caret" aria-hidden="true" />
        </button>

        {open && (
          <ul
            id={menuId}
            ref={menuRef}
            className="accountMenu__list"
            role="menu"
            aria-label="Cuenta"
            onKeyDown={handleMenuKeyDown}
          >
            <li role="none">
              <Link
                to="/mis-pedidos"
                role="menuitem"
                className="accountMenu__item"
                onClick={() => setOpen(false)}
              >
                Mis pedidos
              </Link>
            </li>
            {(isAdmin || usuario.rol === 'VENDEDOR') && (
              <li role="none">
                <Link
                  to={isAdmin ? ADMIN_BASE_PATH : adminHomePath(usuario.rol)}
                  role="menuitem"
                  className="accountMenu__item"
                  onClick={() => setOpen(false)}
                >
                  {isAdmin ? 'Panel admin' : 'Panel vendedor'}
                </Link>
              </li>
            )}
            <li role="none">
              <button
                type="button"
                role="menuitem"
                className="accountMenu__item accountMenu__item--danger"
                onClick={handleLogout}
              >
                Cerrar sesión
              </button>
            </li>
          </ul>
        )}
      </div>
    </div>
  )
}

export default SessionActions
