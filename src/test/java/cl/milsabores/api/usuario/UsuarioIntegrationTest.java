package cl.milsabores.api.usuario;

import cl.milsabores.api.repository.UsuarioRepository;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import cl.milsabores.api.support.ApiTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class UsuarioIntegrationTest extends ApiTest {

    @Autowired
    UsuarioRepository usuarios;

    private static String usuarioJson(String correo, String run, String contrasena, String rol) {
        return """
                {"run":"%s","nombre":"Luis","apellidos":"Rojas","correo":"%s","contrasena":"%s",
                 "fechaNacimiento":"1995-03-02","region":"Región de Valparaíso","comuna":"Viña del Mar",
                 "direccion":"Calle Falsa 123","rol":"%s"}
                """.formatted(run, correo, contrasena, rol);
    }

    private Long adminId() {
        return usuarios.findByCorreo(ADMIN_CORREO).orElseThrow().getId();
    }

    @Test
    void soloAdminPuedeListar() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        mvc.perform(conToken(get("/api/usuarios"), cliente)).andExpect(status().isForbidden());

        Login admin = loginAdmin();
        mvc.perform(conToken(get("/api/usuarios"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(conToken(get("/api/usuarios").param("q", "ana"), admin))
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void crudCompletoDeUsuarios() throws Exception {
        Login admin = loginAdmin();
        String creado = mvc.perform(conToken(json(post("/api/usuarios"),
                        usuarioJson("luis@duoc.cl", "11.111.112-K", "clave1", "CLIENTE")), admin))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.run").value("11111112K"))
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(creado, "$.id");

        // Editar sin contraseña conserva la anterior.
        mvc.perform(conToken(json(put("/api/usuarios/" + id),
                        usuarioJson("luis@duoc.cl", "11111112K", "", "ADMIN")), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("ADMIN"));
        login("luis@duoc.cl", "clave1");

        mvc.perform(conToken(get("/api/usuarios/" + id), admin)).andExpect(status().isOk());
        mvc.perform(conToken(delete("/api/usuarios/" + id), admin)).andExpect(status().isNoContent());
        mvc.perform(conToken(get("/api/usuarios/" + id), admin)).andExpect(status().isNotFound());
    }

    @Test
    void crearExigeContrasena() throws Exception {
        Login admin = loginAdmin();
        mvc.perform(conToken(json(post("/api/usuarios"),
                        usuarioJson("luis@duoc.cl", "11111112K", "", "CLIENTE")), admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.contrasena").value("La contraseña es obligatoria."));
    }

    @Test
    void elAdminNoPuedeEliminarseNiQuitarseElRol() throws Exception {
        Login admin = loginAdmin();
        mvc.perform(conToken(delete("/api/usuarios/" + adminId()), admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensaje").value("No puedes eliminar tu propia cuenta."));

        mvc.perform(conToken(json(put("/api/usuarios/" + adminId()),
                        usuarioJson(ADMIN_CORREO, "111111111", "", "CLIENTE")), admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensaje").value("No puedes quitarte el rol de administrador."));
    }

    @Test
    void cadaUsuarioEditaSuPropioPerfil() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        String perfil = """
                {"nombre":"Ana María","apellidos":"Pérez Soto","contrasena":"nueva1","fechaNacimiento":"2000-05-10",
                 "region":"Región de Valparaíso","comuna":"Valparaíso","direccion":"Cerro Alegre 5"}
                """;
        mvc.perform(conToken(json(put("/api/usuarios/me"), perfil), cliente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana María"))
                .andExpect(jsonPath("$.rol").value("CLIENTE"));
        mvc.perform(conToken(get("/api/usuarios/me"), cliente))
                .andExpect(jsonPath("$.comuna").value("Valparaíso"));
        login("ana@gmail.com", "nueva1");
    }
}
