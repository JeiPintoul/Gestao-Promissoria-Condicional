package com.promissoria_condicional.service;

import com.promissoria_condicional.dto.cliente.ClienteAlterarElegibilidadeDTO;
import com.promissoria_condicional.dto.cliente.ClienteRequestDTO;
import com.promissoria_condicional.dto.cliente.ClienteResponseDTO;
import com.promissoria_condicional.exception.ResourceNotFoundException;
import com.promissoria_condicional.mapper.ClienteMapper;
import com.promissoria_condicional.model.Cliente;
import com.promissoria_condicional.repository.ClienteRepository;
import com.promissoria_condicional.repository.specification.ClienteSpecification;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.UUID;

/**
 * Contém a lógica de negócio para operações relacionadas a Clientes.
 */
@Service
@RequiredArgsConstructor
public class ClienteService {

    private final ClienteRepository clienteRepository;
    private final ClienteSpecification clienteSpecification;

    /**
     * Cria um novo cliente no sistema.
     * @param clienteDTO Os dados do cliente vindos da requisição.
     * @return Os dados completos do cliente recém-criado.
     */
    @Transactional(rollbackFor = Exception.class)
    public ClienteResponseDTO criarCliente(ClienteRequestDTO clienteDTO) {
        // Validação: Verifica se já existe um cliente com o mesmo CPF.
        if (clienteRepository.existsByCpf(clienteDTO.cpf())) {
            throw new IllegalStateException("Já existe um cliente cadastrado com este CPF.");
        }

        // Cria a entidade Cliente em uma única etapa usando o construtor,
        // o que nos permite definir os campos imutáveis (id, createdAt, etc.) na criação.
        Cliente novoCliente = new Cliente(
                UUID.randomUUID().toString(),
                clienteDTO.nome(),
                clienteDTO.apelido(),
                clienteDTO.telefone(),
                clienteDTO.cpf(),
                clienteDTO.endereco(),
                clienteDTO.localDeTrabalho(),
                true, // Regra de negócio: um novo cliente começa como elegível.
                false, // desbloqueioManual: novo cliente não tem desbloqueio manual
                clienteDTO.limiteDeCredito(),
                clienteDTO.permiteCobrancaAutomatica(),
                new ArrayList<>(), // Inicia com uma lista de promissórias vazia.
                new ArrayList<>(), // Inicia com uma lista de condicionais vazia.
                Instant.now(),
                Instant.now()
        );

        // Salva a nova entidade no banco de dados.
        Cliente clienteSalvo = clienteRepository.save(novoCliente);

        // Converte a entidade salva para um DTO de resposta usando o mapper estático.
        return ClienteMapper.toResponseDTO(clienteSalvo);
    }

    /**
     * Lista os clientes de forma paginada, aplicando filtros dinâmicos.
     * @param nomeFiltro Filtro opcional para o nome do cliente.
     * @param cpfFiltro Filtro opcional para o CPF do cliente.
     * @param telefoneFiltro Filtro opcional para o telefone do cliente.
     * @param pageable Objeto contendo as informações de paginação e ordenação.
     * @return Uma página de DTOs de clientes.
     */
    @Transactional(readOnly = true)
    public Page<ClienteResponseDTO> listarTodosClientes(String nomeFiltro, String cpfFiltro, String telefoneFiltro, Boolean elegivelFiltro, Pageable pageable) {
        Specification<Cliente> spec = (root, query, criteriaBuilder) -> criteriaBuilder.conjunction();

        if (nomeFiltro != null && !nomeFiltro.isEmpty()) {
            spec = spec.and(clienteSpecification.nomeContem(nomeFiltro));
        }
        if (cpfFiltro != null && !cpfFiltro.isEmpty()) {
            spec = spec.and(clienteSpecification.cpfIgualA(cpfFiltro));
        }
        if (telefoneFiltro != null && !telefoneFiltro.isEmpty()) {
            spec = spec.and(clienteSpecification.telefoneContem(telefoneFiltro));
        }
        if (elegivelFiltro != null) {
            spec = spec.and(clienteSpecification.comElegibilidade(elegivelFiltro));
        }

        Page<Cliente> clientesPage = clienteRepository.findAll(spec, pageable);

        return clientesPage.map(ClienteMapper::toResponseDTO);
    }

    /**
     * Busca um único cliente pelo seu ID.
     * @param id O ID do cliente a ser buscado.
     * @return Os dados do cliente encontrado.
     * @throws ResourceNotFoundException se nenhum cliente for encontrado com o ID fornecido.
     */
    @Transactional(readOnly = true)
    public ClienteResponseDTO buscarClientePorId(String id) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado com o ID: " + id));
        return ClienteMapper.toResponseDTO(cliente);
    }

    /**
     * Atualiza os dados de um cliente existente.
     * @param id O ID do cliente a ser atualizado.
     * @param clienteDTO Os novos dados para o cliente.
     * @return Os dados do cliente após a atualização.
     */
    @Transactional(rollbackFor = Exception.class)
    public ClienteResponseDTO atualizarCliente(String id, ClienteRequestDTO clienteDTO) {
        Cliente clienteExistente = clienteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado com o ID: " + id));

        clienteExistente.setNome(clienteDTO.nome());
        clienteExistente.setApelido(clienteDTO.apelido());
        clienteExistente.setTelefone(clienteDTO.telefone());
        clienteExistente.setEndereco(clienteDTO.endereco());
        clienteExistente.setLocalDeTrabalho(clienteDTO.localDeTrabalho());
        clienteExistente.setLimiteDeCredito(clienteDTO.limiteDeCredito());
        clienteExistente.setPermiteCobrancaAutomatica(clienteDTO.permiteCobrancaAutomatica());

        Cliente clienteAtualizado = clienteRepository.saveAndFlush(clienteExistente);

        return ClienteMapper.toResponseDTO(clienteAtualizado);
    }

    /**
     * Altera manualmente o status de elegibilidade de um cliente.
     * Esta é uma ação de negócio que deve ser restrita a gerentes/proprietários.
     * @param clienteId O ID do cliente a ser modificado.
     * @param dto Contém o novo status de elegibilidade.
     * @return O DTO do cliente com o status atualizado.
     */
    @Transactional(rollbackFor = Exception.class)
    public ClienteResponseDTO alterarElegibilidade(String clienteId, ClienteAlterarElegibilidadeDTO dto) {
        Cliente cliente = clienteRepository.findById(clienteId)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado com o ID: " + clienteId));

        cliente.setElegivel(dto.elegivel());
        
        // Se está desbloqueando manualmente, marca o flag para evitar re-bloqueio automático
        if (dto.elegivel()) {
            cliente.setDesbloqueioManual(true);
        } else {
            // Se está bloqueando manualmente, reseta o flag
            cliente.setDesbloqueioManual(false);
        }
        
        Cliente clienteAtualizado = clienteRepository.saveAndFlush(cliente);
        return ClienteMapper.toResponseDTO(clienteAtualizado);
    }

    /**
     * Deleta um cliente do sistema.
     * A exclusão só é permitida se o cliente não tiver promissórias ou condicionais associadas.
     * @param id O ID do cliente a ser deletado.
     */
    @Transactional(rollbackFor = Exception.class)
    public void deletarCliente(String id) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado com o ID: " + id));

        if (!cliente.getPromissorias().isEmpty() || !cliente.getCondicionais().isEmpty()) {
            throw new IllegalStateException("Não é possível excluir um cliente que possui promissórias ou condicionais ativas.");
        }

        clienteRepository.delete(cliente);
    }
}
