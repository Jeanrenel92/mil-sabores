package cl.milsabores.api.auth;

import cl.milsabores.api.controller.AuthController;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import cl.milsabores.api.support.ApiTest;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MvcResult;

class AuthIntegrationTest extends ApiTest {

    @Test
    void registraUnClienteConRunNormalizadoYSinExponerLaContrasena() throws Exception {
        mvc.perform(json(post("/api/auth/register"), registroJson("Ana@Gmail.com", "19.011.022-2", "clave1")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.run").value("190110222"))
                .andExpect(jsonPath("$.correo").value("ana@gmail.com"))
                .andExpect(jsonPath("$.rol").value("CLIENTE"))
                .andExpect(jsonPath("$.contrasena").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void rechazaDatosInvalidosConErroresPorCampo() throws Exception {
        String body = """
                {"run":"19011022K","nombre":"","apellidos":"Pérez","correo":"ana@hotmail.com","contrasena":"ab",
                 "fechaNacimiento":"2999-01-01","region":"Región Metropolitana de Santiago",
                 "comuna":"Santiago","direccion":"Calle 1"}
                """;
        mvc.perform(json(post("/api/auth/register"), body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.run").value("El RUN no es válido."))
                .andExpect(jsonPath("$.errores.nombre").value("El nombre es obligatorio."))
                .andExpect(jsonPath("$.errores.correo").exists())
                .andExpect(jsonPath("$.errores.contrasena").exists())
                .andExpect(jsonPath("$.errores.fechaNacimiento").exists());
    }

    @Test
    void rechazaUnaComunaQueNoEsDeLaRegion() throws Exception {
        String body = registroJson("ana@gmail.com", "190110222", "clave1").replace("\"Santiago\"", "\"Arica\"");
        mvc.perform(json(post("/api/auth/register"), body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.comuna").value("La comuna no corresponde a la región seleccionada."));
    }

    @Test
    void noPermiteCorreoNiRunRepetidos() throws Exception {
        mvc.perform(json(post("/api/auth/register"), registroJson("ana@gmail.com", "190110222", "clave1")))
                .andExpect(status().isCreated());
        mvc.perform(json(post("/api/auth/register"), registroJson("otra@gmail.com", "19.011.022-2", "clave1")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errores.run").exists());
        mvc.perform(json(post("/api/auth/register"), registroJson("ANA@gmail.com", "111111111", "clave1")))
                .andExpect(status().isConflict());
    }

    @Test
    void loginEntregaTokenYCookieHttpOnly() throws Exception {
        mvc.perform(json(post("/api/auth/login"), "{\"correo\":\"admin@duoc.cl\",\"contrasena\":\"admin123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isString())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(900))
                .andExpect(jsonPath("$.usuario.rol").value("ADMIN"))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("HttpOnly")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("SameSite=Strict")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Path=/api/auth")));
    }

    @Test
    void loginConCredencialesIncorrectasResponde401() throws Exception {
        mvc.perform(json(post("/api/auth/login"), "{\"correo\":\"admin@duoc.cl\",\"contrasena\":\"otra\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensaje").value("Correo o contraseña incorrectos."));
    }

    @Test
    void meRequiereTokenValido() throws Exception {
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer token.falso.123"))
                .andExpect(status().isUnauthorized());

        Login admin = loginAdmin();
        mvc.perform(conToken(get("/api/auth/me"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correo").value(ADMIN_CORREO));
    }

    @Test
    void unTokenAlteradoEsRechazado() throws Exception {
        Login admin = loginAdmin();
        String[] partes = admin.token().split("\\.");
        String alterado = partes[0] + "." + partes[1] + "." + partes[2].substring(0, partes[2].length() - 2) + "xx";
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + alterado))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshRotaElTokenYDetectaReutilizacion() throws Exception {
        Login admin = loginAdmin();

        MvcResult renovado = mvc.perform(post("/api/auth/refresh").cookie(admin.refresh()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isString())
                .andReturn();
        Cookie nueva = renovado.getResponse().getCookie(AuthController.COOKIE_REFRESH);
        assertThat(nueva.getValue()).isNotEqualTo(admin.refresh().getValue());

        String nuevoToken = JsonPath.read(renovado.getResponse().getContentAsString(), "$.accessToken");
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + nuevoToken))
                .andExpect(status().isOk());

        // Reutilizar el refresh token viejo cierra todas las sesiones del usuario.
        mvc.perform(post("/api/auth/refresh").cookie(admin.refresh()))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").cookie(nueva))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshSinCookieResponde401() throws Exception {
        mvc.perform(post("/api/auth/refresh")).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevocaElRefreshYBorraLaCookie() throws Exception {
        Login admin = loginAdmin();
        mvc.perform(post("/api/auth/logout").cookie(admin.refresh()))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));
        mvc.perform(post("/api/auth/refresh").cookie(admin.refresh()))
                .andExpect(status().isUnauthorized());
    }
}
