import { useEffect, useState } from 'react'
import SectionHeader from '../../components/molecules/SectionHeader'
import { ApiError } from '../../services/api'
import { changeOrderStatus, getAllOrders, siguientesEstados } from '../../services/orderService'
import type { Order, OrderStatus } from '../../types/order'
import '../../styles/admin/catalogAdminPage.css'

const estados: OrderStatus[] = ['PENDIENTE', 'PAGADO', 'ENTREGADO', 'CANCELADO']

const textoAccion: Record<OrderStatus, string> = {
  PENDIENTE: 'Pendiente',
  PAGADO: 'Marcar pagado',
  ENTREGADO: 'Marcar entregado',
  CANCELADO: 'Cancelar',
}

const pesos = (valor: number) => `$${valor.toLocaleString('es-CL')}`
const formatoFecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' })

/** Gestión de pedidos (solo ADMIN): listado, filtro por estado y cambio de estado. */
function OrdersAdminPage() {
  const [pedidos, setPedidos] = useState<Order[]>([])
  const [filtro, setFiltro] = useState<OrderStatus | ''>('')
  const [cargando, setCargando] = useState(true)
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    let activo = true
    getAllOrders(filtro || undefined)
      .then((lista) => activo && setPedidos(lista))
      .catch((e: unknown) => activo && setMensaje(e instanceof ApiError ? e.message : 'No se pudieron cargar los pedidos.'))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [filtro])

  const cambiarEstado = async (pedido: Order, estado: OrderStatus) => {
    if (estado === 'CANCELADO' && !window.confirm(`¿Cancelar el pedido N° ${pedido.id}?`)) return
    setMensaje('')
    try {
      const actualizado = await changeOrderStatus(pedido.id, estado)
      setPedidos((actuales) =>
        actuales
          .map((p) => (p.id === actualizado.id ? actualizado : p))
          .filter((p) => !filtro || p.estado === filtro),
      )
      setMensaje(`Pedido N° ${pedido.id} actualizado a ${estado}.`)
    } catch (e) {
      setMensaje(e instanceof ApiError ? e.message : 'No se pudo actualizar el pedido.')
    }
  }

  return (
    <div className="catalogAdminPage">
      <div className="contenedor">
        <SectionHeader
          tag="VENTAS"
          title="Pedidos"
          description="Revisa los pedidos de tus clientes y actualiza su estado."
          className="catalogAdminPage__header"
        />

        {mensaje && <div className="alert alert-info" role="status">{mensaje}</div>}

        <section className="catalogAdminPage__productPanel" aria-label="Pedidos">
          <div className="catalogAdminPage__panelHeading">
            <div>
              <h2 className="catalogAdminPage__panelTitle">Todos los pedidos</h2>
              <p className="catalogAdminPage__panelDescription">
                Estados: pendiente → pagado → entregado, o pendiente → cancelado.
              </p>
            </div>
            <label className="d-flex align-items-center gap-2">
              <span>Estado</span>
              <select
                className="form-select form-select-sm"
                value={filtro}
                onChange={(e) => {
                  setCargando(true)
                  setFiltro(e.target.value as OrderStatus | '')
                }}
              >
                <option value="">Todos</option>
                {estados.map((estado) => (
                  <option key={estado} value={estado}>{estado}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="table-responsive">
            <table className="table align-middle">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Productos</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted">
                      {cargando ? 'Cargando pedidos...' : 'No hay pedidos.'}
                    </td>
                  </tr>
                ) : (
                  pedidos.map((pedido) => (
                    <tr key={pedido.id}>
                      <td>{pedido.id}</td>
                      <td>{formatoFecha.format(new Date(pedido.fecha))}</td>
                      <td>
                        {pedido.cliente.nombre}
                        <br />
                        <small className="text-muted">{pedido.cliente.correo}</small>
                      </td>
                      <td>
                        {pedido.detalles.map((d) => (
                          <div key={d.codigo} className="small">{d.cantidad} × {d.nombre}</div>
                        ))}
                      </td>
                      <td>
                        {pesos(pedido.total)}
                        {pedido.descuento > 0 && (
                          <div className="small text-muted">desc. {pesos(pedido.descuento)}</div>
                        )}
                      </td>
                      <td>{pedido.estado}</td>
                      <td>
                        <div className="d-flex gap-2 flex-wrap">
                          {siguientesEstados[pedido.estado].map((siguiente) => (
                            <button
                              key={siguiente}
                              type="button"
                              className={`btn btn-sm ${siguiente === 'CANCELADO' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                              onClick={() => cambiarEstado(pedido, siguiente)}
                            >
                              {textoAccion[siguiente]}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

export default OrdersAdminPage
