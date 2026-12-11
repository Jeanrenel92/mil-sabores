export type UserRole = "ADMIN" | "VENDEDOR" | "CLIENTE";

/** Nombre legible de cada rol, para tablas y etiquetas. */
export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrador",
  VENDEDOR: "Vendedor",
  CLIENTE: "Cliente",
};

/** Usuario tal como lo entrega la API (nunca incluye la contraseña). */
export interface User {
  id: number;
  run: string;
  nombre: string;
  apellidos: string;
  correo: string;
  fechaNacimiento: string;
  region: string;
  comuna: string;
  direccion: string;
  rol: UserRole;
  creadoEn?: string;
}

/** Datos del registro público de un cliente. */
export interface RegistroInput {
  run: string;
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
  fechaNacimiento: string;
  region: string;
  comuna: string;
  direccion: string;
}

/** Datos que un administrador envía al crear o editar un usuario. Contraseña vacía = conservar. */
export interface UserInput extends RegistroInput {
  rol: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  usuario: User;
}
