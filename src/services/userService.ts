import type { User } from "../types/User";
import { leerJSON } from "../utils/storage";

const STORAGE_KEY = "milSabores_usuarios";

/**
 * Cuenta administradora inicial. Sin ella nadie podría entrar al panel
 * /admin la primera vez, porque las rutas de administración están protegidas.
 * Cambia la contraseña desde "Usuarios" después del primer ingreso.
 */
export const ADMIN_POR_DEFECTO: User = {
  id: "admin-por-defecto",
  run: "111111111",
  nombre: "Administrador",
  apellidos: "Mil Sabores",
  correo: "admin@duoc.cl",
  contrasena: "admin123",
  fechaNacimiento: "1990-01-01",
  region: "Región Metropolitana de Santiago",
  comuna: "Santiago",
  direccion: "Santiago, Chile",
  tipoUsuario: "admin",
};

// Obtener todos los usuarios
export function getUsers(): User[] {
  const data = leerJSON(STORAGE_KEY);

  if (!Array.isArray(data)) {
    saveUsers([ADMIN_POR_DEFECTO]);
    return [ADMIN_POR_DEFECTO];
  }

  return data as User[];
}

// Guardar usuarios
function saveUsers(users: User[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

// Buscar usuario por correo
export function getUserByEmail(correo: string): User | undefined {
  const correoBuscado = correo.trim().toLowerCase();
  return getUsers().find((user) => user.correo.toLowerCase() === correoBuscado);
}

// Buscar usuario por id
export function getUserById(id: string): User | undefined {
  return getUsers().find((user) => user.id === id);
}

// Registrar usuario
export function registerUser(user: User): User {
  const users = getUsers();

  const existingUser = users.find(
    (u) => u.correo.toLowerCase() === user.correo.toLowerCase()
  );

  if (existingUser) {
    throw new Error("El correo ya está registrado");
  }

  users.push(user);
  saveUsers(users);

  return user;
}

// Actualizar usuario
export function updateUser(updatedUser: User): void {
  const updatedUsers = getUsers().map((user) =>
    user.id === updatedUser.id ? updatedUser : user
  );

  saveUsers(updatedUsers);
}

// Eliminar usuario
export function deleteUser(id: string): void {
  saveUsers(getUsers().filter((user) => user.id !== id));
}
