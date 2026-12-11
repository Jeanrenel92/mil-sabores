import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SectionHeader from '../../components/molecules/SectionHeader'
import { ADMIN_BASE_PATH } from '../../data/adminConfig'
import { getCategories } from '../../services/categoryService'
import { getProducts } from '../../services/productService'
import type { Category, Product } from '../../types/product'
import { esAgotado, necesitaReposicion } from '../../utils/stock'
import '../../styles/admin/adminDashboardPage.css'

const currencyFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    // El panel es de administradores: se cuentan también los productos no visibles.
    Promise.all([getProducts({ incluirInactivos: true }), getCategories()])
      .then(([productList, categoryList]) => {
        if (!active) return
        setProducts(productList)
        setCategories(categoryList)
      })
      .catch(() => active && setError('No se pudieron cargar los indicadores.'))
    return () => {
      active = false
    }
  }, [])

  const productCategories = categories.map((category) => category.nombre)
  const categoryCounts = productCategories.map((category) => ({
    name: category,
    count: products.filter((product) => product.categoria === category).length,
  }))
  const averagePrice = products.length
    ? Math.round(
        products.reduce((total, product) => total + product.precio, 0) /
          products.length,
      )
    : 0
  const visibleCount = products.filter((product) => product.activo).length
  const lowStockProducts = products.filter(necesitaReposicion)
  const maxCategoryCount = Math.max(1, products.length)

  return (
    <div className="adminOverview">
      <SectionHeader
        tag="PANEL DE CONTROL"
        title="Resumen"
        description="Una vista general del catálogo y accesos rápidos para administrar tu tienda."
        className="adminOverview__header"
      />

      {error && (
        <div className="alert alert-danger" role="alert">{error}</div>
      )}

      <section className="adminOverview__metrics" aria-label="Indicadores del catálogo">
        <article className="adminOverview__metric">
          <span className="adminOverview__metricLabel">Productos en catálogo</span>
          <strong className="adminOverview__metricValue">{products.length}</strong>
          <span className="adminOverview__metricNote">
            {visibleCount} visibles en la tienda
          </span>
        </article>
        <article className="adminOverview__metric">
          <span className="adminOverview__metricLabel">Categorías activas</span>
          <strong className="adminOverview__metricValue">
            {categoryCounts.filter((category) => category.count > 0).length}
          </strong>
          <span className="adminOverview__metricNote">
            De {productCategories.length} categorías disponibles
          </span>
        </article>
        <article className="adminOverview__metric">
          <span className="adminOverview__metricLabel">Precio promedio</span>
          <strong className="adminOverview__metricValue adminOverview__metricValue--price">
            {currencyFormatter.format(averagePrice)}
          </strong>
          <span className="adminOverview__metricNote">
            Por producto, sobre el total del catálogo
          </span>
        </article>
        <article className="adminOverview__metric">
          <span className="adminOverview__metricLabel">Productos con stock bajo</span>
          <strong className="adminOverview__metricValue">{lowStockProducts.length}</strong>
          <span className="adminOverview__metricNote">
            Incluye los agotados
          </span>
        </article>
      </section>

      {lowStockProducts.length > 0 && (
        <section className="adminOverview__card adminOverview__lowStock" aria-label="Productos con stock bajo">
          <div className="adminOverview__cardHeading">
            <div>
              <h2>Stock bajo</h2>
              <p>Productos que conviene reponer pronto.</p>
            </div>
            <Link className="adminOverview__cardBadge" to={`${ADMIN_BASE_PATH}/catalogo`}>
              Ver en el catálogo
            </Link>
          </div>
          <ul className="adminOverview__lowStockList">
            {lowStockProducts.map((product) => (
              <li className="adminOverview__lowStockItem" key={product.codigo}>
                <span>{product.nombre}</span>
                <span className="adminOverview__lowStockLevel">
                  {esAgotado(product) ? 'Agotado · ' : ''}
                  Stock {product.stock}
                  {product.stockCritico !== null && ` / crítico ${product.stockCritico}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="adminOverview__content">
        <section className="adminOverview__card adminOverview__categories">
          <div className="adminOverview__cardHeading">
            <div>
              <h2>Productos por categoría</h2>
              <p>Distribución del total de productos, visibles o no en la tienda.</p>
            </div>
            <span className="adminOverview__cardBadge">
              {products.length} productos
            </span>
          </div>

          <ul className="adminOverview__categoryList">
            {categoryCounts.map(({ name, count }) => (
              <li className="adminOverview__category" key={name}>
                <div className="adminOverview__categoryHeading">
                  <span>{name}</span>
                  <strong>{count}</strong>
                </div>
                <progress
                  className="adminOverview__progress"
                  value={count}
                  max={maxCategoryCount}
                  aria-label={`${name}: ${count} productos`}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="adminOverview__card adminOverview__shortcuts">
          <div className="adminOverview__cardHeading">
            <div>
              <h2>Accesos rápidos</h2>
              <p>Continúa con una tarea.</p>
            </div>
          </div>
          <Link
            className="adminOverview__shortcut"
            to={`${ADMIN_BASE_PATH}/catalogo`}
          >
            <span className="adminOverview__shortcutIcon" aria-hidden="true">
              +
            </span>
            <span>
              <strong>Administrar catálogo</strong>
              <small>Agrega y edita productos y categorías</small>
            </span>
            <span className="adminOverview__shortcutArrow" aria-hidden="true">
              →
            </span>
          </Link>
          <Link className="adminOverview__shortcut" to="/">
            <span className="adminOverview__shortcutIcon" aria-hidden="true">
              ↗
            </span>
            <span>
              <strong>Ver tienda</strong>
              <small>Abre la experiencia pública</small>
            </span>
            <span className="adminOverview__shortcutArrow" aria-hidden="true">
              →
            </span>
          </Link>
          <div className="adminOverview__note">
            <strong>Consejo</strong>
            <p>
              Revisa las imágenes y descripciones para mantener el catálogo
              claro y actualizado para tus clientes.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

export default AdminDashboardPage
