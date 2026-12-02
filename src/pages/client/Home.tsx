import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroHome } from '../../components/organisms/HeroHome';
import { PromoVideo } from '../../components/organisms/PromoVideo';
import { Benefits } from '../../components/organisms/Benefits';
import { CallToAction } from '../../components/organisms/CallToAction';
import { ProductCard } from '../../components/molecules/ProductCard';
import { getProducts } from '../../services/productService';
import type { Product } from '../../types/product';

const Home = () => {
    const [productosDestacados, setProductosDestacados] = useState<Product[]>([]);

    useEffect(() => {
        let activo = true;
        getProducts()
            .then((lista) => activo && setProductosDestacados(lista.slice(0, 3)))
            .catch(() => {
                // Si la API no responde, la portada se muestra sin destacados.
            });
        return () => {
            activo = false;
        };
    }, []);

    return (
        <div className="home-page">
            <HeroHome />
            <PromoVideo />
            <Benefits />
            
            <section id="productos-destacados" className="container my-5 pt-4">
                <div className="text-center mb-5">
                    <h2 className="fw-bold">Nuestros Productos Destacados</h2>
                    <p className="text-muted">Las tortas favoritas de nuestros clientes, listas para llevar.</p>
                </div>
                
                <div className="row row-cols-1 row-cols-md-3 g-4 pb-5">
                    {productosDestacados.map((producto) => (
                        <div className="col" key={producto.codigo}>
                            <ProductCard 
                                producto={producto} 
                                mostrarBotones={false}
                                onAgregar={() => {}}
                            />
                        </div>
                    ))}
                </div>
                
                <div className="text-center mt-5">
                    <Link to="/catalogo" className="btn btn-outline-danger btn-lg rounded-pill px-4 fw-bold">
                        Ver Catálogo Completo
                    </Link>
                </div>
            </section>

            <CallToAction />
        </div>
    );
};

export default Home;