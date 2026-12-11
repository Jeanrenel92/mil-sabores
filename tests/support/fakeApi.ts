import { vi } from 'vitest'
import { setAccessToken } from '../../src/services/api'
import { initialProducts, productCategories } from './catalogoInicial'

/**
 * Backend falso en memoria para los tests del frontend.
 * Imita las rutas, códigos HTTP y formato de error de la API Spring Boot
 * (incluida la cookie de refresh, simulada con `sesionCookie`).
 */

type Rol = 'ADMIN' | 'VENDEDOR' | 'CLIENTE'

export interface UsuarioFake {
  id: number
  run: string
  nombre: string
  apellidos: string
  correo: string
  contrasena: string
  fechaNacimiento: string
  region: string
  comuna: string
  direccion: string
  rol: Rol
}

interface ProductoFake {
  codigo: string
  nombre: string
  descripcion: string
  precio: number
  imagenUrl: string
  activo: boolean
  categoriaId: number
  stock: number
  stockCritico: number | null
}

interface PedidoFake {
  id: number
  usuarioId: number
  fecha: string
  estado: 'PENDIENTE' | 'PAGADO' | 'ENTREGADO' | 'CANCELADO'
  subtotal: number
  descuento: number
  total: number
  detalles: { codigo: string; nombre: string; cantidad: number; precioUnitario: number; subtotal: number }[]
}

export const VENDEDOR = { correo: 'vendedor@duoc.cl', contrasena: 'vende123' }
export const ADMIN = { correo: 'admin@duoc.cl', contrasena: 'admin123' }

const estado = {
  categorias: [] as { id: number; nombre: string }[],
  productos: [] as ProductoFake[],
  usuarios: [] as UsuarioFake[],
  pedidos: [] as PedidoFake[],
  tokens: new Map<string, number>(),
  sesionCookie: null as number | null,
  secuencia: 1,
}

export const fakeApi = {
  estado,

  /** Datos iniciales iguales a los del backend real y `fetch` reemplazado. */
  instalar() {
    estado.categorias = productCategories.map((nombre, i) => ({ id: i + 1, nombre }))
    estado.productos = initialProducts.map((p) => ({
      codigo: p.codigo,
      nombre: p.nombre,
      descripcion: p.descripcion,
      precio: p.precio,
      imagenUrl: p.imagen,
      activo: true,
      categoriaId: productCategories.indexOf(p.categoria) + 1,
      stock: 20,
      stockCritico: 5,
    }))
    estado.usuarios = [{
      id: 1, run: '111111111', nombre: 'Administrador', apellidos: 'Mil Sabores', correo: ADMIN.correo,
      contrasena: ADMIN.contrasena, fechaNacimiento: '1990-01-01', region: 'Región Metropolitana de Santiago',
      comuna: 'Santiago', direccion: 'Santiago, Chile', rol: 'ADMIN',
    }]
    estado.pedidos = []
    estado.tokens = new Map()
    estado.sesionCookie = null
    estado.secuencia = 100
    setAccessToken(null)
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(responder))
  },

  /** Simula una cookie de refresh vigente: al montar la app, la sesión se recupera. */
  conSesion(correo: string) {
    const u = estado.usuarios.find((x) => x.correo === correo)
    if (!u) throw new Error(`No existe ${correo}`)
    estado.sesionCookie = u.id
  },

  agregarCliente(datos: Partial<UsuarioFake> = {}): UsuarioFake {
    const u: UsuarioFake = {
      id: estado.secuencia++, run: '190110222', nombre: 'Ana', apellidos: 'Pérez', correo: 'ana@gmail.com',
      contrasena: 'clave1', fechaNacimiento: '2000-05-10', region: 'Región Metropolitana de Santiago',
      comuna: 'Santiago', direccion: 'Av. Siempre Viva 123', rol: 'CLIENTE', ...datos,
    }
    estado.usuarios.push(u)
    return u
  },

  agregarVendedor(datos: Partial<UsuarioFake> = {}): UsuarioFake {
    return fakeApi.agregarCliente({
      run: '222222222', nombre: 'Vera', apellidos: 'Vendedora', correo: VENDEDOR.correo,
      contrasena: VENDEDOR.contrasena, rol: 'VENDEDOR', ...datos,
    })
  },

  llamadas(): { metodo: string; ruta: string }[] {
    return vi.mocked(fetch).mock.calls.map(([url, init]) => ({
      metodo: (init?.method ?? 'GET').toUpperCase(),
      ruta: String(url),
    }))
  },
}

// ---------------------------------------------------------------------------

function json(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function error(status: number, mensaje: string, errores: Record<string, string> = {}) {
  return json(status, { status, mensaje, errores, timestamp: new Date().toISOString() })
}

/** Igual que la API real: la contraseña nunca sale en una respuesta. */
function sinContrasena(usuario: UsuarioFake) {
  const resto: Partial<UsuarioFake> = { ...usuario }
  delete resto.contrasena
  return resto
}

function productoApi(p: ProductoFake) {
  const categoria = estado.categorias.find((c) => c.id === p.categoriaId)!
  return { codigo: p.codigo, nombre: p.nombre, descripcion: p.descripcion, precio: p.precio,
    imagenUrl: p.imagenUrl, activo: p.activo, categoria,
    stock: p.stock, stockCritico: p.stockCritico, stockBajo: p.stockCritico !== null && p.stock <= p.stockCritico }
}

function pedidoApi(p: PedidoFake) {
  const u = estado.usuarios.find((x) => x.id === p.usuarioId)!
  return { ...p, usuarioId: undefined, cliente: { id: u.id, nombre: `${u.nombre} ${u.apellidos}`, correo: u.correo } }
}

function emitirSesion(u: UsuarioFake) {
  const token = `token-${u.id}-${estado.secuencia++}`
  estado.tokens.set(token, u.id)
  estado.sesionCookie = u.id
  return json(200, { accessToken: token, tokenType: 'Bearer', expiresIn: 900, usuario: sinContrasena(u) })
}

async function responder(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = new URL(String(input), 'http://localhost')
  const ruta = url.pathname
  const metodo = (init.method ?? 'GET').toUpperCase()
  const body = init.body ? JSON.parse(String(init.body)) : undefined
  const auth = new Headers(init.headers).get('Authorization')
  const actorId = auth ? estado.tokens.get(auth.replace('Bearer ', '')) : undefined
  const actor = estado.usuarios.find((u) => u.id === actorId)

  const requiereSesion = () => (actor ? null : error(401, 'Debes iniciar sesión o tu sesión expiró.'))
  const requiereAdmin = () =>
    requiereSesion() ?? (actor!.rol === 'ADMIN' ? null : error(403, 'No tienes permisos para realizar esta acción.'))

  // El vendedor solo consulta: productos (incluidos inactivos) y pedidos.
  const requiereStaff = () =>
    requiereSesion() ?? (actor!.rol !== 'CLIENTE' ? null : error(403, 'No tienes permisos para realizar esta acción.'))

  // --- Autenticación -------------------------------------------------------
  if (ruta === '/api/auth/login' && metodo === 'POST') {
    const u = estado.usuarios.find((x) => x.correo === String(body.correo).toLowerCase())
    if (!u || u.contrasena !== body.contrasena) return error(401, 'Correo o contraseña incorrectos.')
    return emitirSesion(u)
  }
  if (ruta === '/api/auth/refresh' && metodo === 'POST') {
    const u = estado.usuarios.find((x) => x.id === estado.sesionCookie)
    return u ? emitirSesion(u) : error(401, 'No hay una sesión activa.')
  }
  if (ruta === '/api/auth/logout' && metodo === 'POST') {
    estado.sesionCookie = null
    return json(204)
  }
  if (ruta === '/api/auth/register' && metodo === 'POST') {
    if (estado.usuarios.some((u) => u.correo === String(body.correo).toLowerCase())) {
      return error(409, 'Ya existe un usuario registrado con este correo.', { correo: 'Ya existe un usuario registrado con este correo.' })
    }
    if (estado.usuarios.some((u) => u.run === body.run)) {
      return error(409, 'Ya existe un usuario registrado con este RUN.', { run: 'Ya existe un usuario registrado con este RUN.' })
    }
    const u: UsuarioFake = { ...body, id: estado.secuencia++, correo: String(body.correo).toLowerCase(), rol: 'CLIENTE' }
    estado.usuarios.push(u)
    return json(201, sinContrasena(u))
  }

  // --- Categorías y productos ---------------------------------------------
  if (ruta === '/api/categorias' && metodo === 'GET') return json(200, estado.categorias)

  const nombreInvalido = (nombre: unknown) => {
    const limpio = typeof nombre === 'string' ? nombre.trim() : ''
    if (limpio === '') return error(400, 'Hay datos inválidos en la solicitud.', { nombre: 'El nombre es obligatorio.' })
    if (limpio.length > 60) {
      return error(400, 'Hay datos inválidos en la solicitud.', { nombre: 'El nombre no puede superar los 60 caracteres.' })
    }
    return null
  }
  const stockInvalido = (body: { stock?: unknown; stockCritico?: unknown }) => {
    const errores: Record<string, string> = {}
    if (!Number.isInteger(body.stock) || (body.stock as number) < 0) errores.stock = 'El stock debe ser un entero igual o mayor que 0.'
    if (body.stockCritico != null && (!Number.isInteger(body.stockCritico) || (body.stockCritico as number) < 0)) {
      errores.stockCritico = 'El stock crítico debe ser un entero igual o mayor que 0.'
    }
    return Object.keys(errores).length ? error(400, 'Hay datos inválidos en la solicitud.', errores) : null
  }
  const nombreRepetido = (nombre: string, exceptoId?: number) =>
    estado.categorias.some((c) => c.id !== exceptoId && c.nombre.toLowerCase() === nombre.trim().toLowerCase())

  if (ruta === '/api/categorias' && metodo === 'POST') {
    const rechazo = requiereAdmin() ?? nombreInvalido(body.nombre)
    if (rechazo) return rechazo
    if (nombreRepetido(body.nombre)) return error(409, 'Ya existe una categoría con ese nombre.')
    const nueva = { id: estado.secuencia++, nombre: String(body.nombre).trim() }
    estado.categorias.push(nueva)
    return json(201, nueva)
  }
  const categoriaMatch = ruta.match(/^\/api\/categorias\/(\d+)$/)
  if (categoriaMatch) {
    const rechazo = requiereAdmin()
    if (rechazo) return rechazo
    const id = Number(categoriaMatch[1])
    const categoria = estado.categorias.find((c) => c.id === id)
    if (!categoria) return error(404, `No existe la categoría ${id}.`)
    if (metodo === 'PUT') {
      const invalido = nombreInvalido(body.nombre)
      if (invalido) return invalido
      if (nombreRepetido(body.nombre, id)) return error(409, 'Ya existe una categoría con ese nombre.')
      categoria.nombre = String(body.nombre).trim()
      return json(200, categoria)
    }
    if (metodo === 'DELETE') {
      if (estado.productos.some((p) => p.categoriaId === id)) {
        return error(409, 'No se puede eliminar una categoría que tiene productos.')
      }
      estado.categorias = estado.categorias.filter((c) => c.id !== id)
      return json(204)
    }
  }

  if (ruta === '/api/productos' && metodo === 'GET') {
    const incluirInactivos = url.searchParams.get('incluirInactivos') === 'true'
    if (incluirInactivos) {
      const rechazo = requiereStaff()
      if (rechazo) return rechazo
    }
    return json(200, estado.productos.filter((p) => incluirInactivos || p.activo).map(productoApi))
  }
  if (ruta === '/api/productos' && metodo === 'POST') {
    const rechazo = requiereAdmin()
    if (rechazo) return rechazo
    if (estado.productos.some((p) => p.codigo === body.codigo)) {
      return error(409, 'Ya existe un producto con ese código.', { codigo: 'Ya existe un producto con ese código.' })
    }
    if (!estado.categorias.some((c) => c.id === body.categoriaId)) {
      return error(400, 'Hay datos inválidos en la solicitud.', { categoriaId: 'La categoría no existe.' })
    }
    const invalido = stockInvalido(body)
    if (invalido) return invalido
    const nuevo: ProductoFake = { ...body, activo: body.activo ?? true, stockCritico: body.stockCritico ?? null }
    estado.productos.push(nuevo)
    return json(201, productoApi(nuevo))
  }
  const productoMatch = ruta.match(/^\/api\/productos\/([^/]+)$/)
  if (productoMatch) {
    const codigo = decodeURIComponent(productoMatch[1])
    const producto = estado.productos.find((p) => p.codigo === codigo)
    if (metodo !== 'GET') {
      const rechazo = requiereAdmin()
      if (rechazo) return rechazo
    }
    if (!producto) return error(404, `No existe el producto ${codigo}.`)
    if (metodo === 'PUT') {
      const invalido = stockInvalido(body)
      if (invalido) return invalido
      Object.assign(producto, { ...body, codigo, stockCritico: body.stockCritico ?? null })
      return json(200, productoApi(producto))
    }
    if (metodo === 'DELETE') {
      if (estado.pedidos.some((p) => p.detalles.some((d) => d.codigo === codigo))) {
        producto.activo = false
        return json(200, productoApi(producto))
      }
      estado.productos = estado.productos.filter((p) => p.codigo !== codigo)
      return json(204)
    }
    return json(200, productoApi(producto))
  }

  // --- Usuarios ------------------------------------------------------------
  if (ruta === '/api/usuarios') {
    const rechazo = requiereAdmin()
    if (rechazo) return rechazo
    if (metodo === 'GET') return json(200, estado.usuarios.map(sinContrasena))
    if (metodo === 'POST') {
      if (estado.usuarios.some((u) => u.correo === body.correo || u.run === body.run)) {
        return error(409, 'Ya existe un usuario registrado con este correo.', { correo: 'Ya existe un usuario registrado con este correo.' })
      }
      const u: UsuarioFake = { ...body, id: estado.secuencia++ }
      estado.usuarios.push(u)
      return json(201, sinContrasena(u))
    }
  }
  const usuarioMatch = ruta.match(/^\/api\/usuarios\/(\d+)$/)
  if (usuarioMatch) {
    const rechazo = requiereAdmin()
    if (rechazo) return rechazo
    const id = Number(usuarioMatch[1])
    const u = estado.usuarios.find((x) => x.id === id)
    if (!u) return error(404, `No existe el usuario ${id}.`)
    if (metodo === 'PUT') {
      if (id === actor!.id && body.rol !== 'ADMIN') return error(409, 'No puedes quitarte el rol de administrador.')
      Object.assign(u, { ...body, contrasena: body.contrasena || u.contrasena })
      return json(200, sinContrasena(u))
    }
    if (metodo === 'DELETE') {
      if (id === actor!.id) return error(409, 'No puedes eliminar tu propia cuenta.')
      estado.usuarios = estado.usuarios.filter((x) => x.id !== id)
      return json(204)
    }
  }

  // --- Pedidos -------------------------------------------------------------
  if (ruta === '/api/pedidos' && metodo === 'POST') {
    const rechazo = requiereSesion()
    if (rechazo) return rechazo
    const detalles = []
    for (const item of body.items as { codigo: string; cantidad: number }[]) {
      const p = estado.productos.find((x) => x.codigo === item.codigo && x.activo)
      if (!p) return error(400, 'Hay datos inválidos en la solicitud.', { items: `El producto ${item.codigo} no existe o no está disponible.` })
      if (item.cantidad > p.stock) {
        return error(400, 'Hay datos inválidos en la solicitud.', { items: `No hay stock suficiente de ${p.nombre} (disponible: ${p.stock}).` })
      }
      detalles.push({ codigo: p.codigo, nombre: p.nombre, cantidad: item.cantidad, precioUnitario: p.precio, subtotal: p.precio * item.cantidad })
    }
    const subtotal = detalles.reduce((t, d) => t + d.subtotal, 0)
    const primero = !estado.pedidos.some((x) => x.usuarioId === actor!.id && x.estado !== 'CANCELADO')
    const descuento = primero ? Math.round(subtotal * 0.1) : 0
    const pedido: PedidoFake = {
      id: estado.secuencia++, usuarioId: actor!.id, fecha: new Date().toISOString(), estado: 'PENDIENTE',
      subtotal, descuento, total: subtotal - descuento, detalles,
    }
    for (const d of detalles) estado.productos.find((x) => x.codigo === d.codigo)!.stock -= d.cantidad
    estado.pedidos.push(pedido)
    return json(201, pedidoApi(pedido))
  }
  if (ruta === '/api/pedidos/mios' && metodo === 'GET') {
    const rechazo = requiereSesion()
    if (rechazo) return rechazo
    return json(200, estado.pedidos.filter((p) => p.usuarioId === actor!.id).map(pedidoApi))
  }
  if (ruta === '/api/pedidos' && metodo === 'GET') {
    const rechazo = requiereStaff()
    if (rechazo) return rechazo
    const filtro = url.searchParams.get('estado')
    return json(200, estado.pedidos.filter((p) => !filtro || p.estado === filtro).map(pedidoApi))
  }
  const estadoMatch = ruta.match(/^\/api\/pedidos\/(\d+)\/estado$/)
  if (estadoMatch && metodo === 'PATCH') {
    const rechazo = requiereAdmin()
    if (rechazo) return rechazo
    const pedido = estado.pedidos.find((p) => p.id === Number(estadoMatch[1]))
    if (!pedido) return error(404, 'No existe el pedido.')
    const permitidos: Record<string, string[]> = { PENDIENTE: ['PAGADO', 'CANCELADO'], PAGADO: ['ENTREGADO'] }
    if (!(permitidos[pedido.estado] ?? []).includes(body.estado)) {
      return error(400, `No se puede pasar un pedido de ${pedido.estado} a ${body.estado}.`)
    }
    if (body.estado === 'CANCELADO') {
      for (const d of pedido.detalles) {
        const producto = estado.productos.find((x) => x.codigo === d.codigo)
        if (producto) producto.stock += d.cantidad
      }
    }
    pedido.estado = body.estado
    return json(200, pedidoApi(pedido))
  }

  return error(404, `Ruta no simulada: ${metodo} ${ruta}`)
}
