import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import { ADMIN_BASE_PATH, ADMIN_PANEL_ROLES } from './data/adminConfig'
import AdminRoutes from './routes/AdminRoutes'
import ClientRoutes from './routes/ClientRoutes'
import RequireAuth from './routes/RequireAuth'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route
          path={`${ADMIN_BASE_PATH}/*`}
          element={
            <RequireAuth rol={ADMIN_PANEL_ROLES}>
              <AdminRoutes />
            </RequireAuth>
          }
        />
        <Route path="/*" element={<ClientRoutes />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
