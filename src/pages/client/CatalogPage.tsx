import { useEffect, useState } from 'react';
import { ProductCard } from '../../components/molecules/ProductCard';
import { useCart } from '../../context/useCart';
import { ApiError } from '../../services/api';
import { getProducts } from '../../services/productService';
import type { Product } from '../../types/product';

const CatalogPage = () => {
    const { addProduct } = useCart();
    const [productos, setProductos] = useState<Product[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    // Estado para controlar qué producto se muestra en el modal
    const [productoSeleccionado, setProductoSeleccionado] = useState<Product | null>(null);

    useEffect(() => {
        let activo = true;
        getProducts()
            .then((lista) => activo && setProductos(lista))
            .catch((e: unknown) => {
                if (activo) {
                    setError(e instanceof ApiError ? e.message : 'No se pudo cargar el catálogo.');
                }
            })
            .finally(() => activo && setCargando(false));
        return () => {
            activo = false;
        };
    }, []);

    const manejarAgregarCarrito = (codigo: string) => {
        const producto = productos.find((item) => item.codigo === codigo);
        if (producto) addProduct(producto);
    };

    return (
        <section className="container my-5">
            <h2 className="text-center mb-4">Nuestro Catálogo</h2>

            {cargando && (
                <p className="text-center text-muted" role="status">Cargando productos...</p>
            )}
            {error && (
                <div className="alert alert-danger text-center" role="alert">{error}</div>
            )}

            {/* Contenedor de la grilla de productos */}
            <div className="row row-cols-1 row-cols-md-3 g-4 pb-5">
                {productos.map((producto) => (
                    <div className="col" key={producto.codigo}>
                        <ProductCard
                            producto={producto}
                            mostrarBotones={true}
                            onAgregar={manejarAgregarCarrito}
                            onDetalle={setProductoSeleccionado}
                        />
                    </div>
                ))}
            </div>

            {/* Modal de React (Se renderiza solo si hay un producto seleccionado) */}
            {productoSeleccionado && (
                <div
                    className="modal fade show d-block"
                    tabIndex={-1}
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} // Fondo oscuro transparente
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header border-bottom-0">
                                <h5 className="modal-title fw-bold">{productoSeleccionado.nombre}</h5>
                                <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => setProductoSeleccionado(null)}></button>
                            </div>
                            <div className="modal-body text-center pt-0">
                                <img
                                    src={productoSeleccionado.imagen}
                                    className="img-fluid rounded mb-3 shadow-sm w-100 img-modal"
                                    alt={productoSeleccionado.nombre}
                                    style={{ maxHeight: '300px', objectFit: 'contain' }}
                                />
                                <h4 className="text-danger fw-bold mb-3">
                                    ${productoSeleccionado.precio.toLocaleString('es-CL')}
                                </h4>
                                <p className="text-muted text-start">{productoSeleccionado.descripcion}</p>
                            </div>
                            <div className="modal-footer border-top-0">
                                <button type="button" className="btn btn-outline-secondary w-100" onClick={() => setProductoSeleccionado(null)}>
                                    Seguir comprando
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default CatalogPage;
