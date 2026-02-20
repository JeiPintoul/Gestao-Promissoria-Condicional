package com.promissoria_condicional.mapper;

import com.promissoria_condicional.dto.cliente.ClienteRequestDTO;
import com.promissoria_condicional.dto.cliente.ClienteResponseDTO;
import com.promissoria_condicional.model.Cliente;
import org.springframework.stereotype.Component;

import java.util.ArrayList;

/**
 * Componente responsável por mapear (converter) entre DTOs de Cliente e a Entidade Cliente.
 * Usamos métodos estáticos pois o mapper não possui estado.
 */
@Component
public class ClienteMapper {

    // Este método não é mais necessário para a criação, mas pode ser útil para atualizações.
    public static Cliente toEntity(ClienteRequestDTO dto) {
        Cliente cliente = new Cliente();
        cliente.setNome(dto.nome());
        cliente.setApelido(dto.apelido());
        cliente.setTelefone(dto.telefone());
        cliente.setCpf(dto.cpf());
        cliente.setEndereco(dto.endereco());
        cliente.setLocalDeTrabalho(dto.localDeTrabalho());
        cliente.setLimiteDeCredito(dto.limiteDeCredito());
        cliente.setPermiteCobrancaAutomatica(dto.permiteCobrancaAutomatica());
        // Campos imutáveis e listas são definidos no serviço.
        cliente.setPromissorias(new ArrayList<>());
        cliente.setCondicionais(new ArrayList<>());
        return cliente;
    }

    public static ClienteResponseDTO toResponseDTO(Cliente cliente) {
        return new ClienteResponseDTO(
            cliente.getId(),
            cliente.getNome(),
            cliente.getApelido(),
            cliente.getTelefone(),
            cliente.getCpf(),
            cliente.getEndereco(),
            cliente.getLocalDeTrabalho(),
            cliente.isElegivel(),
            cliente.getLimiteDeCredito(),
            cliente.isPermiteCobrancaAutomatica(),
            cliente.getCreatedAt(),
            cliente.getUpdatedAt()
        );
    }
}
