/**
 * Lee y parsea un valor JSON de localStorage. Si el contenido está corrupto,
 * lo registra en consola y devuelve `null` en vez de romper la página.
 */
export function leerJSON(clave: string): unknown {
  const data = localStorage.getItem(clave)
  if (data === null) return null

  try {
    return JSON.parse(data) as unknown
  } catch (error) {
    console.error(`El contenido guardado en "${clave}" no es JSON válido.`, error)
    return null
  }
}
