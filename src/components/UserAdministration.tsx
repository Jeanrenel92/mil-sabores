import {
  useState,
  useEffect,
  type ChangeEvent,
  type FormEvent,
} from "react";

import "../styles/admin/usuariosAdmin.css";

import {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
} from "../services/userService";

import { ApiError } from "../services/api";
import { useAuth } from "../context/useAuth";
import { ROLE_LABELS, type User, type UserInput, type UserRole } from "../types/User";
import { regiones } from "../data/regiones";
import {
  normalizarRUN,
  obtenerFechaActual,
  validarDatosUsuario,
} from "../utils/validaciones";

type FormularioAdmin = {
  run: string;
  contrasena: string;
  nombre: string;
  apellidos: string;
  correo: string;
  fechaNacimiento: string;
  direccion: string;
  region: string;
  comuna: string;
  tipoUsuario: UserRole;
};

type ErroresAdmin = Partial<Record<keyof FormularioAdmin, string>>;

const formularioInicial: FormularioAdmin = {
  run: "",
  contrasena: "",
  nombre: "",
  apellidos: "",
  correo: "",
  fechaNacimiento: "",
  direccion: "",
  region: "",
  comuna: "",
  tipoUsuario: "CLIENTE",
};

function mensajeDeError(error: unknown, porDefecto: string): string {
  return error instanceof ApiError ? error.message : porDefecto;
}

export default function UsuariosAdmin() {
  const { usuario: sesion } = useAuth();
  const [usuarios, setUsuarios] = useState<User[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [usuarioEditando, setUsuarioEditando] =
    useState<User | null>(null);

  const [formulario, setFormulario] =
    useState<FormularioAdmin>(formularioInicial);

  const [errores, setErrores] = useState<ErroresAdmin>({});
  const [mensajeGlobal, setMensajeGlobal] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    listUsers()
      .then((lista) => activo && setUsuarios(lista))
      .catch((error: unknown) =>
        activo && setMensajeGlobal(mensajeDeError(error, "No se pudieron cargar los usuarios."))
      )
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, []);

  async function recargarUsuarios() {
    setUsuarios(await listUsers());
  }

  const comunasDisponibles = formulario.region
    ? regiones[formulario.region] ?? []
    : [];

  const usuariosFiltrados = usuarios.filter((usuario) => {
    const termino = busqueda.toLowerCase().trim();

    return (
      usuario.run.toLowerCase().includes(termino) ||
      usuario.nombre.toLowerCase().includes(termino) ||
      usuario.apellidos.toLowerCase().includes(termino) ||
      usuario.correo.toLowerCase().includes(termino) ||
      usuario.rol.toLowerCase().includes(termino) ||
      ROLE_LABELS[usuario.rol].toLowerCase().includes(termino)
    );
  });

  function manejarCambio(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
      ...(name === "region" ? { comuna: "" } : {}),
    }));

    setErrores((actual) => ({
      ...actual,
      [name]: "",
      ...(name === "region" ? { comuna: "" } : {}),
    }));

    setMensajeGlobal("");
  }

  function validarFormulario(): ErroresAdmin {
    // En edición, una contraseña vacía conserva la anterior.
    return validarDatosUsuario(formulario, comunasDisponibles, {
      contrasenaOpcional: usuarioEditando !== null,
    });
  }

  function abrirCrear() {
    setUsuarioEditando(null);
    setFormulario(formularioInicial);
    setErrores({});
    setMensajeGlobal("");
    setIsFormOpen(true);
  }

  function abrirEditar(usuario: User) {
    setUsuarioEditando(usuario);

    setFormulario({
      run: usuario.run,
      contrasena: "",
      nombre: usuario.nombre,
      apellidos: usuario.apellidos,
      correo: usuario.correo,
      fechaNacimiento: usuario.fechaNacimiento ?? "",
      direccion: usuario.direccion ?? "",
      region: usuario.region ?? "",
      comuna: usuario.comuna ?? "",
      tipoUsuario: usuario.rol,
    });

    setErrores({});
    setMensajeGlobal("");
    setIsFormOpen(true);
  }

  function cerrarFormulario() {
    setIsFormOpen(false);
    setUsuarioEditando(null);
    setFormulario(formularioInicial);
    setErrores({});
  }

  async function manejarSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensajeGlobal("");

    const nuevosErrores = validarFormulario();
    setErrores(nuevosErrores);

    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    // Un administrador no puede quitarse a sí mismo el rol: perdería el acceso.
    // (El backend también lo impide; aquí se avisa antes de enviar.)
    if (
      usuarioEditando &&
      usuarioEditando.id === sesion?.id &&
      formulario.tipoUsuario !== "ADMIN"
    ) {
      setMensajeGlobal("No puedes quitarte el rol de administrador.");
      return;
    }

    const datos: UserInput = {
      run: normalizarRUN(formulario.run),
      nombre: formulario.nombre.trim(),
      apellidos: formulario.apellidos.trim(),
      correo: formulario.correo.trim(),
      contrasena: formulario.contrasena,
      fechaNacimiento: formulario.fechaNacimiento,
      direccion: formulario.direccion.trim(),
      region: formulario.region,
      comuna: formulario.comuna,
      rol: formulario.tipoUsuario,
    };

    setGuardando(true);
    try {
      if (usuarioEditando) {
        await updateUser(usuarioEditando.id, datos);
      } else {
        await createUser(datos);
      }

      await recargarUsuarios();

      setMensajeGlobal(
        usuarioEditando
          ? "Usuario actualizado correctamente."
          : "Usuario creado correctamente."
      );

      cerrarFormulario();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrores(error.errores as ErroresAdmin);
        setMensajeGlobal(
          error.status === 409 && Object.keys(error.errores).length > 0
            ? "Ya existe un usuario registrado con este RUN o correo."
            : error.message
        );
      } else {
        setMensajeGlobal("No fue posible guardar el usuario. Comprueba los datos.");
      }
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(id: number, nombre: string) {
    if (id === sesion?.id) {
      setMensajeGlobal("No puedes eliminar tu propia cuenta.");
      return;
    }

    if (
      confirm(
        `¿Seguro que deseas eliminar la cuenta de ${nombre}?`
      )
    ) {
      try {
        await deleteUser(id);
        await recargarUsuarios();
        setMensajeGlobal("Usuario eliminado correctamente.");
      } catch (error) {
        setMensajeGlobal(mensajeDeError(error, "No se pudo eliminar el usuario."));
      }
    }
  }

  return (
    <>
      <section className="usuarios-admin">
        <div className="contenedor">
          <div className="usuarios-encabezado">
            <span>ADMINISTRACIÓN</span>
            <h1>Gestión de Usuarios</h1>
            <p>
              Administra las cuentas y permisos de los usuarios.
            </p>
          </div>

          {mensajeGlobal && (
            <div className="mensaje-global" role="status">
              {mensajeGlobal}
            </div>
          )}

          <div className="usuarios-panel">
            <div className="usuarios-toolbar">
              <input
                type="search"
                id="buscarUsuario"
                placeholder="Buscar usuario..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />

              <button
                type="button"
                id="btnCrearUsuario"
                onClick={abrirCrear}
              >
                + Crear usuario
              </button>
            </div>

            {isFormOpen && (
              <div className="formulario-usuario activo">
                <div className="formulario-usuario-encabezado">
                  <div>
                    <span>ADMINISTRACIÓN</span>
                    <h2>
                      {usuarioEditando
                        ? "Editar usuario"
                        : "Crear usuario"}
                    </h2>
                    <p>
                      {usuarioEditando
                        ? "Modifica los datos de la cuenta."
                        : "Completa los datos para crear una cuenta."}
                    </p>
                  </div>

                  <button
                    type="button"
                    id="btnCerrarFormulario"
                    onClick={cerrarFormulario}
                  >
                    ✕
                  </button>
                </div>

                <form
                  id="formCrearUsuario"
                  onSubmit={manejarSubmit}
                  noValidate
                >
                  <div className="formulario-usuario-grid">
                    <div className="campo">
                      <label htmlFor="nuevoRun">RUN</label>
                      <input
                        type="text"
                        id="nuevoRun"
                        name="run"
                        value={formulario.run}
                        onChange={manejarCambio}
                        maxLength={12}
                        placeholder="Ej: 19.011.022-2"
                      />
                      {errores.run && (
                        <span className="error">
                          {errores.run}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoNombre">Nombre</label>
                      <input
                        type="text"
                        id="nuevoNombre"
                        name="nombre"
                        value={formulario.nombre}
                        onChange={manejarCambio}
                        maxLength={50}
                        placeholder="Ingresa el nombre"
                      />
                      {errores.nombre && (
                        <span className="error">
                          {errores.nombre}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoApellidos">
                        Apellidos
                      </label>
                      <input
                        type="text"
                        id="nuevoApellidos"
                        name="apellidos"
                        value={formulario.apellidos}
                        onChange={manejarCambio}
                        maxLength={100}
                        placeholder="Ingresa los apellidos"
                      />
                      {errores.apellidos && (
                        <span className="error">
                          {errores.apellidos}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoCorreo">
                        Correo electrónico
                      </label>
                      <input
                        type="email"
                        id="nuevoCorreo"
                        name="correo"
                        value={formulario.correo}
                        onChange={manejarCambio}
                        maxLength={100}
                        placeholder="ejemplo@gmail.com"
                      />
                      {errores.correo && (
                        <span className="error">
                          {errores.correo}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoContrasena">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        id="nuevoContrasena"
                        name="contrasena"
                        value={formulario.contrasena}
                        onChange={manejarCambio}
                        minLength={4}
                        maxLength={10}
                        placeholder={
                          usuarioEditando
                            ? "Vacío para conservar la actual"
                            : "4 a 10 caracteres"
                        }
                      />
                      {errores.contrasena && (
                        <span className="error">
                          {errores.contrasena}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoFecha">
                        Fecha de nacimiento
                      </label>
                      <input
                        type="date"
                        id="nuevoFecha"
                        name="fechaNacimiento"
                        value={formulario.fechaNacimiento}
                        onChange={manejarCambio}
                        max={obtenerFechaActual()}
                      />
                      {errores.fechaNacimiento && (
                        <span className="error">
                          {errores.fechaNacimiento}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoDireccion">
                        Dirección
                      </label>
                      <input
                        type="text"
                        id="nuevoDireccion"
                        name="direccion"
                        value={formulario.direccion}
                        onChange={manejarCambio}
                        maxLength={300}
                        placeholder="Ingresa la dirección"
                      />
                      {errores.direccion && (
                        <span className="error">
                          {errores.direccion}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoRegion">Región</label>
                      <select
                        id="nuevoRegion"
                        name="region"
                        value={formulario.region}
                        onChange={manejarCambio}
                      >
                        <option value="">
                          Selecciona una región
                        </option>

                        {Object.keys(regiones).map((region) => (
                          <option key={region} value={region}>
                            {region}
                          </option>
                        ))}
                      </select>

                      {errores.region && (
                        <span className="error">
                          {errores.region}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoComuna">Comuna</label>
                      <select
                        id="nuevoComuna"
                        name="comuna"
                        value={formulario.comuna}
                        onChange={manejarCambio}
                        disabled={!formulario.region}
                      >
                        <option value="">
                          Selecciona una comuna
                        </option>

                        {comunasDisponibles.map((comuna) => (
                          <option key={comuna} value={comuna}>
                            {comuna}
                          </option>
                        ))}
                      </select>

                      {errores.comuna && (
                        <span className="error">
                          {errores.comuna}
                        </span>
                      )}
                    </div>

                    <div className="campo">
                      <label htmlFor="nuevoTipo">
                        Tipo de usuario
                      </label>
                      <select
                        id="nuevoTipo"
                        name="tipoUsuario"
                        value={formulario.tipoUsuario}
                        onChange={manejarCambio}
                      >
                        <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                        <option value="VENDEDOR">{ROLE_LABELS.VENDEDOR}</option>
                        <option value="CLIENTE">{ROLE_LABELS.CLIENTE}</option>
                      </select>
                    </div>
                  </div>

                  <div className="formulario-usuario-acciones">
                    <button
                      type="submit"
                      className="btn-guardar-usuario"
                      disabled={guardando}
                    >
                      {usuarioEditando
                        ? "Guardar cambios"
                        : "Crear usuario"}
                    </button>

                    <button
                      type="button"
                      className="btn-cancelar-usuario"
                      id="btnCancelarFormulario"
                      onClick={cerrarFormulario}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="tabla-contenedor">
              <table className="tabla-usuarios">
                <thead>
                  <tr>
                    <th>RUN</th>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Tipo</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody id="listaUsuarios">
                  {usuariosFiltrados.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{ textAlign: "center" }}
                      >
                        {cargando ? "Cargando usuarios..." : "No se encontraron usuarios."}
                      </td>
                    </tr>
                  ) : (
                    usuariosFiltrados.map((usuario) => (
                      <tr key={usuario.id}>
                        <td>{usuario.run}</td>

                        <td>
                          {usuario.nombre} {usuario.apellidos}
                        </td>

                        <td>{usuario.correo}</td>

                        <td>
                          <span className={`rol-badge rol-${usuario.rol.toLowerCase()}`}>
                            {ROLE_LABELS[usuario.rol]}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            onClick={() => abrirEditar(usuario)}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="btn-eliminar"
                            onClick={() =>
                              eliminar(usuario.id, usuario.nombre)
                            }
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
