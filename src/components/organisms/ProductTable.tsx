import ProductTableRow from '../molecules/ProductTableRow'
import type { Product } from '../../types/product'
import '../../styles/organisms/productTable.css'

const columns = [
  'Imagen',
  'Código',
  'Categoría',
  'Producto',
  'Precio',
  'Stock',
  'Acciones',
]

interface ProductTableProps {
  products: Product[]
  onEdit?: (codigo: string) => void
  onDelete?: (codigo: string) => void
  /** Abre el detalle en solo lectura (vendedor). */
  onView?: (codigo: string) => void
  emptyMessage?: string
  /** Código del producto abierto en el formulario. */
  editingCode?: string | null
  /** Código del producto recién guardado. */
  savedCode?: string | null
}

function ProductTable({
  products,
  onEdit,
  onDelete,
  onView,
  emptyMessage = 'No se encontraron productos.',
  editingCode = null,
  savedCode = null,
}: ProductTableProps) {
  return (
    <div className="productTable">
      <table className="productTable__table">
        <thead className="productTable__head">
          <tr>
            {columns.map((column) => (
              <th key={column} className="productTable__heading">
                {column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {products.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="productTable__empty">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            products.map((product) => (
              <ProductTableRow
                key={product.codigo}
                product={product}
                onEdit={onEdit}
                onDelete={onDelete}
                onView={onView}
                highlight={
                  product.codigo === editingCode
                    ? 'editing'
                    : product.codigo === savedCode
                      ? 'saved'
                      : undefined
                }
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export default ProductTable
