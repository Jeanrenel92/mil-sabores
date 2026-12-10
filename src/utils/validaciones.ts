export const dominiosPermitidos = ['@duoc.cl', '@profesor.duoc.cl', '@gmail.com']

export const MENSAJE_DOMINIO =
  'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.'

export const CONTRASENA_MIN = 4
export const CONTRASENA_MAX = 10

/** Reglas de los productos; las mismas que valida el backend. */
export const PRODUCTO_CODIGO_REGEX = /^[A-Za-z0-9-]{2,20}$/
export const PRODUCTO_NOMBRE_MAX = 100
export const PRODUCTO_DESCRIPCION_MAX = 500
export const PRODUCTO_PRECIO_MAX = 10_000_000
export const PRODUCTO_IMAGEN_MAX = 500
export const URL_IMAGEN_REGEX = /^https?:\/\/\S+$/

export function correoValido(correo: string): boolean {
  const correoMinuscula = correo.trim().toLowerCase()
  return dominiosPermitidos.some((dominio) => correoMinuscula.endsWith(dominio))
}

export function obtenerFechaActual(): string {
  const fecha = new Date()
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

/** Quita puntos, guion y espacios: "19.011.022-k" → "19011022K". */
export function normalizarRUN(run: string): string {
  return run.replace(/[.\-\s]/g, '').toUpperCase()
}

/** Comprueba el dígito verificador (módulo 11) de un RUN chileno. */
export function validarRUN(runOriginal: string): boolean {
  const run = normalizarRUN(runOriginal)
  if (!/^\d+[0-9K]$/.test(run)) return false

  const cuerpo = run.slice(0, -1)
  const digitoIngresado = run.slice(-1)

  let suma = 0
  let multiplicador = 2
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1
  }

  const resultado = 11 - (suma % 11)
  const digitoEsperado =
    resultado === 11 ? '0' : resultado === 10 ? 'K' : String(resultado)

  return digitoIngresado === digitoEsperado
}

/** Devuelve el mensaje de error de la contraseña o "" si es válida. */
export function validarContrasena(contrasena: string): string {
  if (!contrasena) return 'La contraseña es obligatoria.'
  if (contrasena !== contrasena.trim()) {
    return 'La contraseña no puede empezar ni terminar con espacios.'
  }
  if (contrasena.length < CONTRASENA_MIN || contrasena.length > CONTRASENA_MAX) {
    return `La contraseña debe tener entre ${CONTRASENA_MIN} y ${CONTRASENA_MAX} caracteres.`
  }
  return ''
}

export interface DatosUsuario {
  run: string
  contrasena: string
  nombre: string
  apellidos: string
  correo: string
  fechaNacimiento: string
  direccion: string
  region: string
  comuna: string
}

export type ErroresUsuario = Partial<Record<keyof DatosUsuario, string>>

/**
 * Reglas comunes para el registro de clientes y la administración de usuarios.
 * Con `contrasenaOpcional`, una contraseña vacía se acepta (conserva la anterior).
 */
export function validarDatosUsuario(
  datos: DatosUsuario,
  comunasDisponibles: string[],
  { contrasenaOpcional = false }: { contrasenaOpcional?: boolean } = {},
): ErroresUsuario {
  const errores: ErroresUsuario = {}

  const run = normalizarRUN(datos.run)
  const nombre = datos.nombre.trim()
  const apellidos = datos.apellidos.trim()
  const correo = datos.correo.trim()
  const direccion = datos.direccion.trim()

  if (!run) {
    errores.run = 'El RUN es obligatorio.'
  } else if (run.length < 7 || run.length > 9) {
    errores.run = 'El RUN debe tener entre 7 y 9 caracteres.'
  } else if (!/^\d+[0-9K]$/.test(run)) {
    errores.run = 'El RUN debe contener solo números y K.'
  } else if (!validarRUN(run)) {
    errores.run = 'El RUN no es válido.'
  }

  if (!nombre) {
    errores.nombre = 'El nombre es obligatorio.'
  } else if (nombre.length > 50) {
    errores.nombre = 'El nombre no puede superar los 50 caracteres.'
  }

  if (!apellidos) {
    errores.apellidos = 'Los apellidos son obligatorios.'
  } else if (apellidos.length > 100) {
    errores.apellidos = 'Los apellidos no pueden superar los 100 caracteres.'
  }

  if (!correo) {
    errores.correo = 'El correo es obligatorio.'
  } else if (correo.length > 100) {
    errores.correo = 'El correo no puede superar los 100 caracteres.'
  } else if (!correoValido(correo)) {
    errores.correo = MENSAJE_DOMINIO
  }

  if (!contrasenaOpcional || datos.contrasena) {
    const errorContrasena = validarContrasena(datos.contrasena)
    if (errorContrasena) errores.contrasena = errorContrasena
  }

  if (!datos.fechaNacimiento) {
    errores.fechaNacimiento = 'La fecha de nacimiento es obligatoria.'
  } else if (datos.fechaNacimiento > obtenerFechaActual()) {
    errores.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.'
  }

  if (!datos.region) {
    errores.region = 'Debes seleccionar una región.'
  }

  if (!datos.comuna) {
    errores.comuna = 'Debes seleccionar una comuna.'
  } else if (!comunasDisponibles.includes(datos.comuna)) {
    errores.comuna = 'La comuna no corresponde a la región seleccionada.'
  }

  if (!direccion) {
    errores.direccion = 'La dirección es obligatoria.'
  } else if (direccion.length > 300) {
    errores.direccion = 'La dirección no puede superar los 300 caracteres.'
  }

  return errores
}
