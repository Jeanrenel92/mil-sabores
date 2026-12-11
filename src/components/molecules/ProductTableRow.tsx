import Button from '../atoms/Button'
import Image from '../atoms/Image'
import type { Product } from '../../types/product'
import '../../styles/molecules/productTableRow.css'

interface ProductTableRowProps {
  product: Product
  /** Sin onEdit/onDelete la fila es de solo lectura y ofrece "Ver detalle" (onView). */
  onEdit?: (codigo: string) => void
  onDelete?: (codigo: string) => void
  onView?: (codigo: string) => void
  /** 'editing': el producto está abierto en el formulario; 'saved': se acaba de guardar. */
  highlight?: 'editing' | 'saved'
}

const priceFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

function ProductTableRow({
  product,
  onEdit,
  onDelete,
  onView,
  highlight,
}: ProductTableRowProps) {
  const classes = [
    'productTableRow',
    highlight ? `productTableRow--${highlight}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <tr
      className={classes}
      data-codigo={product.codigo}
      aria-current={highlight === 'editing' ? 'true' : undefined}
    >
      <td className="productTableRow__cell">
        <div className="productTableRow__image">
          <Image
            src={product.imagen}
            alt={product.nombre}
            fit="cover"
          />
        </div>
      </td>
      <td className="productTableRow__cell">
        <span className="productTableRow__code">{product.codigo}</span>
      </td>
      <td className="productTableRow__cell">{product.categoria}</td>
      <td className="productTableRow__cell">
        {product.nombre}
        {!product.activo && (
          <span className="badge bg-secondary ms-2" title="No se muestra en la tienda">
            Inactivo
          </span>
        )}
      </td>
      <td className="productTableRow__cell">
        <span className="productTableRow__price">
          {priceFormatter.format(product.precio)}
        </span>
      </td>
      <td className="productTableRow__cell">
        <span className="productTableRow__stock">{product.stock}</span>
        {product.stock === 0 ? (
          <span className="badge bg-danger ms-2">Agotado</span>
        ) : (
          product.stockBajo && <span className="badge bg-warning text-dark ms-2">Stock bajo</span>
        )}
      </td>
      <td className="productTableRow__cell">
        <div className="productTableRow__actions">
          {onView && (
            <Button
              variant="pink"
              className="productTableRow__button"
              data-accion="detalle"
              aria-label={`Ver detalle de ${product.nombre}`}
              onClick={() => onView(product.codigo)}
            >
              Ver detalle
            </Button>
          )}
          {onEdit && (
            <Button
              variant="pink"
              className="productTableRow__button"
              data-accion="editar"
              onClick={() => onEdit(product.codigo)}
            >
              Editar
            </Button>
          )}
          {onDelete && (
            <Button
              variant="danger"
              className="productTableRow__button"
              onClick={() => onDelete(product.codigo)}
            >
              <i className="bi bi-trash" aria-hidden="true" />
              Eliminar
            </Button>
          )}
        </div>
      </td>
    </tr>
  )
}

export default ProductTableRow
