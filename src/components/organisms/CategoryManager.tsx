import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../atoms/Button'
import ErrorText from '../atoms/ErrorText'
import Input from '../atoms/Input'
import { ApiError } from '../../services/api'
import type { Category } from '../../types/product'
import '../../styles/organisms/categoryManager.css'

/** Mismo largo máximo que valida el backend. */
const MAX_LARGO_NOMBRE = 60

interface CategoryManagerProps {
  categories: Category[]
  /** Cantidad de productos por id de categoría (incluye los inactivos). */
  productCounts: Record<number, number>
  onCreate: (nombre: string) => Promise<void>
  onRename: (id: number, nombre: string) => Promise<void>
  onDelete: (id: number) => Promise<void>
}

function mensajeDeError(error: unknown, porDefecto: string): string {
  if (!(error instanceof ApiError)) return porDefecto
  return error.errores.nombre ?? error.message
}

function CategoryManager({
  categories,
  productCounts,
  onCreate,
  onRename,
  onDelete,
}: CategoryManagerProps) {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  /** Devuelve el mensaje de error del nombre o "" si es válido. */
  const validateName = (name: string, ignoreId?: number): string => {
    const clean = name.trim()
    if (clean === '') return 'El nombre de la categoría es obligatorio.'
    if (clean.length > MAX_LARGO_NOMBRE) {
      return `El nombre no puede superar los ${MAX_LARGO_NOMBRE} caracteres.`
    }
    const repeated = categories.some(
      (c) => c.id !== ignoreId && c.nombre.trim().toLowerCase() === clean.toLowerCase(),
    )
    return repeated ? 'Ya existe una categoría con ese nombre.' : ''
  }

  const run = async (action: () => Promise<void>, fallback: string): Promise<boolean> => {
    setError('')
    setSaving(true)
    try {
      await action()
      return true
    } catch (e) {
      setError(mensajeDeError(e, fallback))
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const message = validateName(newName)
    if (message) {
      setError(message)
      return
    }
    const ok = await run(() => onCreate(newName.trim()), 'No se pudo crear la categoría.')
    if (ok) setNewName('')
  }

  const startEditing = (category: Category) => {
    setError('')
    setEditingId(category.id)
    setEditingName(category.nombre)
  }

  const stopEditing = () => {
    setError('')
    setEditingId(null)
    setEditingName('')
  }

  const handleRename = async (event: FormEvent<HTMLFormElement>, category: Category) => {
    event.preventDefault()
    const message = validateName(editingName, category.id)
    if (message) {
      setError(message)
      return
    }
    const ok = await run(
      () => onRename(category.id, editingName.trim()),
      'No se pudo renombrar la categoría.',
    )
    if (ok) stopEditing()
  }

  const handleDelete = async (category: Category) => {
    if (!window.confirm(`¿Eliminar la categoría ${category.nombre}?`)) return
    await run(() => onDelete(category.id), 'No se pudo eliminar la categoría.')
  }

  return (
    <section className="categoryManager" aria-label="Categorías">
      <div className="categoryManager__heading">
        <h2 className="categoryManager__title">Categorías</h2>
        <p className="categoryManager__description">
          Crea, renombra o elimina las categorías de tus productos.
        </p>
      </div>

      {error && <ErrorText className="categoryManager__error">{error}</ErrorText>}

      <ul className="categoryManager__list">
        {categories.map((category) => {
          const count = productCounts[category.id] ?? 0
          return (
            <li className="categoryManager__item" key={category.id}>
              {editingId === category.id ? (
                <form
                  className="categoryManager__editForm"
                  aria-label={`Renombrar ${category.nombre}`}
                  noValidate
                  onSubmit={(event) => handleRename(event, category)}
                >
                  <Input
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                    aria-label={`Nuevo nombre de ${category.nombre}`}
                    autoFocus
                  />
                  <Button type="submit" disabled={saving}>Guardar</Button>
                  <Button variant="cancel" onClick={stopEditing} disabled={saving}>
                    Cancelar
                  </Button>
                </form>
              ) : (
                <>
                  <span className="categoryManager__name">{category.nombre}</span>
                  <span className="categoryManager__count">
                    {count} {count === 1 ? 'producto' : 'productos'}
                  </span>
                  <div className="categoryManager__actions">
                    <Button
                      variant="pink"
                      onClick={() => startEditing(category)}
                      disabled={saving}
                      aria-label={`Renombrar ${category.nombre}`}
                    >
                      Renombrar
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => handleDelete(category)}
                      disabled={saving}
                      aria-label={`Eliminar categoría ${category.nombre}`}
                    >
                      Eliminar
                    </Button>
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>

      <form className="categoryManager__newForm" aria-label="Nueva categoría" noValidate onSubmit={handleCreate}>
        <Input
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="Nombre de la nueva categoría"
          aria-label="Nombre de la nueva categoría"
        />
        <Button type="submit" disabled={saving}>Agregar categoría</Button>
      </form>
    </section>
  )
}

export default CategoryManager
