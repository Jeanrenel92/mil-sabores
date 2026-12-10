import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../atoms/Button'
import ErrorText from '../atoms/ErrorText'
import Input from '../atoms/Input'
import SearchBar from '../molecules/SearchBar'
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

/** Minúsculas y sin tildes, para buscar "postres" o "pasteleria" sin importar cómo se escriba. */
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

function CategoryManager({
  categories,
  productCounts,
  onCreate,
  onRename,
  onDelete,
}: CategoryManagerProps) {
  const panelId = useId()
  const [search, setSearch] = useState('')
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [open, setOpen] = useState(false)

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
    const name = newName.trim()
    const ok = await run(() => onCreate(name), 'No se pudo crear la categoría.')
    if (ok) {
      setNewName('')
      // Se muestra la categoría recién creada como resultado de la búsqueda.
      setSearch(name)
    }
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
    const name = editingName.trim()
    const ok = await run(() => onRename(category.id, name), 'No se pudo renombrar la categoría.')
    if (ok) {
      stopEditing()
      // Con el nombre nuevo la búsqueda anterior podría dejar de encontrarla.
      setSearch(name)
    }
  }

  const handleDelete = async (category: Category) => {
    if (!window.confirm(`¿Eliminar la categoría ${category.nombre}?`)) return
    await run(() => onDelete(category.id), 'No se pudo eliminar la categoría.')
  }

  const term = normalizar(search)
  // La categoría en edición se mantiene visible aunque deje de coincidir con el texto.
  const results =
    term === ''
      ? []
      : categories.filter((c) => c.id === editingId || normalizar(c.nombre).includes(term))

  return (
    <section className="categoryManager" aria-label="Categorías">
      <div className="categoryManager__heading">
        <div>
          <h2 className="categoryManager__title">Categorías</h2>
          <p className="categoryManager__description">
            Busca una categoría para renombrarla o eliminarla, o crea una nueva.
          </p>
        </div>
        <button
          type="button"
          className="categoryManager__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
        >
          Administrar categorías
          <i
            className={`bi ${open ? 'bi-chevron-up' : 'bi-chevron-down'}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div id={panelId} className="categoryManager__body" hidden={!open}>

        {error && <ErrorText className="categoryManager__error">{error}</ErrorText>}

        <SearchBar
          id="category-search"
          className="categoryManager__search"
          value={search}
          onChange={(value) => {
            setSearch(value)
            stopEditing()
          }}
          placeholder="Buscar categoría..."
          label="Buscar categoría"
        />

        {term === '' ? (
          <p className="categoryManager__hint">
            Hay {categories.length} {categories.length === 1 ? 'categoría' : 'categorías'}. Escribe
            parte del nombre para encontrarla.
          </p>
        ) : results.length === 0 ? (
          <p className="categoryManager__hint" role="status">
            No hay categorías que coincidan con «{search.trim()}». Puedes crearla abajo.
          </p>
        ) : (
          <ul className="categoryManager__list" aria-label="Categorías encontradas">
            {results.map((category) => {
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
                          <i className="bi bi-trash" aria-hidden="true" />
                          Eliminar
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <form className="categoryManager__newForm" aria-label="Nueva categoría" noValidate onSubmit={handleCreate}>
          <Input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Nombre de la nueva categoría"
            aria-label="Nombre de la nueva categoría"
          />
          <Button type="submit" disabled={saving}>Agregar categoría</Button>
        </form>
      </div>
    </section>
  )
}

export default CategoryManager
