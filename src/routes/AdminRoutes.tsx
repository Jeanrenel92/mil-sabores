import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import UserAdministration from '../components/UserAdministration'
import { adminHomePath } from '../data/adminConfig'
import { useAuth } from '../context/useAuth'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage'
import CatalogAdminPage from '../pages/admin/CatalogAdminPage'
import OrdersAdminPage from '../pages/admin/OrdersAdminPage'
import AdminLayout from '../templates/AdminLayout'

function AdminRoutes() {
  const { usuario } = useAuth()
  const home = adminHomePath(usuario?.rol ?? 'ADMIN')
  // Resumen y usuarios son solo del administrador: el vendedor vuelve a su pantalla.
  const soloAdmin = (page: ReactNode) =>
    usuario?.rol === 'ADMIN' ? page : <Navigate to={home} replace />

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to={home} replace />} />
        <Route path="resumen" element={soloAdmin(<AdminDashboardPage />)} />
        <Route path="catalogo" element={<CatalogAdminPage />} />
        <Route path="usuarios" element={soloAdmin(<UserAdministration />)} />
        <Route path="pedidos" element={<OrdersAdminPage />} />
        <Route path="*" element={<Navigate to={home} replace />} />
      </Route>
    </Routes>
  )
}

export default AdminRoutes
