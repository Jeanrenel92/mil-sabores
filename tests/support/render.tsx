import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../../src/context/AuthProvider'
import RequireAuth from '../../src/routes/RequireAuth'
import type { UserRole } from '../../src/types/User'

/** Renderiza dentro de un router de memoria y del AuthProvider real. */
export function renderConSesion(ui: ReactElement, rutaInicial = '/') {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  )
}

/**
 * Igual que en la app: la página protegida se monta solo cuando la sesión
 * ya se recuperó y el usuario tiene el rol pedido.
 */
export function renderProtegido(ui: ReactElement, rol: UserRole = 'ADMIN') {
  return renderConSesion(<RequireAuth rol={rol}>{ui}</RequireAuth>)
}
