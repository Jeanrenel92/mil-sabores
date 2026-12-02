import type { AuthResponse, User } from '../types/User'

/**
 * Único punto de contacto con el backend.
 * - Agrega el access token (que vive solo en memoria) en el header Authorization.
 * - Envía la cookie HttpOnly del refresh token (credentials: 'include').
 * - Ante un 401 renueva la sesión una vez y repite la petición.
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  readonly status: number
  readonly errores: Record<string, string>

  constructor(status: number, mensaje: string, errores: Record<string, string> = {}) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
    this.errores = errores
  }
}

let accessToken: string | null = null
let renovacionEnCurso: Promise<AuthResponse | null> | null = null

interface SessionListener {
  onRenewed: (usuario: User) => void
  onExpired: () => void
}
let sessionListener: SessionListener | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

/** El AuthProvider se suscribe para enterarse cuando la sesión se renueva o expira. */
export function setSessionListener(listener: SessionListener | null): void {
  sessionListener = listener
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** false para rutas públicas de autenticación: no se intenta renovar ante un 401. */
  retryOn401?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { retryOn401 = true } = options
  let response = await enviar(path, options)

  if (response.status === 401 && retryOn401 && accessToken !== null) {
    const sesion = await renewSession()
    if (sesion) {
      response = await enviar(path, options)
    } else {
      sessionListener?.onExpired()
    }
  }

  return leerRespuesta<T>(response)
}

/**
 * Pide un access token nuevo usando la cookie de refresh. Si varias partes de la app lo
 * piden a la vez, se hace una sola llamada: el backend rota el refresh token en cada uso
 * y una segunda llamada con el token viejo cerraría la sesión por seguridad.
 */
export function renewSession(): Promise<AuthResponse | null> {
  renovacionEnCurso ??= (async () => {
    try {
      const response = await enviar('/api/auth/refresh', { method: 'POST' })
      if (!response.ok) {
        setAccessToken(null)
        return null
      }
      const sesion = (await response.json()) as AuthResponse
      setAccessToken(sesion.accessToken)
      sessionListener?.onRenewed(sesion.usuario)
      return sesion
    } catch {
      setAccessToken(null)
      return null
    } finally {
      renovacionEnCurso = null
    }
  })()
  return renovacionEnCurso
}

async function enviar(path: string, { method = 'GET', body }: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  try {
    return await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'include',
    })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa que el backend esté encendido.')
  }
}

async function leerRespuesta<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T

  const texto = await response.text()
  const datos: unknown = texto ? JSON.parse(texto) : undefined

  if (!response.ok) {
    const error = (datos ?? {}) as { mensaje?: string; errores?: Record<string, string> }
    throw new ApiError(
      response.status,
      error.mensaje ?? `Error ${response.status} al comunicarse con el servidor.`,
      error.errores ?? {},
    )
  }

  return datos as T
}
