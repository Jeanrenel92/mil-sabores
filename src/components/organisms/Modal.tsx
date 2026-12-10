import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import '../../styles/organisms/modal.css'

interface ModalProps {
  /** Id del elemento que contiene el título del diálogo. */
  labelledBy: string
  onClose: () => void
  children: ReactNode
  /** Selector del elemento que recibe el foco al abrir; por defecto, el primer elemento enfocable. */
  initialFocusSelector?: string
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.closest('[hidden]') === null,
  )
}

/**
 * Diálogo modal centrado. Atrapa el foco, se cierra con Escape y bloquea el scroll de la página.
 * No se cierra al hacer clic en el fondo, para no perder lo que se esté escribiendo.
 */
function Modal({ labelledBy, onClose, children, initialFocusSelector }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const [container] = useState(() => document.createElement('div'))

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    document.body.appendChild(container)

    // El resto de la página queda inerte mientras el diálogo está abierto.
    const inerted = Array.from(document.body.children).filter(
      (element) => element !== container && !element.hasAttribute('inert'),
    )
    inerted.forEach((element) => element.setAttribute('inert', ''))

    const { overflow, paddingRight } = document.body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`

    return () => {
      inerted.forEach((element) => element.removeAttribute('inert'))
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
      container.remove()
    }
  }, [container])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const initial = initialFocusSelector
      ? dialog.querySelector<HTMLElement>(initialFocusSelector)
      : null
    ;(initial ?? focusables(dialog)[0] ?? dialog).focus({ preventScroll: true })
    // Solo al abrir: cambiar el selector después no debe mover el foco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return

      const items = focusables(dialogRef.current)
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return createPortal(
    <div className="modal">
      <div
        ref={dialogRef}
        className="modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    container,
  )
}

export default Modal
