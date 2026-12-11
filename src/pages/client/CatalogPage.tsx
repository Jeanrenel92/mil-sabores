import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../../components/molecules/ProductCard';
import ProductFilters from '../../components/organisms/ProductFilters';
import { useCart } from '../../context/useCart';
import { ApiError } from '../../services/api';
import { getCategories } from '../../services/categoryService';
import { getProducts } from '../../services/productService';
import type { Category, Product } from '../../types/product';

/** Minúsculas y sin tildes, para que "pasteleria" encuentre "Pastelería". */
function normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

const CatalogPage = () => {
    const { addProduct } = useCart();
    const [productos, setProductos] = useState<Product[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [categorias, setCategorias] = useState<Category[]>([]);
    // La búsqueda y la categoría viven en la URL: atrás/adelante y los enlaces compartidos funcionan.
    const [params, setParams] = useSearchParams();
    const busqueda = params.get('q') ?? '';
    const categoria = params.get('categoria') ?? '';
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

    useEffect(() => {
        let activo = true;
        // Si las categorías no cargan, el catálogo igual se puede buscar por texto.
        getCategories()
            .then((lista) => activo && setCategorias(lista))
            .catch(() => undefined);
        return () => {
            activo = false;
        };
    }, []);

    const cambiarFiltro = (clave: 'q' | 'categoria', valor: string) => {
        const siguiente = new URLSearchParams(params);
        if (valor === '') siguiente.delete(clave);
        else siguiente.set(clave, valor);
        // Escribir no llena el historial; elegir una categoría sí es un paso para volver.
        setParams(siguiente, { replace: clave === 'q' });
    };

    const limpiarFiltros = () => setParams({});

    const texto = normalizar(busqueda);
    const visibles = productos.filter((producto) => {
        const coincideTexto =
            texto === '' ||
            normalizar(producto.nombre).includes(texto) ||
            normalizar(producto.descripcion).includes(texto);
        const coincideCategoria = categoria === '' || String(producto.categoriaId) === categoria;
        return coincideTexto && coincideCategoria;
    });
    const hayFiltros = texto !== '' || categoria !== '';

    const manejarAgregarCarrito = (codigo: string) => {
        const producto = productos.find((item) => item.codigo === codigo);
        if (producto) addProduct(producto);
    };

    return (
        <section className="container my-5">
            <h2 className="text-center mb-4">Productos</h2>

            {cargando && (
                <p className="text-center text-muted" role="status">Cargando productos...</p>
            )}
            {error && (
                <div className="alert alert-danger text-center" role="alert">{error}</div>
            )}

            <div className="mb-3">
                <ProductFilters
                    search={busqueda}
                    onSearchChange={(valor) => cambiarFiltro('q', valor)}
                    category={categoria}
                    onCategoryChange={(valor) => cambiarFiltro('categoria', valor)}
                    categories={categorias.map((c) => ({ value: String(c.id), label: c.nombre }))}
                    searchPlaceholder="Buscar por nombre o descripción"
                />
            </div>

            {!cargando && !error && (
                <p className="text-muted mb-4" role="status">
                    {visibles.length === 1 ? '1 producto' : `${visibles.length} productos`}
                    {hayFiltros ? (visibles.length === 1 ? ' encontrado' : ' encontrados') : ''}
                </p>
            )}

            {!cargando && !error && visibles.length === 0 && (
                <div className="text-center py-5">
                    <p className="mb-3">
                        {hayFiltros
                            ? 'No hay productos que coincidan con tu búsqueda.'
                            : 'Aún no hay productos disponibles.'}
                    </p>
                    {hayFiltros && (
                        <button type="button" className="btn btn-outline-danger rounded-pill fw-bold" onClick={limpiarFiltros}>
                            Limpiar filtros
                        </button>
                    )}
                </div>
            )}

            {/* Contenedor de la grilla de productos */}
            <div className="row row-cols-1 row-cols-md-3 g-4 pb-5">
                {visibles.map((producto) => (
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
                                {productoSeleccionado.stock === 0 && (
                                    <p className="fw-bold text-secondary">
                                        <span className="badge bg-secondary">Agotado</span>
                                    </p>
                                )}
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
