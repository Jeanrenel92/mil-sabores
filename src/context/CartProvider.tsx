import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getProducts } from '../services/productService'
import type { Product } from '../types/product'
import { sinMasStock } from '../utils/stock'
import { CartContext, type CartItem } from './cartContext'

/**
 * El carrito vive en el navegador hasta que el cliente paga: entonces se envía al
 * backend como pedido. Se guarda una copia de cada producto para mostrarlo al instante
 * y, al cargar, se actualiza con los datos vigentes de la API.
 */
const STORAGE_KEY = 'milSabores_carrito'

function esProductoGuardado(valor: unknown): valor is Product {
  if (typeof valor !== 'object' || valor === null) return false
  const p = valor as Record<string, unknown>
  return (
    typeof p.codigo === 'string' &&
    typeof p.nombre === 'string' &&
    typeof p.precio === 'number' &&
    typeof p.imagen === 'string'
  )
}

function readCart(): CartItem[] {
  const storedCart = localStorage.getItem(STORAGE_KEY)
  if (!storedCart) return []

  try {
    const parsedCart: unknown = JSON.parse(storedCart)
    if (!Array.isArray(parsedCart)) {
      console.error('El contenido guardado del carrito no tiene un formato válido.')
      return []
    }

    return parsedCart.flatMap((entry: unknown): CartItem[] => {
      if (typeof entry !== 'object' || entry === null) return []

      const { producto, cantidad } = entry as {
        producto?: unknown
        cantidad?: unknown
      }

      if (
        !esProductoGuardado(producto) ||
        typeof cantidad !== 'number' ||
        !Number.isInteger(cantidad) ||
        cantidad < 1
      ) {
        return []
      }

      return [{ producto, cantidad }]
    })
  } catch (error) {
    console.error('No se pudo leer el carrito guardado.', error)
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readCart)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // Al cargar: precios y datos vigentes desde la API; se quitan productos que ya no se venden.
  useEffect(() => {
    if (items.length === 0) return
    let activo = true
    getProducts()
      .then((vigentes) => {
        if (!activo) return
        setItems((actuales) =>
          actuales.flatMap((item) => {
            const producto = vigentes.find((p) => p.codigo === item.producto.codigo)
            return producto ? [{ ...item, producto }] : []
          }),
        )
      })
      .catch(() => {
        // Sin conexión se mantiene la copia guardada; el backend valida al confirmar el pedido.
      })
    return () => {
      activo = false
    }
    // Solo al montar: no debe repetirse con cada cambio del carrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch (error) {
      console.error('No se pudo guardar el carrito.', error)
    }
  }, [items])

  const addProduct = useCallback((producto: Product) => {
    setItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item.producto.codigo === producto.codigo,
      )

      // No se puede superar el stock disponible.
      if (sinMasStock(producto, existingItem?.cantidad ?? 0)) return currentItems

      if (existingItem) {
        return currentItems.map((item) =>
          item.producto.codigo === producto.codigo
            ? { ...item, cantidad: item.cantidad + 1 }
            : item,
        )
      }

      return [...currentItems, { producto, cantidad: 1 }]
    })
    setIsPreviewOpen(true)
  }, [])

  const decrementProduct = useCallback((codigo: string) => {
    setItems((currentItems) =>
      currentItems.flatMap((item) => {
        if (item.producto.codigo !== codigo) return [item]
        if (item.cantidad <= 1) return []
        return [{ ...item, cantidad: item.cantidad - 1 }]
      }),
    )
  }, [])

  const removeProduct = useCallback((codigo: string) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.producto.codigo !== codigo),
    )
  }, [])

  const clearCart = useCallback(() => setItems([]), [])
  const closePreview = useCallback(() => setIsPreviewOpen(false), [])

  const value = useMemo(
    () => ({
      items,
      itemCount: items.reduce((total, item) => total + item.cantidad, 0),
      isPreviewOpen,
      addProduct,
      decrementProduct,
      removeProduct,
      clearCart,
      closePreview,
    }),
    [
      items,
      isPreviewOpen,
      addProduct,
      decrementProduct,
      removeProduct,
      clearCart,
      closePreview,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
