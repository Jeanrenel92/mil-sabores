import type { HeaderLink } from '../components/organisms/Header'

export const ADMIN_BASE_PATH = '/admin'

export type AdminIconKey = 'resumen' | 'catalogo' | 'usuarios' | 'pedidos' | 'tienda'

export interface AdminLink extends HeaderLink {
  icon: AdminIconKey
}

export const adminHeaderLinks: AdminLink[] = [
  { label: 'Resumen', href: `${ADMIN_BASE_PATH}/resumen`, icon: 'resumen' },
  { label: 'Catálogo', href: `${ADMIN_BASE_PATH}/catalogo`, icon: 'catalogo' },
  { label: 'Usuarios', href: `${ADMIN_BASE_PATH}/usuarios`, icon: 'usuarios' },
  { label: 'Pedidos', href: `${ADMIN_BASE_PATH}/pedidos`, icon: 'pedidos' },
  { label: 'Vista tienda', href: '/', icon: 'tienda' },
]
