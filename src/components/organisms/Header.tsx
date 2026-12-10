import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { images } from '../../assets/image'
import Logo from '../atoms/Logo'
import NavLink from '../atoms/NavLink'
import { useCart } from '../../context/useCart'
import '../../styles/organisms/header.css'

export interface HeaderLink {
  label: string
  href: string
}

interface HeaderProps {
  logoSrc?: string
  logoText: string
  links: HeaderLink[]
  logoHref?: string
  actions?: ReactNode
  accountEmail?: string | null
}

const CART_HREF = '/carrito'

function CartNavLink({ href }: { href: string }) {
  const { itemCount } = useCart()

  return (
    <NavLink to={href} className="header__cartLink">
      <i className="bi bi-cart3" aria-hidden="true" />
      <span className="visually-hidden">
        Carrito, {itemCount} producto{itemCount === 1 ? '' : 's'}
      </span>
      <span className="header__cartCount" aria-hidden="true">
        {itemCount}
      </span>
    </NavLink>
  )
}

function Header({
  logoSrc = images.logo.logo_1000,
  logoText,
  links,
  logoHref = '/',
  actions,
  accountEmail,
}: HeaderProps) {
  const { pathname } = useLocation()
  // Menú móvil: se recuerda en qué ruta se abrió, así se cierra solo al navegar.
  const [openAt, setOpenAt] = useState<string | null>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const open = openAt === pathname

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenAt(null)
      toggleRef.current?.focus()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  // Sin enlaces (panel admin) el encabezado es una sola fila: marca a la izquierda, acciones a la derecha.
  const simple = links.length === 0
  const cartLink = links.find((link) => link.href === CART_HREF)
  const menuLinks = links.filter((link) => link.href !== CART_HREF)

  return (
    <header className={`header${simple ? ' header--simple' : ''}${open ? ' header--open' : ''}`}>
      <div className="contenedor header__inner">
        <div className="header__brand">
          <Logo src={logoSrc} text={logoText} href={logoHref} />
          {accountEmail && (
            <span className="header__accountEmail">{accountEmail}</span>
          )}
        </div>

        {!simple && (
          <>
            <nav id="header-menu" className="header__nav" aria-label="Principal">
              <ul className="header__menu">
                {menuLinks.map((link) => (
                  <li key={link.href}>
                    <NavLink to={link.href}>{link.label}</NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            {cartLink && (
              <div className="header__cart">
                <CartNavLink href={cartLink.href} />
              </div>
            )}

            <button
              ref={toggleRef}
              type="button"
              className="header__toggle"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={open}
              aria-controls="header-menu"
              onClick={() => setOpenAt(open ? null : pathname)}
            >
              <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'}`} aria-hidden="true" />
            </button>
          </>
        )}

        {actions && <div className="header__extras">{actions}</div>}
      </div>
    </header>
  )
}

export default Header
