import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useCart } from '../../context/useCart';
import { ApiError } from '../../services/api';
import { createOrder, getMyOrders } from '../../services/orderService';
import type { Order } from '../../types/order';
import { MENSAJE_SIN_MAS_STOCK, sinMasStock } from '../../utils/stock';
import '../../styles/client/cartPage.css';

const CartPage = () => {
    const { items, addProduct, decrementProduct, removeProduct, clearCart } = useCart();
    const { usuario } = useAuth();
    const navigate = useNavigate();
    const [pedido, setPedido] = useState<Order | null>(null);
    const [procesando, setProcesando] = useState(false);
    const [error, setError] = useState('');
    // Es el primer pedido si el usuario no tiene ninguno que no esté cancelado (igual que el backend).
    // Se guarda junto al id del usuario para no mostrar el descuento de otra sesión.
    const [primerPedido, setPrimerPedido] = useState<{ id: number; primero: boolean } | null>(null);
    const usuarioId = usuario?.id;

    useEffect(() => {
        if (usuarioId === undefined) return;
        let activo = true;
        getMyOrders()
            .then((pedidos) => {
                if (activo) setPrimerPedido({ id: usuarioId, primero: !pedidos.some((p) => p.estado !== 'CANCELADO') });
            })
            .catch(() => {
                // Si no se puede consultar, no se promete un descuento.
                if (activo) setPrimerPedido({ id: usuarioId, primero: false });
            });
        return () => {
            activo = false;
        };
    }, [usuarioId]);

    const completeOrder = async () => {
        setError('');
        // Confirmar el pedido exige sesión: se vuelve al carrito después de iniciarla.
        if (!usuario) {
            navigate('/login', { state: { from: '/carrito' } });
            return;
        }

        setProcesando(true);
        try {
            // Solo se envían códigos y cantidades: el backend pone precios y descuento.
            const creado = await createOrder(
                items.map(({ producto, cantidad }) => ({ codigo: producto.codigo, cantidad })),
            );
            clearCart();
            if (usuarioId !== undefined) setPrimerPedido({ id: usuarioId, primero: false });
            setPedido(creado);
        } catch (e) {
            // Si falta stock, el detalle (qué producto y cuántas unidades quedan) viene en errores.items.
            setError(e instanceof ApiError ? (e.errores.items ?? e.message) : 'No se pudo completar el pedido.');
        } finally {
            setProcesando(false);
        }
    };

    const subtotal = items.reduce(
        (acc, item) => acc + item.producto.precio * item.cantidad,
        0,
    );
    const conDescuento = usuarioId !== undefined && primerPedido?.id === usuarioId && primerPedido.primero && items.length > 0;
    // Mismo redondeo que el backend.
    const descuento = conDescuento ? Math.round(subtotal * 0.1) : 0;
    const total = subtotal - descuento;

    return (
        <section className="container my-5" style={{ minHeight: '50vh' }}>
            <h2 className="mb-4 fw-bold text-center text-md-start">Tu Carrito de Compras</h2>
            
            <div className="row">
                {/* Columna Izquierda: Lista de Productos */}
                <div className="col-lg-8 mb-4">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            {items.length === 0 ? (
                                <div className="text-center py-5">
                                    <i className="bi bi-cart-x text-muted" style={{ fontSize: '4rem' }}></i>
                                    <h4 className="text-muted mt-3 mb-4">Tu carrito está vacío</h4>
                                    <Link to="/catalogo" className="btn btn-danger rounded-pill px-4 fw-bold">
                                        Ir al Catálogo
                                    </Link>
                                </div>
                            ) : (
                                items.map(({ producto, cantidad }) => (
                                    <div key={producto.codigo} className="d-flex justify-content-between align-items-center border-bottom pb-3 mb-3 gap-3">
                                        <div className="d-flex align-items-center">
                                            <img src={producto.imagen} alt={producto.nombre} style={{ width: '80px', height: '80px', objectFit: 'cover' }} className="rounded me-3 shadow-sm" />
                                            <div>
                                                <h6 className="fw-bold mb-0">{producto.nombre}</h6>
                                                <small className="text-muted">${producto.precio.toLocaleString('es-CL')} c/u</small>
                                                <div className="d-flex align-items-center gap-2 mt-2">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-secondary"
                                                        aria-label={`Quitar una unidad de ${producto.nombre}`}
                                                        onClick={() => decrementProduct(producto.codigo)}
                                                    >
                                                        <i className="bi bi-dash" aria-hidden="true" />
                                                    </button>
                                                    <span aria-label={`Cantidad: ${cantidad}`}>{cantidad}</span>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-secondary"
                                                        aria-label={`Agregar una unidad de ${producto.nombre}`}
                                                        aria-describedby={sinMasStock(producto, cantidad) ? `sin-stock-${producto.codigo}` : undefined}
                                                        disabled={sinMasStock(producto, cantidad)}
                                                        onClick={() => addProduct(producto)}
                                                    >
                                                        <i className="bi bi-plus" aria-hidden="true" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger"
                                                        aria-label={`Eliminar ${producto.nombre} del carrito`}
                                                        onClick={() => removeProduct(producto.codigo)}
                                                    >
                                                        <i className="bi bi-trash3" aria-hidden="true" />
                                                    </button>
                                                </div>
                                                {sinMasStock(producto, cantidad) && (
                                                    <small id={`sin-stock-${producto.codigo}`} className="text-danger d-block mt-1">
                                                        {MENSAJE_SIN_MAS_STOCK}
                                                    </small>
                                                )}
                                            </div>
                                        </div>
                                        <h6 className="fw-bold mb-0 text-danger">${(producto.precio * cantidad).toLocaleString('es-CL')}</h6>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
                
                {/* Columna Derecha: Resumen de Compra */}
                <div className="col-lg-4">
                    <div className="card border-0 shadow-sm sticky-top" style={{ top: '20px' }}>
                        <div className="card-body p-4">
                            <h5 className="fw-bold border-bottom pb-3 mb-3">Resumen de la orden</h5>
                            
                            {conDescuento && (
                                <>
                                    <div className="d-flex justify-content-between mb-2">
                                        <span>Subtotal:</span>
                                        <span>${subtotal.toLocaleString('es-CL')}</span>
                                    </div>
                                    <div className="d-flex justify-content-between mb-3 text-success">
                                        <span>Descuento de bienvenida (10 %):</span>
                                        <span>-${descuento.toLocaleString('es-CL')}</span>
                                    </div>
                                </>
                            )}
                            <div className="d-flex justify-content-between mb-4">
                                <span className="fs-5">{conDescuento ? 'Total estimado:' : 'Total del pedido:'}</span>
                                <h4 className="text-danger fw-bold mb-0">${total.toLocaleString('es-CL')}</h4>
                            </div>
                            
                            {!usuario && items.length > 0 && (
                                <p className="small text-muted">Inicia sesión para confirmar tu pedido. Tu primer pedido tiene 10 % de descuento.</p>
                            )}
                            {error && (
                                <div className="alert alert-danger py-2" role="alert">{error}</div>
                            )}
                            <button
                                type="button"
                                className="btn btn-danger w-100 fw-bold py-3 fs-5 shadow-sm"
                                disabled={items.length === 0 || procesando}
                                onClick={completeOrder}
                            >
                                {procesando ? 'Procesando...' : 'Confirmar pedido'}
                            </button>
                            <Link to="/catalogo" className="btn btn-outline-secondary w-100 mt-3 fw-bold">
                                Seguir comprando
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
            {pedido && (
                <div
                    className="checkoutConfirmation__backdrop"
                    role="presentation"
                    onClick={() => setPedido(null)}
                >
                    <section
                        className="checkoutConfirmation"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="checkoutConfirmation-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <i className="bi bi-check-circle-fill" aria-hidden="true" />
                        <h2 id="checkoutConfirmation-title">¡Pedido confirmado!</h2>
                        <p>Tu pedido N° {pedido.id} quedó registrado y está pendiente de pago y confirmación de la tienda.</p>
                        {pedido.descuento > 0 && (
                            <p className="mb-1">Descuento de bienvenida: -${pedido.descuento.toLocaleString('es-CL')}</p>
                        )}
                        <p className="fw-bold">Total del pedido: ${pedido.total.toLocaleString('es-CL')}</p>
                        <div className="d-flex gap-2 justify-content-center">
                            <button
                                type="button"
                                className="btn btn-danger rounded-pill px-4 fw-bold"
                                onClick={() => setPedido(null)}
                                autoFocus
                            >
                                Aceptar
                            </button>
                            <Link to="/mis-pedidos" className="btn btn-outline-danger rounded-pill px-4 fw-bold">
                                Ver mis pedidos
                            </Link>
                        </div>
                    </section>
                </div>
            )}
        </section>
    );
};

export default CartPage;