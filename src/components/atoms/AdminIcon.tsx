import type { ReactNode } from 'react'
import type { AdminIconKey } from '../../data/adminConfig'

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const icons: Record<AdminIconKey, ReactNode> = {
  // Cuadrícula de paneles.
  resumen: (
    <>
      <rect x="2.5" y="2.5" width="6" height="6" rx="1.2" {...stroke} />
      <rect x="11.5" y="2.5" width="6" height="6" rx="1.2" {...stroke} />
      <rect x="2.5" y="11.5" width="6" height="6" rx="1.2" {...stroke} />
      <rect x="11.5" y="11.5" width="6" height="6" rx="1.2" {...stroke} />
    </>
  ),
  // Caja de productos.
  catalogo: (
    <>
      <path d="M3 6.5 10 3l7 3.5v8L10 18l-7-3.5v-8Z" {...stroke} />
      <path d="m3.5 6.8 6.5 3.4 6.5-3.4M10 10.5V18" {...stroke} />
    </>
  ),
  // Dos personas.
  usuarios: (
    <>
      <circle cx="7.5" cy="6.5" r="3" {...stroke} />
      <path d="M2 16.5c0-3 2.4-5 5.5-5s5.5 2 5.5 5" {...stroke} />
      <path d="M13 3.8a3 3 0 0 1 0 5.4M15 11.8c1.7.7 3 2.2 3 4.7" {...stroke} />
    </>
  ),
  // Portapapeles con líneas.
  pedidos: (
    <>
      <rect x="4" y="3.5" width="12" height="14" rx="1.8" {...stroke} />
      <path d="M7.5 3.5V2.8c0-.4.3-.8.8-.8h3.4c.5 0 .8.4.8.8v.7" {...stroke} />
      <path d="M7 9h6M7 12h6M7 15h3.5" {...stroke} />
    </>
  ),
  // Toldo de tienda.
  tienda: (
    <>
      <path d="M3 8.5 4.5 3.8h11L17 8.5" {...stroke} />
      <path d="M4 8.5v7.7h12V8.5M7 16.2v-4.8h6v4.8" {...stroke} />
      <path d="M3 8.5a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 2 0" {...stroke} />
    </>
  ),
}

interface AdminIconProps {
  name: AdminIconKey
}

/** Ícono decorativo del menú del panel: el texto del enlace ya describe la acción. */
function AdminIcon({ name }: AdminIconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-icon={name}>
      {icons[name]}
    </svg>
  )
}

export default AdminIcon
