import { useEffect, useRef, useState } from 'react'
import { images } from '../../assets/image'
import Button from '../../components/atoms/Button'
import type { SelectOption } from '../../components/atoms/Select'
import SectionHeader from '../../components/molecules/SectionHeader'
import CategoryManager from '../../components/organisms/CategoryManager'
import Modal from '../../components/organisms/Modal'
import ProductFilters from '../../components/organisms/ProductFilters'
import ProductForm, { type ProductFormErrors } from '../../components/organisms/ProductForm'
import ProductTable from '../../components/organisms/ProductTable'
import { useAuth } from '../../context/useAuth'
import { ApiError } from '../../services/api'
import { createCategory, deleteCategory, getCategories, updateCategory } from '../../services/categoryService'
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from '../../services/productService'
import type { Category, Product, ProductInput } from '../../types/product'
import { necesitaReposicion } from '../../utils/stock'
import '../../styles/admin/catalogAdminPage.css'

const nonProductImages = ['portal_blog', 'historia1', 'historia_blog', 'equipo']

const imageOptions: SelectOption[] = Object.entries(images.productos)
  .filter(([key]) => !nonProductImages.includes(key))
  .map(([key, url]) => ({ value: url, label: key.replace(/_/g, ' ') }))

const PAGE_SIZE = 10
const SAVED_HIGHLIGHT_MS = 2000

const PRODUCT_FIELDS = ['codigo', 'categoria', 'nombre', 'precio', 'stock', 'stockCritico', 'descripcion', 'imagen'] as const satisfies readonly (keyof ProductFormErrors)[]

function isProductField(field: string): field is (typeof PRODUCT_FIELDS)[number] {
  return (PRODUCT_FIELDS as readonly string[]).includes(field)
}

/**
 * Pasa los errores de la API al formulario. Dos campos se llaman distinto allá
 * (categoriaId, imagenUrl); lo que no corresponde a ningún campo queda como aviso general.
 */
function mapProductErrors(error: ApiError): { errors: ProductFormErrors; general: string } {
  const renamed: Record<string, string> = {}
  for (const [field, message] of Object.entries(error.errores)) {
    const name = field === 'categoriaId' ? 'categoria' : field === 'imagenUrl' ? 'imagen' : field
    renamed[name] = message
  }
  const errors: ProductFormErrors = {}
  const general: string[] = []
  for (const [field, message] of Object.entries(renamed)) {
    if (isProductField(field)) errors[field] = message
    else general.push(message)
  }
  if (Object.keys(renamed).length === 0) general.push(error.message)
  return { errors, general: general.join(' ') }
}

function CatalogAdminPage() {
  // El vendedor consulta el catálogo en solo lectura; el backend también rechaza sus escrituras.
  const { isAdmin } = useAuth()
  const readOnly = !isAdmin
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [serverErrors, setServerErrors] = useState<ProductFormErrors>({})
  const [savedCode, setSavedCode] = useState<string | null>(null)
  const addButtonRef = useRef<HTMLDivElement>(null)
  // A qué elemento devolver el foco al cerrar el modal: 'nuevo' o el código del producto.
  const returnFocusTo = useRef<string>('nuevo')

  const [serverMessage, setServerMessage] = useState('')
  const [saving, setSaving] = useState(false)

  // El resaltado de "recién guardado" dura un par de segundos.
  useEffect(() => {
    if (!savedCode) return
    const timer = window.setTimeout(() => setSavedCode(null), SAVED_HIGHLIGHT_MS)
    return () => window.clearTimeout(timer)
  }, [savedCode])

  // Al cerrar el modal el foco vuelve al botón que lo abrió.
  const wasOpen = useRef(false)
  useEffect(() => {
    const justClosed = wasOpen.current && !formOpen
    wasOpen.current = formOpen
    if (!justClosed) return
    const target = returnFocusTo.current
    const element =
      target === 'nuevo'
        ? addButtonRef.current?.querySelector<HTMLElement>('button')
        : Array.from(document.querySelectorAll<HTMLElement>('tr[data-codigo]'))
            .find((row) => row.dataset.codigo === target)
            ?.querySelector<HTMLElement>('[data-accion="editar"], [data-accion="detalle"]')
    element?.focus()
  }, [formOpen])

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

  // Tanto el filtro como el formulario trabajan con el id de la categoría.
  const categoryOptions: SelectOption[] = categories.map((c) => ({ value: String(c.id), label: c.nombre }))

  const text = search.trim().toLowerCase()
  const filteredProducts = products.filter((product) => {
    const matchesText =
      text === '' ||
      product.nombre.toLowerCase().includes(text) ||
      product.codigo.toLowerCase().includes(text) ||
      product.categoria.toLowerCase().includes(text)
    const matchesCategory = category === '' || String(product.categoriaId) === category

    const matchesStock = !lowStockOnly || necesitaReposicion(product)

    return matchesText && matchesCategory && matchesStock
  })
  const lowStockCount = products.filter(necesitaReposicion).length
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
    returnFocusTo.current = 'nuevo'
    setEditing(null)
    setServerErrors({})
    setServerMessage('')
    setFormOpen(true)
  }

  const closeForm = () => {
    setEditing(null)
    setServerErrors({})
    setServerMessage('')
    setFormOpen(false)
  }

  const handleView = (code: string) => {
    const product = products.find((item) => item.codigo === code) ?? null
    returnFocusTo.current = code
    setEditing(product)
    setFormOpen(product !== null)
  }

  const handleEdit = (code: string) => {
    const product = products.find((item) => item.codigo === code) ?? null
    returnFocusTo.current = code
    setEditing(product)
    setServerErrors({})
    setServerMessage('')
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
    setCategories((current) => current.map((c) => (c.id === id ? updated : c)))
    // Los productos guardan el nombre de su categoría: se actualiza para que tabla y filtro coincidan.
    setProducts((current) =>
      current.map((p) => (p.categoriaId === id ? { ...p, categoria: updated.nombre } : p)),
    )
  }

  const handleDeleteCategory = async (id: number) => {
    await deleteCategory(id)
    setCategories((current) => current.filter((c) => c.id !== id))
    if (category === String(id)) setCategory('')
  }

  const productCounts: Record<number, number> = {}
  for (const product of products) {
    productCounts[product.categoriaId] = (productCounts[product.categoriaId] ?? 0) + 1
  }

  const handleSubmit = async (input: ProductInput) => {
    setServerErrors({})
    setServerMessage('')
    setSaving(true)
    try {
      if (editing) {
        const updated = await updateProduct(editing.codigo, input)
        setProducts((current) => current.map((p) => (p.codigo === editing.codigo ? updated : p)))
        setSavedCode(updated.codigo)
      } else {
        const created = await createProduct(input)
        const updatedProducts = [...products, created]
        setProducts(updatedProducts)
        // Quitar los filtros para que el producto nuevo quede visible en la última página.
        setSearch('')
        setCategory('')
        setLowStockOnly(false)
        setPage(Math.ceil(updatedProducts.length / PAGE_SIZE))
        setSavedCode(created.codigo)
        // Tras crear, el foco vuelve a "Agregar producto".
        returnFocusTo.current = 'nuevo'
      }
      closeForm()
    } catch (error) {
      if (error instanceof ApiError) {
        const { errors, general } = mapProductErrors(error)
        setServerErrors(errors)
        setServerMessage(general)
      } else {
        setServerMessage('No se pudo guardar el producto.')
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
          title={readOnly ? 'Productos' : 'Catálogo de productos'}
          description={
            readOnly
              ? 'Consulta los productos de la tienda y su información.'
              : 'Administra los productos que forman parte de tu tienda.'
          }
          className="catalogAdminPage__header"
        />

        {notice && (
          <div className="alert alert-warning" role="status">{notice}</div>
        )}

        <div className="catalogAdminPage__summary">
          <article className="catalogAdminPage__summaryCard">
            <span className="catalogAdminPage__summaryLabel">Productos en catálogo</span>
            <strong className="catalogAdminPage__summaryValue">{products.length}</strong>
            <span className="catalogAdminPage__summaryDetail">
              {products.filter((product) => product.activo).length} visibles en la tienda
            </span>
          </article>
          <article className="catalogAdminPage__summaryCard">
            <span className="catalogAdminPage__summaryLabel">Productos con stock bajo</span>
            <strong className="catalogAdminPage__summaryValue">{lowStockCount}</strong>
            <span className="catalogAdminPage__summaryDetail">
              Incluye los agotados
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

        {formOpen && (
          <Modal
            labelledBy="product-form-title"
            onClose={closeForm}
            initialFocusSelector={
              readOnly ? undefined : 'input:not([readonly]), select, textarea'
            }
          >
            <ProductForm
              key={editing?.codigo ?? 'nuevo'}
              product={editing}
              categories={categoryOptions}
              imageOptions={imageOptions}
              existingCodes={products.map((product) => product.codigo)}
              onSubmit={handleSubmit}
              onCancel={closeForm}
              serverErrors={serverErrors}
              serverMessage={serverMessage}
              submitting={saving}
              readOnly={readOnly}
            />
          </Modal>
        )}

        <section
          className="catalogAdminPage__productPanel"
          aria-label="Productos del catálogo"
        >
          <div className="catalogAdminPage__panelHeading">
            <div>
              <h2 className="catalogAdminPage__panelTitle">Todos los productos</h2>
              <p className="catalogAdminPage__panelDescription">
                {readOnly
                  ? 'Busca y filtra los productos de la tienda.'
                  : 'Busca, filtra y administra los productos de tu tienda.'}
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
                categories={categoryOptions}
              />
              <div className="form-check mt-2">
                <input
                  id="low-stock-only"
                  type="checkbox"
                  className="form-check-input"
                  checked={lowStockOnly}
                  onChange={(event) => {
                    setLowStockOnly(event.target.checked)
                    setPage(1)
                  }}
                />
                <label htmlFor="low-stock-only" className="form-check-label">
                  Solo stock bajo
                </label>
              </div>
            </div>
            {!readOnly && (
              <div ref={addButtonRef} className="col-12 col-lg-auto">
                <Button onClick={openNewForm}>Agregar producto</Button>
              </div>
            )}
          </div>

          <ProductTable
            products={visibleProducts}
            emptyMessage={loading ? 'Cargando productos...' : undefined}
            onEdit={readOnly ? undefined : handleEdit}
            onDelete={readOnly ? undefined : handleDelete}
            onView={readOnly ? handleView : undefined}
            editingCode={formOpen ? (editing?.codigo ?? null) : null}
            savedCode={savedCode}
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

        {!readOnly && (
          <CategoryManager
            categories={categories}
            productCounts={productCounts}
            onCreate={handleCreateCategory}
            onRename={handleRenameCategory}
            onDelete={handleDeleteCategory}
          />
        )}
      </div>
    </div>
  )
}

export default CatalogAdminPage
