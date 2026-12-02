import type { User, UserInput } from "../types/User";
import { apiRequest } from "./api";

export function listUsers(): Promise<User[]> {
  return apiRequest<User[]>("/api/usuarios");
}

export function createUser(datos: UserInput): Promise<User> {
  return apiRequest<User>("/api/usuarios", { method: "POST", body: datos });
}

/** Una contraseña vacía conserva la actual. */
export function updateUser(id: number, datos: UserInput): Promise<User> {
  return apiRequest<User>(`/api/usuarios/${id}`, { method: "PUT", body: datos });
}

export function deleteUser(id: number): Promise<void> {
  return apiRequest<void>(`/api/usuarios/${id}`, { method: "DELETE" });
}
