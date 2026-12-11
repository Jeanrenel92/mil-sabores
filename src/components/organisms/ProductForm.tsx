import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Button from '../atoms/Button'
import Input from '../atoms/Input'
import Image from '../atoms/Image'
import Select from '../atoms/Select'
import type { SelectOption } from '../atoms/Select'
import Textarea from '../atoms/Textarea'
import FormField from '../molecules/FormField'
import ModalHeader from '../molecules/ModalHeader'
import type { Product, ProductInput } from '../../types/product'
import {
  PRODUCTO_CODIGO_REGEX,
  PRODUCTO_DESCRIPCION_MAX,
  PRODUCTO_IMAGEN_MAX,
  PRODUCTO_NOMBRE_MAX,
  PRODUCTO_PRECIO_MAX,
  URL_IMAGEN_REGEX,
} from '../../utils/validaciones'
import '../../styles/organisms/productForm.css'

interface ProductFormValues {
  codigo: string
  /** Id de la categoría, como texto para el <select>. */
  categoria: string
  nombre: string
  precio: string
  descripcion: string
  imagen: string
  stock: string
  /** Vacío = sin alerta de stock crítico. */
  stockCritico: string
  activo: boolean
}

export type ProductFormErrors = Partial<Record<Exclude<keyof ProductFormValues, 'activo'>, string>>

const emptyValues: ProductFormValues = {
  codigo: '',
  categoria: '',
  nombre: '',
  precio: '',
  descripcion: '',
  imagen: '',
  stock: '',
  stockCritico: '',
  activo: true,
}

function toValues(product: Product | null | undefined): ProductFormValues {
  if (!product) return emptyValues

  return {
    codigo: product.codigo,
    categoria: String(product.categoriaId),
    nombre: product.nombre,
    precio: String(product.precio),
    descripcion: product.descripcion,
    imagen: product.imagen,
    stock: String(product.stock),
    stockCritico: product.stockCritico === null ? '' : String(product.stockCritico),
    activo: product.activo,
  }
}

interface ProductFormProps {
  categories: SelectOption[]
  /** Imágenes sugeridas; el administrador también puede escribir cualquier URL. */
  imageOptions: SelectOption[]
  existingCodes: string[]
  onSubmit: (product: ProductInput) => void
  onCancel: () => void
  product?: Product | null
  /** Errores devueltos por el backend (por ejemplo, código duplicado). */
  serverErrors?: ProductFormErrors
  /** Error del backend que no corresponde a ningún campo (por ejemplo, producto inexistente). */
  serverMessage?: string
  submitting?: boolean
  /** Solo lectura (vendedor): muestra todos los datos sin poder modificarlos ni guardar. */
  readOnly?: boolean
}

/**
 * Si `product` viene definido el formulario edita, si no, agrega.
 * Para reiniciar los valores al cambiar de producto, usar
 * `key={product?.codigo ?? 'nuevo'}` desde el componente padre.
 */
function ProductForm({
  categories,
  imageOptions,
  existingCodes,
  onSubmit,
  onCancel,
  product = null,
  serverErrors = {},
  serverMessage = '',
  submitting = false,
  readOnly = false,
}: ProductFormProps) {
  const isEditing = product !== null
  const [values, setValues] = useState<ProductFormValues>(() =>
    toValues(product),
  )
  const [errors, setErrors] = useState<ProductFormErrors>({})
  /** URL cuya vista previa no se pudo cargar (para avisar sin bloquear el guardado). */
  const [imagenFallida, setImagenFallida] = useState<string | null>(null)

  const handleChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const field = event.target.name as Exclude<keyof ProductFormValues, 'activo'>
    setValues((previous) => ({ ...previous, [field]: event.target.value }))
  }

  const validate = (cleaned: ProductFormValues): ProductFormErrors => {
    const newErrors: ProductFormErrors = {}
    const code = cleaned.codigo.toUpperCase()

    if (code === '') {
      newErrors.codigo = 'El código es obligatorio.'
    // Solo al crear: al editar el código es de solo lectura y no se puede corregir.
    } else if (!isEditing && !PRODUCTO_CODIGO_REGEX.test(code)) {
      newErrors.codigo = 'El código debe tener de 2 a 20 letras, números o guiones.'
    } else if (code !== product?.codigo && existingCodes.includes(code)) {
      newErrors.codigo = 'Ya existe un producto con ese código.'
    }

    if (cleaned.categoria === '') {
      newErrors.categoria = 'Selecciona una categoría.'
    }

    if (cleaned.nombre === '') {
      newErrors.nombre = 'El nombre es obligatorio.'
    } else if (cleaned.nombre.length > PRODUCTO_NOMBRE_MAX) {
      newErrors.nombre = `El nombre no puede superar los ${PRODUCTO_NOMBRE_MAX} caracteres.`
    }

    if (cleaned.precio === '') {
      newErrors.precio = 'El precio es obligatorio.'
    } else if (!/^\d+$/.test(cleaned.precio)) {
      newErrors.precio = 'El precio debe ser un número entero en pesos, sin decimales.'
    } else if (Number(cleaned.precio) <= 0) {
      newErrors.precio = 'El precio debe ser mayor que 0.'
    } else if (Number(cleaned.precio) > PRODUCTO_PRECIO_MAX) {
      newErrors.precio = 'El precio no puede superar $10.000.000.'
    }

    if (cleaned.stock === '') {
      newErrors.stock = 'El stock es obligatorio.'
    } else if (!/^\d+$/.test(cleaned.stock)) {
      newErrors.stock = 'El stock debe ser un número entero igual o mayor que 0.'
    }

    if (cleaned.stockCritico !== '' && !/^\d+$/.test(cleaned.stockCritico)) {
      newErrors.stockCritico = 'El stock crítico debe ser un número entero igual o mayor que 0.'
    }

    if (cleaned.descripcion === '') {
      newErrors.descripcion = 'La descripción es obligatoria.'
    } else if (cleaned.descripcion.length > PRODUCTO_DESCRIPCION_MAX) {
      newErrors.descripcion = `La descripción no puede superar los ${PRODUCTO_DESCRIPCION_MAX} caracteres.`
    }

    if (cleaned.imagen === '') {
      newErrors.imagen = 'Ingresa la URL de la imagen o elige una sugerida.'
    } else if (!URL_IMAGEN_REGEX.test(cleaned.imagen)) {
      newErrors.imagen = 'La imagen debe ser una URL que empiece con http:// o https://.'
    } else if (cleaned.imagen.length > PRODUCTO_IMAGEN_MAX) {
      newErrors.imagen = `La URL no puede superar los ${PRODUCTO_IMAGEN_MAX} caracteres.`
    }

    return newErrors
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const cleaned: ProductFormValues = {
      codigo: values.codigo.trim(),
      categoria: values.categoria,
      nombre: values.nombre.trim(),
      precio: values.precio.trim(),
      descripcion: values.descripcion.trim(),
      imagen: values.imagen.trim(),
      stock: values.stock.trim(),
      stockCritico: values.stockCritico.trim(),
      activo: values.activo,
    }

    const newErrors = validate(cleaned)
    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) return

    onSubmit({
      codigo: cleaned.codigo.toUpperCase(),
      categoriaId: Number(cleaned.categoria),
      nombre: cleaned.nombre,
      precio: Number(cleaned.precio),
      descripcion: cleaned.descripcion,
      imagen: cleaned.imagen,
      stock: Number(cleaned.stock),
      stockCritico: cleaned.stockCritico === '' ? null : Number(cleaned.stockCritico),
      activo: cleaned.activo,
    })
  }

  // Los errores locales tienen prioridad; los del backend se muestran al responder.
  const visibleErrors: ProductFormErrors = { ...serverErrors, ...errors }

  const urlImagen = values.imagen.trim()
  const mostrarVistaPrevia = URL_IMAGEN_REGEX.test(urlImagen)
  const vistaPreviaFallida = mostrarVistaPrevia && imagenFallida === urlImagen

  const fieldProps = (name: Exclude<keyof ProductFormValues, 'activo'>) => ({
    id: `product-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    hasError: Boolean(visibleErrors[name]),
    'aria-invalid': Boolean(visibleErrors[name]),
    'aria-describedby': visibleErrors[name] ? `product-${name}-error` : undefined,
  })

  const title = readOnly ? 'Detalle del producto' : isEditing ? 'Editar producto' : 'Agregar producto'
  const submitLabel = isEditing ? 'Guardar cambios' : 'Agregar producto'

  return (
    <div className="productForm">
      <ModalHeader
        title={title}
        titleId="product-form-title"
        onClose={onCancel}
        closeLabel="Cerrar formulario"
      />

      <form aria-label={title} noValidate onSubmit={handleSubmit}>
        {serverMessage && (
          <div className="alert alert-danger" role="alert">{serverMessage}</div>
        )}
        <fieldset disabled={readOnly} className="productForm__fieldset">
          <div className="productForm__grid">
            <FormField id="product-codigo" label="Código" error={visibleErrors.codigo}>
              <Input
                {...fieldProps('codigo')}
                placeholder="Ej: TC001"
                readOnly={isEditing}
                title={isEditing ? 'El código de un producto no se puede modificar' : undefined}
              />
            </FormField>

            <FormField
              id="product-categoria"
              label="Categoría"
              error={visibleErrors.categoria}
            >
              <Select
                {...fieldProps('categoria')}
                options={categories}
                placeholder="Seleccionar categoría"
              />
            </FormField>

            <FormField
              id="product-nombre"
              label="Nombre del producto"
              error={visibleErrors.nombre}
            >
              <Input
                {...fieldProps('nombre')}
                placeholder="Ej: Torta Cuadrada de Chocolate"
              />
            </FormField>

            <FormField
              id="product-precio"
              label="Precio (CLP)"
              error={visibleErrors.precio}
            >
              <Input
                {...fieldProps('precio')}
                type="number"
                min={1}
                step={1}
                placeholder="Ej: 45000"
              />
            </FormField>

            <FormField id="product-stock" label="Stock" error={visibleErrors.stock}>
              <Input
                {...fieldProps('stock')}
                type="number"
                min={0}
                step={1}
                placeholder="Ej: 20"
              />
            </FormField>

            <FormField
              id="product-stockCritico"
              label="Stock crítico"
              error={visibleErrors.stockCritico}
            >
              <Input
                {...fieldProps('stockCritico')}
                type="number"
                min={0}
                step={1}
                placeholder="Opcional"
                aria-describedby={
                  ['product-stockCritico-ayuda', visibleErrors.stockCritico ? 'product-stockCritico-error' : '']
                    .filter(Boolean)
                    .join(' ')
                }
              />
              <p id="product-stockCritico-ayuda" className="productForm__hint">
                Se mostrará una alerta cuando el stock sea igual o menor.
              </p>
            </FormField>

            <FormField
              id="product-descripcion"
              label="Descripción"
              error={visibleErrors.descripcion}
              className="productForm__field--full"
            >
              <Textarea
                {...fieldProps('descripcion')}
                rows={4}
                placeholder="Describe el producto..."
              />
            </FormField>

            <FormField
              id="product-imagen"
              label="Imagen del producto"
              error={visibleErrors.imagen}
              className="productForm__field--full"
            >
              <Input
                {...fieldProps('imagen')}
                type="url"
                list="product-imagen-sugerencias"
                placeholder="https://..."
                aria-describedby={
                  [
                    'product-imagen-ayuda',
                    visibleErrors.imagen ? 'product-imagen-error' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')
                }
              />
              <datalist id="product-imagen-sugerencias">
                {imageOptions.map((option) => (
                  <option key={option.value} value={option.value} label={option.label} />
                ))}
              </datalist>
              <p id="product-imagen-ayuda" className="productForm__hint">
                Pega la URL de una imagen publicada en internet o elige una de las sugeridas.
              </p>
              {mostrarVistaPrevia && (
                <div className="productForm__preview">
                  {vistaPreviaFallida ? (
                    <p className="productForm__previewError" role="status">
                      No se pudo cargar la imagen. Revisa que la URL apunte directamente a una
                      imagen pública.
                    </p>
                  ) : (
                    <Image
                      key={urlImagen}
                      src={urlImagen}
                      alt="Vista previa de la imagen del producto"
                      fit="contain"
                      rounded
                      className="productForm__previewImage"
                      onError={() => setImagenFallida(urlImagen)}
                    />
                  )}
                </div>
              )}
            </FormField>

            <div className="productForm__field--full form-check">
              <input
                id="product-activo"
                type="checkbox"
                className="form-check-input"
                checked={values.activo}
                onChange={(event) => setValues((previous) => ({ ...previous, activo: event.target.checked }))}
              />
              <label htmlFor="product-activo" className="form-check-label">Visible en la tienda</label>
              <p className="productForm__hint">
                Si la desmarcas, el producto se guarda pero los clientes no lo ven.
              </p>
            </div>
          </div>
        </fieldset>

        <div className="productForm__actions">
          {!readOnly && <Button type="submit" disabled={submitting}>{submitLabel}</Button>}
          <Button variant="cancel" onClick={onCancel}>
            {readOnly ? 'Cerrar' : 'Cancelar'}
          </Button>
        </div>
      </form>
    </div>
  )
}

export default ProductForm
