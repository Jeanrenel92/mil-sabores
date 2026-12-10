import { useEffect, useState } from 'react'
import { images } from '../../assets/image'
import Button from '../../components/atoms/Button'
import type { SelectOption } from '../../components/atoms/Select'
import SectionHeader from '../../components/molecules/SectionHeader'
import CategoryManager from '../../components/organisms/CategoryManager'
import ProductFilters from '../../components/organisms/ProductFilters'
import ProductForm, { type ProductFormErrors } from '../../components/organisms/ProductForm'
import ProductTable from '../../components/organisms/ProductTable'
import { ApiError } from '../../services/api'
import { createCategory, deleteCategory, getCategories, updateCategory } from '../../services/categoryService'
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from '../../services/productService'
import type { Category, Product, ProductInput } from '../../types/product'
import '../../styles/admin/catalogAdminPage.css'

const nonProductImages = ['portal_blog', 'historia1', 'historia_blog', 'equipo']

const imageOptions: SelectOption[] = Object.entries(images.productos)
  .filter(([key]) => !nonProductImages.includes(key))
  .map(([key, url]) => ({ value: url, label: key.replace(/_/g, ' ') }))

const PAGE_SIZE = 10

function CatalogAdminPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [serverErrors, setServerErrors] = useState<ProductFormErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    // El admin ve también los productos desactivados.
    Promise.all([getProducts({ incluirInactivos: true }), getCategories()])
      .then(([productList, categoryList]) => {
        if (!active) return
        setProducts(productList)
        setCategories(categoryList)
      })
      .catch((error: unknown) => {
        if (active) {
          setNotice(error instanceof ApiError ? error.message : 'No se pudo cargar el catálogo.')
        }
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  // El filtro trabaja con el nombre de la categoría; el formulario, con su id.
  const filterOptions: SelectOption[] = categories.map((c) => ({ value: c.nombre, label: c.nombre }))
  const formOptions: SelectOption[] = categories.map((c) => ({ value: String(c.id), label: c.nombre }))

  const text = search.trim().toLowerCase()
  const filteredProducts = products.filter((product) => {
    const matchesText =
      text === '' ||
      product.nombre.toLowerCase().includes(text) ||
      product.codigo.toLowerCase().includes(text) ||
      product.categoria.toLowerCase().includes(text)
    const matchesCategory = category === '' || product.categoria === category

    return matchesText && matchesCategory
  })
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )
  const firstProduct = filteredProducts.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0
  const lastProduct = Math.min(currentPage * PAGE_SIZE, filteredProducts.length)

  const openNewForm = () => {
    setEditing(null)
    setServerErrors({})
    setFormOpen(true)
  }

  const closeForm = () => {
    setEditing(null)
    setServerErrors({})
    setFormOpen(false)
  }

  const handleEdit = (code: string) => {
    const product = products.find((item) => item.codigo === code) ?? null
    setEditing(product)
    setServerErrors({})
    setFormOpen(product !== null)
  }

  const handleDelete = async (code: string) => {
    if (!window.confirm(`¿Eliminar el producto ${code}?`)) return
    setNotice('')
    try {
      const deactivated = await deleteProduct(code)
      if (deactivated) {
        // Tenía pedidos: el backend lo desactivó para no perder el historial.
        setProducts((current) => current.map((p) => (p.codigo === code ? deactivated : p)))
        setNotice(`El producto ${code} tiene pedidos, así que se desactivó en lugar de eliminarse.`)
      } else {
        setProducts((current) => current.filter((p) => p.codigo !== code))
      }
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : 'No se pudo eliminar el producto.')
    }
  }

  const handleCreateCategory = async (nombre: string) => {
    const created = await createCategory(nombre)
    setCategories((current) => [...current, created])
  }

  const handleRenameCategory = async (id: number, nombre: string) => {
    const updated = await updateCategory(id, nombre)
    const previous = categories.find((c) => c.id === id)
    setCategories((current) => current.map((c) => (c.id === id ? updated : c)))
    // Los productos guardan el nombre de su categoría: se actualiza para que tabla y filtro coincidan.
    setProducts((current) =>
      current.map((p) => (p.categoriaId === id ? { ...p, categoria: updated.nombre } : p)),
    )
    if (previous && category === previous.nombre) setCategory(updated.nombre)
  }

  const handleDeleteCategory = async (id: number) => {
    await deleteCategory(id)
    const removed = categories.find((c) => c.id === id)
    setCategories((current) => current.filter((c) => c.id !== id))
    if (removed && category === removed.nombre) setCategory('')
  }

  const productCounts: Record<number, number> = {}
  for (const product of products) {
    productCounts[product.categoriaId] = (productCounts[product.categoriaId] ?? 0) + 1
  }

  const handleSubmit = async (input: ProductInput) => {
    setServerErrors({})
    setSaving(true)
    try {
      if (editing) {
        const updated = await updateProduct(editing.codigo, input)
        setProducts((current) => current.map((p) => (p.codigo === editing.codigo ? updated : p)))
      } else {
        const created = await createProduct(input)
        const updatedProducts = [...products, created]
        setProducts(updatedProducts)
        // Quitar los filtros para que el producto nuevo quede visible en la última página.
        setSearch('')
        setCategory('')
        setPage(Math.ceil(updatedProducts.length / PAGE_SIZE))
      }
      closeForm()
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors: Record<string, string> = { ...error.errores }
        // Dos campos se llaman distinto en la API y en el formulario.
        if (fieldErrors.categoriaId) fieldErrors.categoria = fieldErrors.categoriaId
        if (fieldErrors.imagenUrl) fieldErrors.imagen = fieldErrors.imagenUrl
        setServerErrors(
          Object.keys(fieldErrors).length > 0
            ? (fieldErrors as ProductFormErrors)
            : { codigo: error.message },
        )
      } else {
        setServerErrors({ codigo: 'No se pudo guardar el producto.' })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="catalogAdminPage">
      <div className="contenedor">
        <SectionHeader
          tag="INVENTARIO"
          title="Catálogo de productos"
          description="Administra los productos que forman parte de tu tienda."
          className="catalogAdminPage__header"
        />

        {notice && (
          <div className="alert alert-warning" role="status">{notice}</div>
        )}

        {formOpen && (
          <ProductForm
            key={editing?.codigo ?? 'nuevo'}
            product={editing}
            categories={formOptions}
            imageOptions={imageOptions}
            existingCodes={products.map((product) => product.codigo)}
            onSubmit={handleSubmit}
            onCancel={closeForm}
            serverErrors={serverErrors}
            submitting={saving}
          />
        )}

        <div className="catalogAdminPage__summary">
          <article className="catalogAdminPage__summaryCard">
            <span className="catalogAdminPage__summaryLabel">Productos en catálogo</span>
            <strong className="catalogAdminPage__summaryValue">{products.length}</strong>
            <span className="catalogAdminPage__summaryDetail">
              Productos registrados
            </span>
          </article>
          <article className="catalogAdminPage__summaryCard">
            <span className="catalogAdminPage__summaryLabel">Categorías</span>
            <strong className="catalogAdminPage__summaryValue">
              {categories.length}
            </strong>
            <span className="catalogAdminPage__summaryDetail">
              Tipos de productos
            </span>
          </article>
        </div>

        <CategoryManager
          categories={categories}
          productCounts={productCounts}
          onCreate={handleCreateCategory}
          onRename={handleRenameCategory}
          onDelete={handleDeleteCategory}
        />

        <section
          className="catalogAdminPage__productPanel"
          aria-label="Productos del catálogo"
        >
          <div className="catalogAdminPage__panelHeading">
            <div>
              <h2 className="catalogAdminPage__panelTitle">Todos los productos</h2>
              <p className="catalogAdminPage__panelDescription">
                Busca, filtra y administra los productos de tu tienda.
              </p>
            </div>
            <span className="catalogAdminPage__resultCount">
              {filteredProducts.length} resultados
            </span>
          </div>

          <div className="catalogAdminPage__toolbar row g-3 align-items-end">
            <div className="col-12 col-lg">
              <ProductFilters
                search={search}
                onSearchChange={(value) => {
                  setSearch(value)
                  setPage(1)
                }}
                category={category}
                onCategoryChange={(value) => {
                  setCategory(value)
                  setPage(1)
                }}
                categories={filterOptions}
              />
            </div>
            <div className="col-12 col-lg-auto">
              <Button onClick={openNewForm}>Agregar producto</Button>
            </div>
          </div>

          <ProductTable
            products={visibleProducts}
            emptyMessage={loading ? 'Cargando productos...' : undefined}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />

          <nav
            className="catalogAdminPage__pagination"
            aria-label="Páginas del catálogo"
          >
            <p className="catalogAdminPage__paginationInfo" aria-live="polite">
              Mostrando {firstProduct}-{lastProduct} de {filteredProducts.length}{' '}
              productos
            </p>
            <div className="catalogAdminPage__paginationActions">
              <Button
                variant="cancel"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Página anterior"
              >
                Anterior
              </Button>
              <span className="catalogAdminPage__pageNumber" aria-current="page">
                Página {currentPage} de {pageCount}
              </span>
              <Button
                variant="pink"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === pageCount}
                aria-label="Página siguiente"
              >
                Siguiente
              </Button>
            </div>
          </nav>
        </section>
      </div>
    </div>
  )
}

export default CatalogAdminPage
