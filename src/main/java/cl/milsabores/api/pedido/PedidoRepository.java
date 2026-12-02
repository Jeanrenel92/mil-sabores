package cl.milsabores.api.pedido;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    @EntityGraph(attributePaths = {"detalles", "usuario"})
    List<Pedido> findByUsuarioIdOrderByFechaDesc(Long usuarioId);

    @EntityGraph(attributePaths = {"detalles", "usuario"})
    List<Pedido> findAllByOrderByFechaDesc();

    @EntityGraph(attributePaths = {"detalles", "usuario"})
    List<Pedido> findByEstadoOrderByFechaDesc(EstadoPedido estado);

    boolean existsByUsuarioIdAndEstadoNot(Long usuarioId, EstadoPedido estado);

    boolean existsByUsuarioId(Long usuarioId);
}
