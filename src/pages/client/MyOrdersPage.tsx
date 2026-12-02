import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../services/api'
import { getMyOrders } from '../../services/orderService'
import type { Order, OrderStatus } from '../../types/order'

const etiquetaEstado: Record<OrderStatus, { texto: string; clase: string }> = {
  PENDIENTE: { texto: 'Pendiente', clase: 'bg-warning text-dark' },
  PAGADO: { texto: 'Pagado', clase: 'bg-info text-dark' },
  ENTREGADO: { texto: 'Entregado', clase: 'bg-success' },
  CANCELADO: { texto: 'Cancelado', clase: 'bg-secondary' },
}

const formatoFecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' })

/** Pedidos del cliente con sesión. La ruta está protegida con RequireAuth. */
function MyOrdersPage() {
  const [pedidos, setPedidos] = useState<Order[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    getMyOrders()
      .then((lista) => activo && setPedidos(lista))
      .catch((e: unknown) => activo && setError(e instanceof ApiError ? e.message : 'No se pudieron cargar tus pedidos.'))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [])

  return (
    <section className="container my-5" style={{ minHeight: '50vh' }}>
      <h2 className="mb-4 fw-bold">Mis pedidos</h2>

      {cargando && <p className="text-muted" role="status">Cargando pedidos...</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {!cargando && !error && pedidos.length === 0 && (
        <div className="text-center py-5">
          <p className="text-muted">Todavía no tienes pedidos.</p>
          <Link to="/catalogo" className="btn btn-danger rounded-pill px-4 fw-bold">
            Ir al catálogo
          </Link>
        </div>
      )}

      <div className="d-flex flex-column gap-3">
        {pedidos.map((pedido) => (
          <article key={pedido.id} className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="h6 fw-bold mb-0">Pedido N° {pedido.id}</h3>
                <span className={`badge ${etiquetaEstado[pedido.estado].clase}`}>
                  {etiquetaEstado[pedido.estado].texto}
                </span>
              </div>
              <p className="small text-muted mb-2">{formatoFecha.format(new Date(pedido.fecha))}</p>
              <ul className="list-unstyled small mb-2">
                {pedido.detalles.map((d) => (
                  <li key={d.codigo}>
                    {d.cantidad} × {d.nombre} — ${d.subtotal.toLocaleString('es-CL')}
                  </li>
                ))}
              </ul>
              {pedido.descuento > 0 && (
                <p className="small mb-1">Descuento: -${pedido.descuento.toLocaleString('es-CL')}</p>
              )}
              <p className="fw-bold mb-0">Total: ${pedido.total.toLocaleString('es-CL')}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default MyOrdersPage
