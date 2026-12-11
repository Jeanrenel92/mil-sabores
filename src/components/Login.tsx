import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_BASE_PATH, adminHomePath } from "../data/adminConfig";
import { useAuth } from "../context/useAuth";
import { ApiError } from "../services/api";
import {
  correoValido,
  MENSAJE_DOMINIO,
  validarContrasena,
} from "../utils/validaciones";
import "../styles/client/login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const destinoSolicitado = (location.state as { from?: string } | null)?.from;

  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");

  const [errorCorreo, setErrorCorreo] = useState("");
  const [errorContrasena, setErrorContrasena] = useState("");
  const [mensajeLogin, setMensajeLogin] = useState("");
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorCorreo("");
    setErrorContrasena("");
    setMensajeLogin("");

    const correoIngresado = correo.trim();
    let valido = true;

    // 1. Validar correo
    if (correoIngresado === "") {
      setErrorCorreo("El correo es obligatorio.");
      valido = false;
    } else if (correoIngresado.length > 100) {
      setErrorCorreo("El correo no puede superar los 100 caracteres.");
      valido = false;
    } else if (!correoValido(correoIngresado)) {
      setErrorCorreo(MENSAJE_DOMINIO);
      valido = false;
    }

    // 2. Validar contraseña (mismas reglas que el registro, sin recortar espacios)
    const errorClave = validarContrasena(contrasena);
    if (errorClave) {
      setErrorContrasena(errorClave);
      valido = false;
    }

    if (!valido) return;

    // 3. El backend comprueba las credenciales y abre la sesión
    setEnviando(true);
    try {
      const usuario = await login(correoIngresado, contrasena);

      // 4. Redirigir: a la página que pidió (si su rol la permite) o según el rol
      const esPersonal = usuario.rol === "ADMIN" || usuario.rol === "VENDEDOR";
      const puedeIrAlDestino =
        destinoSolicitado && (esPersonal || !destinoSolicitado.startsWith(ADMIN_BASE_PATH));
      const destino = puedeIrAlDestino
        ? destinoSolicitado
        : esPersonal
          ? usuario.rol === "VENDEDOR"
            ? adminHomePath(usuario.rol)
            : ADMIN_BASE_PATH
          : "/";
      navigate(destino, { replace: true });
    } catch (error) {
      setMensajeLogin(
        error instanceof ApiError ? error.message : "No se pudo iniciar sesión."
      );
      setEnviando(false);
    }
  };

  return (
    <div className="login-container">
      <section className="login-card">
        <h1>Iniciar sesión</h1>

        <p>Ingresa a tu cuenta de Pastelería 1000 Sabores</p>

        <form id="loginForm" onSubmit={handleSubmit} noValidate>
          <div className="campo">
            <label htmlFor="correo">Correo electrónico</label>

            <input
              type="email"
              id="correo"
              name="correo"
              maxLength={100}
              placeholder="ejemplo@gmail.com"
              value={correo}
              onChange={(event) => setCorreo(event.target.value)}
            />

            <span className="error" id="errorCorreo">
              {errorCorreo}
            </span>
          </div>

          <div className="campo">
            <label htmlFor="contrasena">Contraseña</label>

            <input
              type="password"
              id="contrasena"
              name="contrasena"
              minLength={4}
              maxLength={10}
              placeholder="Ingresa tu contraseña"
              value={contrasena}
              onChange={(event) => setContrasena(event.target.value)}
            />

            <span className="error" id="errorContrasena">
              {errorContrasena}
            </span>
          </div>

          <span className="error mensaje-login" id="mensajeLogin" role="alert">
            {mensajeLogin}
          </span>

          <button type="submit" disabled={enviando}>
            {enviando ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        <div className="crear-cuenta">
          <span>¿No tienes una cuenta todavía?</span>
          <Link to="/registro">Crear cuenta</Link>
        </div>
      </section>
    </div>
  );
}

export default Login;
