package cl.milsabores.api.pedido;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import cl.milsabores.api.support.ApiTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

class PedidoIntegrationTest extends ApiTest {

    // TC001 = 45.000, PI001 = 5.000
    private static final String CARRITO = """
            {"items":[{"codigo":"TC001","cantidad":1},{"codigo":"pi001","cantidad":2},{"codigo":"PI001","cantidad":1}]}
            """;

    private Integer crearPedido(Login login, String body) throws Exception {
        String r = mvc.perform(conToken(json(post("/api/pedidos"), body), login))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(r, "$.id");
    }

    @Test
    void elServidorCalculaPreciosYDescuentoDelPrimerPedido() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");

        mvc.perform(conToken(json(post("/api/pedidos"), CARRITO), cliente))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("PENDIENTE"))
                .andExpect(jsonPath("$.detalles", hasSize(2)))
                .andExpect(jsonPath("$.detalles[1].cantidad").value(3))
                .andExpect(jsonPath("$.detalles[1].precioUnitario").value(5000))
                .andExpect(jsonPath("$.subtotal").value(60000))
                .andExpect(jsonPath("$.descuento").value(6000))
                .andExpect(jsonPath("$.total").value(54000));

        // El segundo pedido ya no tiene descuento de bienvenida.
        mvc.perform(conToken(json(post("/api/pedidos"), CARRITO), cliente))
                .andExpect(jsonPath("$.descuento").value(0))
                .andExpect(jsonPath("$.total").value(60000));
    }

    @Test
    void rechazaProductosInexistentesYCantidadesInvalidas() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        mvc.perform(conToken(json(post("/api/pedidos"), "{\"items\":[{\"codigo\":\"NOPE\",\"cantidad\":1}]}"), cliente))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.items").exists());
        mvc.perform(conToken(json(post("/api/pedidos"), "{\"items\":[{\"codigo\":\"TC001\",\"cantidad\":0}]}"), cliente))
                .andExpect(status().isBadRequest());
        mvc.perform(conToken(json(post("/api/pedidos"), "{\"items\":[]}"), cliente))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/pedidos"), CARRITO)).andExpect(status().isUnauthorized());
    }

    @Test
    void cadaClienteVeSoloSusPedidos() throws Exception {
        Login ana = registrarYLoguear("ana@gmail.com", "190110222");
        Login luis = registrarYLoguear("luis@gmail.com", "11111112K");
        Integer idAna = crearPedido(ana, CARRITO);

        mvc.perform(conToken(get("/api/pedidos/mios"), ana)).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(conToken(get("/api/pedidos/mios"), luis)).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(conToken(get("/api/pedidos/" + idAna), luis)).andExpect(status().isNotFound());
        mvc.perform(conToken(get("/api/pedidos/" + idAna), ana)).andExpect(status().isOk());
        mvc.perform(conToken(get("/api/pedidos"), ana)).andExpect(status().isForbidden());
    }

    @Test
    void elAdminGestionaLosEstados() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        Integer id = crearPedido(cliente, CARRITO);
        Login admin = loginAdmin();

        mvc.perform(conToken(get("/api/pedidos").param("estado", "PENDIENTE"), admin))
                .andExpect(jsonPath("$", hasSize(1)));

        mvc.perform(conToken(json(patch("/api/pedidos/" + id + "/estado"), "{\"estado\":\"ENTREGADO\"}"), admin))
                .andExpect(status().isBadRequest());
        mvc.perform(conToken(json(patch("/api/pedidos/" + id + "/estado"), "{\"estado\":\"PAGADO\"}"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PAGADO"));
        mvc.perform(conToken(delete("/api/pedidos/" + id), admin))
                .andExpect(status().isBadRequest());
        mvc.perform(conToken(json(patch("/api/pedidos/" + id + "/estado"), "{\"estado\":\"ENTREGADO\"}"), cliente))
                .andExpect(status().isForbidden());
    }

    @Test
    void cancelarUnPedidoPendienteDevuelveElDescuentoAlSiguiente() throws Exception {
        Login cliente = registrarYLoguear("ana@gmail.com", "190110222");
        Integer id = crearPedido(cliente, CARRITO);
        Login admin = loginAdmin();

        mvc.perform(conToken(delete("/api/pedidos/" + id), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADO"));

        mvc.perform(conToken(json(post("/api/pedidos"), CARRITO), cliente))
                .andExpect(jsonPath("$.descuento").value(6000));
    }
}
