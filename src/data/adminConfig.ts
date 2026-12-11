import type { HeaderLink } from '../components/organisms/Header'
import type { UserRole } from '../types/User'

export const ADMIN_BASE_PATH = '/admin'

export type AdminIconKey = 'resumen' | 'catalogo' | 'usuarios' | 'pedidos' | 'tienda'

export interface AdminLink extends HeaderLink {
  icon: AdminIconKey
  /** Roles que ven este enlace y pueden entrar a la sección. */
  roles: UserRole[]
}

export const adminHeaderLinks: AdminLink[] = [
  { label: 'Resumen', href: `${ADMIN_BASE_PATH}/resumen`, icon: 'resumen', roles: ['ADMIN'] },
  { label: 'Catálogo', href: `${ADMIN_BASE_PATH}/catalogo`, icon: 'catalogo', roles: ['ADMIN', 'VENDEDOR'] },
  { label: 'Usuarios', href: `${ADMIN_BASE_PATH}/usuarios`, icon: 'usuarios', roles: ['ADMIN'] },
  { label: 'Pedidos', href: `${ADMIN_BASE_PATH}/pedidos`, icon: 'pedidos', roles: ['ADMIN', 'VENDEDOR'] },
  { label: 'Vista tienda', href: '/', icon: 'tienda', roles: ['ADMIN'] },
]

/** Roles que pueden entrar al panel (el vendedor solo en modo lectura). */
export const ADMIN_PANEL_ROLES: UserRole[] = ['ADMIN', 'VENDEDOR']

/** Primera pantalla del panel según el rol. */
export function adminHomePath(rol: UserRole): string {
  return rol === 'VENDEDOR' ? `${ADMIN_BASE_PATH}/catalogo` : `${ADMIN_BASE_PATH}/resumen`
}

/** Enlaces del menú que le corresponden al rol; al vendedor el catálogo se le llama "Productos". */
export function adminLinksFor(rol: UserRole): AdminLink[] {
  return adminHeaderLinks
    .filter((link) => link.roles.includes(rol))
    .map((link) =>
      rol === 'VENDEDOR' && link.icon === 'catalogo' ? { ...link, label: 'Productos' } : link,
    )
}
