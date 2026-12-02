import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import "../styles/client/registro.css";

import { ApiError } from "../services/api";
import { register } from "../services/authService";
import { regiones } from "../data/regiones";
import {
  normalizarRUN,
  obtenerFechaActual,
  validarDatosUsuario,
  type DatosUsuario,
  type ErroresUsuario,
} from "../utils/validaciones";

const formularioInicial: DatosUsuario = {
  run: "",
  contrasena: "",
  nombre: "",
  apellidos: "",
  correo: "",
  fechaNacimiento: "",
  direccion: "",
  region: "",
  comuna: "",
};

export default function Registro() {
  const [formulario, setFormulario] = useState<DatosUsuario>(formularioInicial);
  const [errores, setErrores] = useState<ErroresUsuario>({});
  const [mensajeRegistro, setMensajeRegistro] = useState("");
  const [registroExitoso, setRegistroExitoso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const comunasDisponibles = formulario.region
    ? regiones[formulario.region] ?? []
    : [];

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

    setMensajeRegistro("");
    setRegistroExitoso(false);
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMensajeRegistro("");
    setRegistroExitoso(false);

    // Validación en el navegador para avisar rápido; el backend vuelve a validar todo.
    const nuevosErrores = validarDatosUsuario(formulario, comunasDisponibles);
    setErrores(nuevosErrores);

    if (Object.keys(nuevosErrores).length > 0) return;

    setEnviando(true);
    try {
      await register({
        run: normalizarRUN(formulario.run),
        nombre: formulario.nombre.trim(),
        apellidos: formulario.apellidos.trim(),
        correo: formulario.correo.trim(),
        contrasena: formulario.contrasena,
        fechaNacimiento: formulario.fechaNacimiento,
        direccion: formulario.direccion.trim(),
        region: formulario.region,
        comuna: formulario.comuna,
      });
      setFormulario(formularioInicial);
      setRegistroExitoso(true);
      setMensajeRegistro("¡Cuenta creada exitosamente!");
    } catch (error) {
      if (error instanceof ApiError) {
        // 409 = RUN o correo ya registrados; 400 = errores por campo.
        setErrores(error.errores as ErroresUsuario);
        setMensajeRegistro(
          error.status === 409
            ? "Ya existe una cuenta registrada con este RUN o correo."
            : error.message
        );
      } else {
        setMensajeRegistro("Error al registrar el usuario.");
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="registro-container">
      <section className="registro-card">
        <h1>Crear cuenta</h1>
        <p>Regístrate en Pastelería 1000 Sabores</p>

        {mensajeRegistro && (
          <div className="mensaje-global" role="status">
            {mensajeRegistro}
            {registroExitoso && (
              <>
                {" "}
                <Link to="/login">Inicia sesión</Link>
              </>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="campo">
            <label htmlFor="run">RUN</label>
            <input
              type="text"
              id="run"
              name="run"
              value={formulario.run}
              onChange={manejarCambio}
              maxLength={12}
              placeholder="Ej: 19.011.022-2"
            />
            {errores.run && <span className="error">{errores.run}</span>}
          </div>

          <div className="campo">
            <label htmlFor="nombre">Nombre</label>
            <input
              type="text"
              id="nombre"
              name="nombre"
              value={formulario.nombre}
              onChange={manejarCambio}
              maxLength={50}
              placeholder="Tu nombre"
            />
            {errores.nombre && <span className="error">{errores.nombre}</span>}
          </div>

          <div className="campo">
            <label htmlFor="apellidos">Apellidos</label>
            <input
              type="text"
              id="apellidos"
              name="apellidos"
              value={formulario.apellidos}
              onChange={manejarCambio}
              maxLength={100}
              placeholder="Tus apellidos"
            />
            {errores.apellidos && (
              <span className="error">{errores.apellidos}</span>
            )}
          </div>

          <div className="campo">
            <label htmlFor="correo">Correo electrónico</label>
            <input
              type="email"
              id="correo"
              name="correo"
              value={formulario.correo}
              onChange={manejarCambio}
              maxLength={100}
              placeholder="ejemplo@gmail.com"
            />
            {errores.correo && <span className="error">{errores.correo}</span>}
          </div>

          <div className="campo">
            <label htmlFor="contrasena">Contraseña</label>
            <input
              type="password"
              id="contrasena"
              name="contrasena"
              value={formulario.contrasena}
              onChange={manejarCambio}
              maxLength={10}
              placeholder="Entre 4 y 10 caracteres"
            />
            {errores.contrasena && (
              <span className="error">{errores.contrasena}</span>
            )}
          </div>

          <div className="campo">
            <label htmlFor="fechaNacimiento">Fecha de nacimiento</label>
            <input
              type="date"
              id="fechaNacimiento"
              name="fechaNacimiento"
              value={formulario.fechaNacimiento}
              onChange={manejarCambio}
              max={obtenerFechaActual()}
            />
            {errores.fechaNacimiento && (
              <span className="error">{errores.fechaNacimiento}</span>
            )}
          </div>

          <div className="campo">
            <label htmlFor="region">Región</label>
            <select
              id="region"
              name="region"
              value={formulario.region}
              onChange={manejarCambio}
            >
              <option value="">Selecciona una región</option>
              {Object.keys(regiones).map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
            {errores.region && <span className="error">{errores.region}</span>}
          </div>

          <div className="campo">
            <label htmlFor="comuna">Comuna</label>
            <select
              id="comuna"
              name="comuna"
              value={formulario.comuna}
              onChange={manejarCambio}
              disabled={!formulario.region}
            >
              <option value="">Selecciona una comuna</option>
              {comunasDisponibles.map((comuna) => (
                <option key={comuna} value={comuna}>
                  {comuna}
                </option>
              ))}
            </select>
            {errores.comuna && <span className="error">{errores.comuna}</span>}
          </div>

          <div className="campo">
            <label htmlFor="direccion">Dirección</label>
            <input
              type="text"
              id="direccion"
              name="direccion"
              value={formulario.direccion}
              onChange={manejarCambio}
              maxLength={300}
              placeholder="Calle, número, depto."
            />
            {errores.direccion && (
              <span className="error">{errores.direccion}</span>
            )}
          </div>

          <button type="submit" disabled={enviando}>
            Registrarse
          </button>
        </form>
      </section>
    </div>
  );
}
