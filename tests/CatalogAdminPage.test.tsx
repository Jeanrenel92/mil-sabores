import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CatalogAdminPage from '../src/pages/admin/CatalogAdminPage'
import { ADMIN, fakeApi } from './support/fakeApi'
import { renderProtegido } from './support/render'

beforeEach(() => {
  fakeApi.instalar()
  fakeApi.conSesion(ADMIN.correo)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function renderPagina() {
  renderProtegido(<CatalogAdminPage />)
  await screen.findByText('Torta Cuadrada de Chocolate')
}

/** Despliega la sección plegable de categorías. */
function abrirCategorias() {
  fireEvent.click(screen.getByRole('button', { name: 'Administrar categorías' }))
}

/** Primera URL de la lista de imágenes sugeridas del formulario. */
function imagenSugerida(): string {
  const sugerencias = document.getElementById('product-imagen-sugerencias') as HTMLDataListElement
  return sugerencias.options[0].value
}

/** Abre el formulario de alta y llena todo salvo la imagen. */
function abrirFormularioCompleto() {
  fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
  const form = within(screen.getByRole('form', { name: 'Agregar producto' }))
  fireEvent.change(form.getByLabelText('Código'), { target: { value: 'URL01' } })
  fireEvent.change(form.getByLabelText('Categoría'), { target: { value: '1' } })
  fireEvent.change(form.getByLabelText('Nombre del producto'), { target: { value: 'Torta con imagen propia' } })
  fireEvent.change(form.getByLabelText('Precio (CLP)'), { target: { value: '15000' } })
    fireEvent.change(form.getByLabelText('Stock'), { target: { value: '12' } })
  fireEvent.change(form.getByLabelText('Descripción'), { target: { value: 'Producto con una URL de imagen escrita a mano.' } })
  return form
}

describe('Administración del catálogo', () => {
  it('muestra diez productos por página y permite avanzar y retroceder', async () => {
    const base = fakeApi.estado.productos[0]
    for (let i = 1; i <= 14; i++) {
      fakeApi.estado.productos.push({
        ...base,
        codigo: `EX${String(i).padStart(3, '0')}`,
        nombre: `Producto extra ${i}`,
      })
    }

    await renderPagina()

    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Mostrando 1-10 de 30 productos')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toHaveProperty('disabled', true)

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(screen.getByText('Mostrando 11-20 de 30 productos')).toBeTruthy()
    expect(screen.getByText('Producto extra 1')).toBeTruthy()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar producto...' }), {
      target: { value: 'Mousse' },
    })
    expect(screen.getByText('Mousse de Chocolate')).toBeTruthy()
    expect(screen.getByText('Mostrando 1-1 de 1 productos')).toBeTruthy()
  })

  it('valida los campos obligatorios sin llamar a la API', async () => {
    await renderPagina()

    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    fireEvent.click(
      within(screen.getByRole('form', { name: 'Agregar producto' })).getByRole('button', {
        name: 'Agregar producto',
      }),
    )

    expect(screen.getByText('El código es obligatorio.')).toBeTruthy()
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy()
    expect(fakeApi.llamadas().some((l) => l.metodo === 'POST' && l.ruta === '/api/productos')).toBe(false)
  })

  it('crea un producto en el backend con el id de la categoría', async () => {
    await renderPagina()

    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    const form = within(screen.getByRole('form', { name: 'Agregar producto' }))
    fireEvent.change(form.getByLabelText('Código'), { target: { value: 'nx001' } })
    fireEvent.change(form.getByLabelText('Categoría'), { target: { value: '1' } })
    fireEvent.change(form.getByLabelText('Nombre del producto'), { target: { value: 'Torta de prueba' } })
    fireEvent.change(form.getByLabelText('Precio (CLP)'), { target: { value: '12000' } })
    fireEvent.change(form.getByLabelText('Stock'), { target: { value: '12' } })
    fireEvent.change(form.getByLabelText('Descripción'), { target: { value: 'Producto para comprobar el catálogo.' } })
    const primeraImagen = imagenSugerida()
    fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: primeraImagen } })
    fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))

    expect(await screen.findByText('Torta de prueba')).toBeTruthy()
    expect(fakeApi.estado.productos.find((p) => p.codigo === 'NX001')).toMatchObject({
      categoriaId: 1,
      precio: 12000,
      imagenUrl: primeraImagen,
    })
  })

  it('acepta una URL de imagen que no está en las sugerencias y muestra su vista previa', async () => {
    await renderPagina()
    const form = abrirFormularioCompleto()
    const urlPropia = 'https://example.com/imagenes/torta-nueva.png'

    fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: urlPropia } })
    expect(form.getByAltText('Vista previa de la imagen del producto').getAttribute('src')).toBe(urlPropia)
    fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))

    expect(await screen.findByText('Torta con imagen propia')).toBeTruthy()
    expect(fakeApi.estado.productos.find((p) => p.codigo === 'URL01')?.imagenUrl).toBe(urlPropia)
  })

  it('avisa si la vista previa no carga, sin impedir guardar', async () => {
    await renderPagina()
    const form = abrirFormularioCompleto()
    const urlRota = 'https://example.com/no-existe.png'

    fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: urlRota } })
    fireEvent.error(form.getByAltText('Vista previa de la imagen del producto'))
    expect(form.getByText(/No se pudo cargar la imagen/)).toBeTruthy()

    fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))
    expect(await screen.findByText('Torta con imagen propia')).toBeTruthy()
  })

  it('rechaza una imagen que no es una URL http(s) sin llamar a la API', async () => {
    await renderPagina()
    const form = abrirFormularioCompleto()

    fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: 'C:\\fotos\\torta.png' } })
    fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))

    expect(form.getByText('La imagen debe ser una URL que empiece con http:// o https://.')).toBeTruthy()
    expect(form.queryByAltText('Vista previa de la imagen del producto')).toBeNull()
    expect(fakeApi.llamadas().some((l) => l.metodo === 'POST' && l.ruta === '/api/productos')).toBe(false)
  })

  it('muestra el error del backend si el código ya existe', async () => {
    fakeApi.estado.productos.push({ ...fakeApi.estado.productos[0], codigo: 'DUP01', activo: false })
    await renderPagina()

    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    const form = within(screen.getByRole('form', { name: 'Agregar producto' }))
    fireEvent.change(form.getByLabelText('Código'), { target: { value: 'NUEVO1' } })
    fireEvent.change(form.getByLabelText('Categoría'), { target: { value: '1' } })
    fireEvent.change(form.getByLabelText('Nombre del producto'), { target: { value: 'X' } })
    fireEvent.change(form.getByLabelText('Precio (CLP)'), { target: { value: '1000' } })
    fireEvent.change(form.getByLabelText('Stock'), { target: { value: '12' } })
    fireEvent.change(form.getByLabelText('Descripción'), { target: { value: 'X' } })
    const imagen = imagenSugerida()
    fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagen } })
    // Otro administrador creó el mismo código mientras tanto.
    fakeApi.estado.productos.push({ ...fakeApi.estado.productos[0], codigo: 'NUEVO1' })
    fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))

    expect(await screen.findByText('Ya existe un producto con ese código.')).toBeTruthy()
  })

  describe('modal del formulario', () => {
    it('al editar abre un diálogo modal con el formulario y enfoca el primer campo editable', async () => {
      await renderPagina()

      const fila = screen.getAllByRole('row')[1]
      fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }))

      const dialogo = screen.getByRole('dialog', { name: 'Editar producto' })
      expect(dialogo.getAttribute('aria-modal')).toBe('true')
      expect(within(dialogo).getByRole('form', { name: 'Editar producto' })).toBeTruthy()
      // El código es de solo lectura al editar: el foco pasa al siguiente campo.
      expect(document.activeElement).toBe(screen.getByLabelText('Categoría', { selector: 'select#product-categoria' }))
      expect(document.body.style.overflow).toBe('hidden')
    })

    it('al agregar enfoca el código', async () => {
      await renderPagina()

      fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))

      expect(screen.getByRole('dialog', { name: 'Agregar producto' })).toBeTruthy()
      expect(document.activeElement).toBe(screen.getByLabelText('Código'))
    })

    it('Escape cierra el modal, devuelve el foco a Editar y libera el scroll', async () => {
      await renderPagina()
      const fila = screen.getAllByRole('row')[1]
      const editar = within(fila).getByRole('button', { name: 'Editar' })
      fireEvent.click(editar)

      fireEvent.keyDown(document, { key: 'Escape' })

      expect(screen.queryByRole('dialog')).toBeNull()
      expect(document.activeElement).toBe(editar)
      expect(document.body.style.overflow).not.toBe('hidden')
    })

    it('al cerrar un alta el foco vuelve a Agregar producto', async () => {
      await renderPagina()
      const agregar = screen.getByRole('button', { name: 'Agregar producto' })
      fireEvent.click(agregar)

      fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

      expect(screen.queryByRole('dialog')).toBeNull()
      expect(document.activeElement).toBe(agregar)
    })

    it('no se cierra al hacer clic en el fondo', async () => {
      await renderPagina()
      fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
      const dialogo = screen.getByRole('dialog')

      fireEvent.click(dialogo.parentElement!)
      fireEvent.mouseDown(dialogo.parentElement!)

      expect(screen.getByRole('dialog')).toBeTruthy()
    })

    it('atrapa el foco: Tab desde el último y Mayús+Tab desde el primero dan la vuelta', async () => {
      await renderPagina()
      fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
      const dialogo = screen.getByRole('dialog')
      const items = Array.from(
        dialogo.querySelectorAll<HTMLElement>('button, input:not([readonly]), select, textarea'),
      )
      const primero = items[0]
      const ultimo = items[items.length - 1]

      ultimo.focus()
      fireEvent.keyDown(document, { key: 'Tab' })
      expect(document.activeElement).toBe(primero)

      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
      expect(document.activeElement).toBe(ultimo)
    })

    it('resalta la fila en edición con aria-current mientras el modal está abierto', async () => {
      await renderPagina()
      const fila = screen.getAllByRole('row')[1]
      expect(fila.getAttribute('aria-current')).toBeNull()

      fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
      expect(fila.getAttribute('aria-current')).toBe('true')
      expect(fila.className).toContain('productTableRow--editing')

      fireEvent.keyDown(document, { key: 'Escape' })
      expect(fila.getAttribute('aria-current')).toBeNull()
    })

    it('tras guardar mantiene la página y resalta la fila editada unos segundos', async () => {
      const base = fakeApi.estado.productos[0]
      for (let i = 1; i <= 14; i++) {
        fakeApi.estado.productos.push({ ...base, codigo: `EX${String(i).padStart(3, '0')}`, nombre: `Producto extra ${i}` })
      }
      await renderPagina()
      fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
      const fila = screen.getByText('Producto extra 1').closest('tr')!
      fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
      fireEvent.change(screen.getByLabelText('Nombre del producto'), { target: { value: 'Producto renombrado' } })
      fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

      const editada = (await screen.findByText('Producto renombrado')).closest('tr')!
      expect(screen.getByText('Mostrando 11-20 de 30 productos')).toBeTruthy()
      expect(editada.className).toContain('productTableRow--saved')

      await waitFor(() => expect(editada.className).not.toContain('productTableRow--saved'), { timeout: 3500 })
    }, 8000)

    it('tras crear va a la página del producto nuevo y lo resalta', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))

      const nueva = (await screen.findByText('Torta con imagen propia')).closest('tr')!
      expect(screen.getByText('Página 2 de 2')).toBeTruthy()
      expect(nueva.className).toContain('productTableRow--saved')
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })

  it('edita sin permitir cambiar el código y elimina tras confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await renderPagina()

    const firstRow = screen.getAllByRole('row')[1]
    fireEvent.click(within(firstRow).getByRole('button', { name: 'Editar' }))
    expect(screen.getByLabelText('Código')).toHaveProperty('readOnly', true)
    fireEvent.change(screen.getByLabelText('Nombre del producto'), { target: { value: 'Torta editada' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Torta editada')).toBeTruthy()

    const editedRow = screen.getByText('Torta editada').closest('tr')!
    fireEvent.click(within(editedRow).getByRole('button', { name: 'Eliminar' }))

    await screen.findByText('Mostrando 1-10 de 15 productos')
    expect(screen.queryByText('Torta editada')).toBeNull()
  })

  it('Eliminar se distingue de Editar: variante destructiva con ícono de papelera y texto visible', async () => {
    await renderPagina()

    const fila = screen.getAllByRole('row')[1]
    const eliminar = within(fila).getByRole('button', { name: 'Eliminar' })
    const editar = within(fila).getByRole('button', { name: 'Editar' })

    expect(eliminar.className).toContain('button--danger')
    expect(editar.className).not.toContain('button--danger')
    expect(eliminar.querySelector('i.bi-trash')?.getAttribute('aria-hidden')).toBe('true')
    expect(eliminar.textContent).toBe('Eliminar')
  })

  it('un producto con pedidos se marca como inactivo en vez de desaparecer', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const producto = fakeApi.estado.productos[0]
    fakeApi.estado.pedidos.push({
      id: 1, usuarioId: 1, fecha: new Date().toISOString(), estado: 'PENDIENTE', subtotal: 1, descuento: 0, total: 1,
      detalles: [{ codigo: producto.codigo, nombre: producto.nombre, cantidad: 1, precioUnitario: 1, subtotal: 1 }],
    })
    await renderPagina()

    const fila = screen.getByText(producto.nombre).closest('tr')!
    fireEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText(/se desactivó en lugar de eliminarse/)).toBeTruthy()
    expect(within(fila).getByText('Inactivo')).toBeTruthy()
  })

  describe('categorías', () => {
    const seccion = () => within(screen.getByRole('region', { name: 'Categorías' }))
    const buscar = (texto: string) =>
      fireEvent.change(seccion().getByLabelText('Buscar categoría'), { target: { value: texto } })

    it('la sección viene plegada y se despliega con el botón', async () => {
      await renderPagina()
      const boton = screen.getByRole('button', { name: 'Administrar categorías' })

      expect(boton.getAttribute('aria-expanded')).toBe('false')
      expect(document.getElementById(boton.getAttribute('aria-controls')!)).toHaveProperty('hidden', true)

      fireEvent.click(boton)
      expect(boton.getAttribute('aria-expanded')).toBe('true')
      expect(screen.getByLabelText('Buscar categoría')).toBeTruthy()
    })

    it('no lista las categorías hasta que se busca una', async () => {
      await renderPagina()
      abrirCategorias()

      expect(seccion().queryByRole('list', { name: 'Categorías encontradas' })).toBeNull()
      expect(seccion().queryByRole('button', { name: /^Renombrar/ })).toBeNull()
      expect(seccion().getByText(new RegExp(`Hay ${fakeApi.estado.categorias.length} categorías`))).toBeTruthy()
    })

    it('encuentra categorías sin importar mayúsculas ni tildes', async () => {
      fakeApi.estado.categorias.push({ id: 60, nombre: 'Panadería Artesanal' })
      await renderPagina()
      abrirCategorias()

      buscar('PANADERIA')

      const lista = seccion().getByRole('list', { name: 'Categorías encontradas' })
      expect(within(lista).getAllByRole('listitem')).toHaveLength(1)
      expect(within(lista).getByText('Panadería Artesanal')).toBeTruthy()
      expect(seccion().getByRole('button', { name: 'Renombrar Panadería Artesanal' })).toBeTruthy()
      expect(seccion().getByRole('button', { name: 'Eliminar categoría Panadería Artesanal' })).toBeTruthy()
    })

    it('avisa cuando ninguna categoría coincide', async () => {
      await renderPagina()
      abrirCategorias()

      buscar('zzz')

      expect(seccion().getByText('No hay categorías que coincidan con «zzz». Puedes crearla abajo.')).toBeTruthy()
    })

    it('crea una categoría y la ofrece en el formulario de productos', async () => {
      await renderPagina()
      abrirCategorias()

      fireEvent.change(seccion().getByLabelText('Nombre de la nueva categoría'), { target: { value: '  Galletas ' } })
      fireEvent.click(seccion().getByRole('button', { name: 'Agregar categoría' }))

      expect(await seccion().findByText('Galletas')).toBeTruthy()
      expect(seccion().getByText('0 productos')).toBeTruthy()
      expect(fakeApi.estado.categorias.some((c) => c.nombre === 'Galletas')).toBe(true)
    })

    it('muestra la cantidad de productos de cada categoría, incluidos los inactivos', async () => {
      fakeApi.estado.productos[0].activo = false
      await renderPagina()
      abrirCategorias()

      const total = fakeApi.estado.productos.filter((p) => p.categoriaId === 1).length
      buscar('Tortas Cuadradas')
      const fila = seccion().getByText('Tortas Cuadradas').closest('li')!
      expect(within(fila).getByText(`${total} productos`)).toBeTruthy()
    })

    it('renombra una categoría y la tabla refleja el nuevo nombre', async () => {
      await renderPagina()
      abrirCategorias()
      buscar('cuadradas')

      fireEvent.click(seccion().getByRole('button', { name: 'Renombrar Tortas Cuadradas' }))
      fireEvent.change(seccion().getByLabelText('Nuevo nombre de Tortas Cuadradas'), { target: { value: 'Tortas Grandes' } })
      fireEvent.click(seccion().getByRole('button', { name: 'Guardar' }))

      expect(await seccion().findByText('Tortas Grandes')).toBeTruthy()
      const fila = screen.getByText('Torta Cuadrada de Chocolate').closest('tr')!
      expect(within(fila).getByText('Tortas Grandes')).toBeTruthy()
      expect(screen.queryByText('Tortas Cuadradas')).toBeNull()
      expect(fakeApi.estado.categorias[0].nombre).toBe('Tortas Grandes')
    })

    it('rechaza un nombre repetido sin llamar a la API', async () => {
      await renderPagina()
      abrirCategorias()

      fireEvent.change(seccion().getByLabelText('Nombre de la nueva categoría'), { target: { value: ' tortas cuadradas ' } })
      fireEvent.click(seccion().getByRole('button', { name: 'Agregar categoría' }))

      expect(seccion().getByText('Ya existe una categoría con ese nombre.')).toBeTruthy()
      expect(fakeApi.llamadas().some((l) => l.metodo === 'POST' && l.ruta === '/api/categorias')).toBe(false)
    })

    it('muestra el error del backend al eliminar una categoría con productos', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true)
      await renderPagina()
      abrirCategorias()
      buscar('Tortas Cuadradas')

      fireEvent.click(seccion().getByRole('button', { name: 'Eliminar categoría Tortas Cuadradas' }))

      expect(await seccion().findByText('No se puede eliminar una categoría que tiene productos.')).toBeTruthy()
      expect(seccion().getByText('Tortas Cuadradas')).toBeTruthy()
    })

    it('elimina una categoría vacía tras confirmar', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true)
      fakeApi.estado.categorias.push({ id: 50, nombre: 'Vacía' })
      await renderPagina()
      abrirCategorias()
      buscar('vacia')

      fireEvent.click(seccion().getByRole('button', { name: 'Eliminar categoría Vacía' }))

      await waitFor(() => expect(seccion().queryByText('Vacía')).toBeNull())
      expect(fakeApi.estado.categorias.some((c) => c.id === 50)).toBe(false)
    })
  })

  describe('filtro por categoría', () => {
    it('filtra por el id de la categoría y mantiene el filtro al renombrarla', async () => {
      await renderPagina()
      const segunda = fakeApi.estado.categorias[1]
      const esperados = fakeApi.estado.productos.filter((p) => p.categoriaId === segunda.id)

      const selector = screen.getByLabelText('Categoría') as HTMLSelectElement
      fireEvent.change(selector, { target: { value: String(segunda.id) } })
      expect(screen.getByText(`Mostrando 1-${esperados.length} de ${esperados.length} productos`)).toBeTruthy()
      expect(screen.queryByText('Torta Cuadrada de Chocolate')).toBeNull()

      abrirCategorias()
      const manager = within(screen.getByRole('region', { name: 'Categorías' }))
      fireEvent.change(manager.getByLabelText('Buscar categoría'), { target: { value: segunda.nombre } })
      fireEvent.click(manager.getByRole('button', { name: `Renombrar ${segunda.nombre}` }))
      fireEvent.change(manager.getByLabelText(`Nuevo nombre de ${segunda.nombre}`), { target: { value: 'Nombre nuevo' } })
      fireEvent.click(manager.getByRole('button', { name: 'Guardar' }))

      await manager.findByText('Nombre nuevo')
      expect(selector.value).toBe(String(segunda.id))
      expect(screen.getByText(`Mostrando 1-${esperados.length} de ${esperados.length} productos`)).toBeTruthy()
    })
  })

  describe('visibilidad en la tienda', () => {
    it('la tarjeta de productos cuenta todos e indica cuántos son visibles', async () => {
      fakeApi.estado.productos[0].activo = false
      await renderPagina()

      expect(screen.getByText('Productos en catálogo').parentElement!.textContent).toContain('16')
      expect(screen.getByText('15 visibles en la tienda')).toBeTruthy()
    })

    it('reactiva un producto inactivo y deja de mostrar la etiqueta', async () => {
      const producto = fakeApi.estado.productos[0]
      producto.activo = false
      await renderPagina()

      const fila = screen.getByText(producto.nombre).closest('tr')!
      expect(within(fila).getByText('Inactivo')).toBeTruthy()
      fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
      const casilla = screen.getByLabelText('Visible en la tienda') as HTMLInputElement
      expect(casilla.checked).toBe(false)
      fireEvent.click(casilla)
      fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

      await waitFor(() => expect(within(fila).queryByText('Inactivo')).toBeNull())
      expect(producto.activo).toBe(true)
    })

    it('al crear viene marcada y permite guardar el producto como no visible', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      expect((form.getByLabelText('Visible en la tienda') as HTMLInputElement).checked).toBe(true)

      fireEvent.click(form.getByLabelText('Visible en la tienda'))
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))

      const fila = (await screen.findByText('Torta con imagen propia')).closest('tr')!
      expect(within(fila).getByText('Inactivo')).toBeTruthy()
      expect(fakeApi.estado.productos.find((p) => p.codigo === 'URL01')?.activo).toBe(false)
    })
  })

  describe('validaciones alineadas con la API', () => {
    const enviar = (form: ReturnType<typeof within>) =>
      fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))
    const sinPost = () =>
      expect(fakeApi.llamadas().some((l) => l.metodo === 'POST' && l.ruta === '/api/productos')).toBe(false)

    it('rechaza un código con caracteres no permitidos o demasiado largo', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      const mensaje = 'El código debe tener de 2 a 20 letras, números o guiones.'

      fireEvent.change(form.getByLabelText('Código'), { target: { value: 'AB 1_' } })
      enviar(form)
      expect(form.getByText(mensaje)).toBeTruthy()

      fireEvent.change(form.getByLabelText('Código'), { target: { value: 'A'.repeat(21) } })
      enviar(form)
      expect(form.getByText(mensaje)).toBeTruthy()
      sinPost()
    })

    it('rechaza nombre, descripción y precio fuera de rango', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      fireEvent.change(form.getByLabelText('Nombre del producto'), { target: { value: 'N'.repeat(101) } })
      fireEvent.change(form.getByLabelText('Descripción'), { target: { value: 'D'.repeat(501) } })
      fireEvent.change(form.getByLabelText('Precio (CLP)'), { target: { value: '10000001' } })
      enviar(form)

      expect(form.getByText('El nombre no puede superar los 100 caracteres.')).toBeTruthy()
      expect(form.getByText('La descripción no puede superar los 500 caracteres.')).toBeTruthy()
      expect(form.getByText('El precio no puede superar $10.000.000.')).toBeTruthy()
      sinPost()
    })

    it('acepta los valores en el límite', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Código'), { target: { value: 'A-'.repeat(10) } })
      fireEvent.change(form.getByLabelText('Precio (CLP)'), { target: { value: '10000000' } })
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      enviar(form)

      expect(await screen.findByText('Torta con imagen propia')).toBeTruthy()
    })

    it('muestra el error de categoriaId del backend bajo el campo Categoría', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      // Otro administrador eliminó la categoría mientras se llenaba el formulario.
      fakeApi.estado.categorias = fakeApi.estado.categorias.filter((c) => c.id !== 1)
      enviar(form)

      const mensaje = await form.findByText('La categoría no existe.')
      expect(mensaje.id).toBe('product-categoria-error')
    })

    it('muestra como aviso general un error del backend que no pertenece a ningún campo', async () => {
      await renderPagina()
      const fila = screen.getByText('Torta Cuadrada de Chocolate').closest('tr')!
      fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
      // Otro administrador eliminó el producto mientras se editaba.
      fakeApi.estado.productos = fakeApi.estado.productos.filter((p) => p.codigo !== 'TC001')
      fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

      const form = within(screen.getByRole('form', { name: 'Editar producto' }))
      const aviso = await form.findByText('No existe el producto TC001.')
      expect(aviso.getAttribute('role')).toBe('alert')
      expect(aviso.id).not.toBe('product-codigo-error')
    })
  })

  describe('stock', () => {
    const enviar = (form: ReturnType<typeof within>) =>
      fireEvent.click(form.getByRole('button', { name: /Agregar producto|Guardar cambios/ }))

    it('crea un producto con stock y stock crítico, y envía null si el crítico va vacío', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Stock crítico'), { target: { value: '4' } })
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      fireEvent.click(form.getByRole('button', { name: 'Agregar producto' }))
      expect(await screen.findByText('Torta con imagen propia')).toBeTruthy()
      expect(fakeApi.estado.productos.find((p) => p.codigo === 'URL01')).toMatchObject({ stock: 12, stockCritico: 4 })

      const otro = abrirFormularioCompleto()
      fireEvent.change(otro.getByLabelText('Código'), { target: { value: 'URL02' } })
      fireEvent.change(otro.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      fireEvent.click(otro.getByRole('button', { name: 'Agregar producto' }))
      await waitFor(() => expect(fakeApi.estado.productos.some((p) => p.codigo === 'URL02')).toBe(true))
      expect(fakeApi.estado.productos.find((p) => p.codigo === 'URL02')?.stockCritico).toBeNull()
    })

    it('valida el stock y el stock crítico antes de enviar', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })

      fireEvent.change(form.getByLabelText('Stock'), { target: { value: '' } })
      enviar(form)
      expect(form.getByText('El stock es obligatorio.')).toBeTruthy()

      fireEvent.change(form.getByLabelText('Stock'), { target: { value: '-1' } })
      fireEvent.change(form.getByLabelText('Stock crítico'), { target: { value: '2.5' } })
      enviar(form)
      expect(form.getByText('El stock debe ser un número entero igual o mayor que 0.')).toBeTruthy()
      expect(form.getByText('El stock crítico debe ser un número entero igual o mayor que 0.')).toBeTruthy()
      expect(form.getByText('Se mostrará una alerta cuando el stock sea igual o menor.')).toBeTruthy()
      expect(fakeApi.llamadas().some((l) => l.metodo === 'POST' && l.ruta === '/api/productos')).toBe(false)
    })

    it('muestra bajo cada campo los errores stock y stockCritico del backend', async () => {
      await renderPagina()
      const form = abrirFormularioCompleto()
      fireEvent.change(form.getByLabelText('Imagen del producto'), { target: { value: imagenSugerida() } })
      const original = fetch
      vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
        if (String(url) === '/api/productos' && init?.method === 'POST') {
          return new Response(JSON.stringify({
            status: 400, mensaje: 'Hay datos inválidos en la solicitud.', timestamp: '',
            errores: { stock: 'Stock inválido del servidor.', stockCritico: 'Crítico inválido del servidor.' },
          }), { status: 400, headers: { 'Content-Type': 'application/json' } })
        }
        return original(url, init)
      }))
      enviar(form)

      expect((await form.findByText('Stock inválido del servidor.')).id).toBe('product-stock-error')
      expect(form.getByText('Crítico inválido del servidor.').id).toBe('product-stockCritico-error')
    })

    it('la tabla muestra el stock con las etiquetas Stock bajo y Agotado', async () => {
      const [a, b, c] = fakeApi.estado.productos
      Object.assign(a, { stock: 3, stockCritico: 5 })
      Object.assign(b, { stock: 0, stockCritico: null })
      Object.assign(c, { stock: 9, stockCritico: null })
      await renderPagina()

      expect(screen.getByRole('columnheader', { name: 'Stock' })).toBeTruthy()
      const filaA = within(screen.getByText(a.nombre).closest('tr')!)
      expect(filaA.getByText('Stock bajo')).toBeTruthy()
      expect(filaA.getByText('3')).toBeTruthy()
      expect(within(screen.getByText(b.nombre).closest('tr')!).getByText('Agotado')).toBeTruthy()
      const filaC = within(screen.getByText(c.nombre).closest('tr')!)
      expect(filaC.queryByText('Stock bajo')).toBeNull()
      expect(filaC.queryByText('Agotado')).toBeNull()
    })

    it('el indicador cuenta los productos con stock bajo y el filtro los aísla', async () => {
      const [a, b] = fakeApi.estado.productos
      Object.assign(a, { stock: 3, stockCritico: 5 })
      Object.assign(b, { stock: 0, stockCritico: null })
      await renderPagina()

      const tarjeta = screen.getByText('Productos con stock bajo').closest('article')!
      expect(within(tarjeta).getByText('2')).toBeTruthy()

      fireEvent.click(screen.getByLabelText('Solo stock bajo'))

      expect(screen.getAllByRole('row')).toHaveLength(3)
      expect(screen.getByText(a.nombre)).toBeTruthy()
      expect(screen.getByText(b.nombre)).toBeTruthy()
      expect(screen.getByText('2 resultados')).toBeTruthy()
    })

    it('al editar carga el stock actual y lo guarda', async () => {
      await renderPagina()
      const fila = screen.getByText('Torta Cuadrada de Chocolate').closest('tr')!
      fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }))

      const form = within(screen.getByRole('form', { name: 'Editar producto' }))
      expect(form.getByLabelText('Stock')).toHaveProperty('value', '20')
      expect(form.getByLabelText('Stock crítico')).toHaveProperty('value', '5')
      fireEvent.change(form.getByLabelText('Stock'), { target: { value: '2' } })
      fireEvent.change(form.getByLabelText('Stock crítico'), { target: { value: '' } })
      enviar(form)

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(fakeApi.estado.productos.find((p) => p.codigo === 'TC001')).toMatchObject({ stock: 2, stockCritico: null })
    })
  })
})
