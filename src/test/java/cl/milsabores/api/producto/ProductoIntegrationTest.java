package cl.milsabores.api.producto;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import cl.milsabores.api.repository.CategoriaRepository;
import cl.milsabores.api.support.ApiTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class ProductoIntegrationTest extends ApiTest {

    @Autowired
    CategoriaRepository categorias;

    private String productoJson(String codigo, int precio) {
        Long categoriaId = categorias.findByNombreIgnoreCase("Tortas Cuadradas").orElseThrow().getId();
        return """
                {"codigo":"%s","nombre":"Torta de prueba","descripcion":"Para los tests.","precio":%d,
                 "imagenUrl":"https://example.com/torta.png","categoriaId":%d}
                """.formatted(codigo, precio, categoriaId);
    }

    @Test
    void elCatalogoEsPublicoYTraeLosProductosIniciales() throws Exception {
        mvc.perform(get("/api/productos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(16)))
                .andExpect(jsonPath("$[0].categoria.nombre").isString());
        mvc.perform(get("/api/productos/tc001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Torta Cuadrada de Chocolate"))
                .andExpect(jsonPath("$.precio").value(45000));
    }

    @Test
    void filtraPorTextoYCategoria() throws Exception {
        mvc.perform(get("/api/productos").param("q", "mousse"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].codigo").value("PI001"));

        Long id = categorias.findByNombreIgnoreCase("Tortas Cuadradas").orElseThrow().getId();
        mvc.perform(get("/api/productos").param("categoriaId", id.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void soloElAdminPuedeCrear() throws Exception {
        mvc.perform(json(post("/api/productos"), productoJson("NX001", 12000)))
                .andExpect(status().isUnauthorized());

        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        mvc.perform(conToken(json(post("/api/productos"), productoJson("NX001", 12000)), cliente))
                .andExpect(status().isForbidden());

        Login admin = loginAdmin();
        mvc.perform(conToken(json(post("/api/productos"), productoJson("nx001", 12000)), admin))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/productos/NX001"))
                .andExpect(jsonPath("$.codigo").value("NX001"))
                .andExpect(jsonPath("$.activo").value(true));
    }

    @Test
    void validaPrecioYCodigoDuplicado() throws Exception {
        Login admin = loginAdmin();
        mvc.perform(conToken(json(post("/api/productos"), productoJson("NX001", 0)), admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.precio").value("El precio debe ser mayor que 0."));
        mvc.perform(conToken(json(post("/api/productos"), productoJson("TC001", 1000)), admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errores.codigo").exists());
    }

    @Test
    void editaUnProductoPeroNoSuCodigo() throws Exception {
        Login admin = loginAdmin();
        mvc.perform(conToken(json(put("/api/productos/TC001"), productoJson("TC001", 47000)), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.precio").value(47000))
                .andExpect(jsonPath("$.nombre").value("Torta de prueba"));
        mvc.perform(conToken(json(put("/api/productos/TC001"), productoJson("OTRO1", 47000)), admin))
                .andExpect(status().isBadRequest());
        mvc.perform(conToken(json(put("/api/productos/NOEXISTE"), productoJson("NOEXISTE", 1000)), admin))
                .andExpect(status().isNotFound());
    }

    @Test
    void eliminaUnProductoSinPedidos() throws Exception {
        Login admin = loginAdmin();
        mvc.perform(conToken(delete("/api/productos/TC001"), admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/productos/TC001")).andExpect(status().isNotFound());
    }

    @Test
    void unProductoConPedidosSeDesactivaEnVezDeBorrarse() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        mvc.perform(conToken(json(post("/api/pedidos"), "{\"items\":[{\"codigo\":\"TC001\",\"cantidad\":1}]}"), cliente))
                .andExpect(status().isCreated());

        Login admin = loginAdmin();
        mvc.perform(conToken(delete("/api/productos/TC001"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(false));

        mvc.perform(get("/api/productos")).andExpect(jsonPath("$[*].codigo", not(hasItem("TC001"))));
        mvc.perform(conToken(get("/api/productos").param("incluirInactivos", "true"), cliente))
                .andExpect(status().isForbidden());
        mvc.perform(conToken(get("/api/productos").param("incluirInactivos", "true"), admin))
                .andExpect(jsonPath("$[*].codigo", hasItem("TC001")));
    }
}
