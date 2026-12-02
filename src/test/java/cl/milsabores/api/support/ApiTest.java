package cl.milsabores.api.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/**
 * Base de los tests de integración: levanta la API completa con H2 y MockMvc.
 * Cada test corre en una transacción que se deshace al terminar.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public abstract class ApiTest {

    protected static final String ADMIN_CORREO = "admin@duoc.cl";
    protected static final String ADMIN_PASSWORD = "admin123";

    @Autowired
    protected MockMvc mvc;

    protected record Login(String token, Cookie refresh) {
        public String bearer() {
            return "Bearer " + token;
        }
    }

    protected Login login(String correo, String contrasena) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"%s\",\"contrasena\":\"%s\"}".formatted(correo, contrasena)))
                .andExpect(status().isOk())
                .andReturn();
        return new Login(JsonPath.read(r.getResponse().getContentAsString(), "$.accessToken"),
                r.getResponse().getCookie("ms_refresh"));
    }

    protected Login loginAdmin() throws Exception {
        return login(ADMIN_CORREO, ADMIN_PASSWORD);
    }

    /** Registra un cliente válido y devuelve su sesión. */
    protected Login registrarYLoguear(String correo, String run) throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registroJson(correo, run, "clave1")))
                .andExpect(status().isCreated());
        return login(correo, "clave1");
    }

    protected static String registroJson(String correo, String run, String contrasena) {
        return """
                {"run":"%s","nombre":"Ana","apellidos":"Pérez Soto","correo":"%s","contrasena":"%s",
                 "fechaNacimiento":"2000-05-10","region":"Región Metropolitana de Santiago",
                 "comuna":"Santiago","direccion":"Av. Siempre Viva 123"}
                """.formatted(run, correo, contrasena);
    }

    protected static MockHttpServletRequestBuilder conToken(MockHttpServletRequestBuilder req, Login login) {
        return req.header(HttpHeaders.AUTHORIZATION, login.bearer());
    }

    protected static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req, String body) {
        return req.contentType(MediaType.APPLICATION_JSON).content(body);
    }
}
