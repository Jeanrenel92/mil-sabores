package cl.milsabores.api.categoria;

import cl.milsabores.api.repository.CategoriaRepository;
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

class CategoriaIntegrationTest extends ApiTest {

    @Autowired
    CategoriaRepository categorias;

    @Test
    void listaPublica() throws Exception {
        mvc.perform(get("/api/categorias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)));
    }

    @Test
    void crudCompletoComoAdmin() throws Exception {
        Login admin = loginAdmin();
        String creada = mvc.perform(conToken(json(post("/api/categorias"), "{\"nombre\":\"Galletas\"}"), admin))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Galletas"))
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(creada, "$.id");

        mvc.perform(conToken(json(post("/api/categorias"), "{\"nombre\":\"galletas\"}"), admin))
                .andExpect(status().isConflict());

        mvc.perform(conToken(json(put("/api/categorias/" + id), "{\"nombre\":\"Galletas finas\"}"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Galletas finas"));

        mvc.perform(conToken(delete("/api/categorias/" + id), admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/categorias/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void noEliminaUnaCategoriaConProductos() throws Exception {
        Login admin = loginAdmin();
        Long id = categorias.findByNombreIgnoreCase("Tortas Cuadradas").orElseThrow().getId();
        mvc.perform(conToken(delete("/api/categorias/" + id), admin))
                .andExpect(status().isConflict());
    }

    @Test
    void unClienteNoPuedeModificarCategorias() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        mvc.perform(conToken(json(post("/api/categorias"), "{\"nombre\":\"X\"}"), cliente))
                .andExpect(status().isForbidden());
    }
}
