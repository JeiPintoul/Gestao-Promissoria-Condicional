package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.cliente.ClienteAlterarElegibilidadeDTO;
import com.promissoria_condicional.dto.cliente.ClienteRequestDTO;
import com.promissoria_condicional.dto.cliente.ClienteResponseDTO;
import com.promissoria_condicional.service.ClienteService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/**
 * Define os endpoints da API REST para operações relacionadas a Clientes.
 */
@RestController // Marca a classe como um controller que lida com requisições REST.
@RequestMapping("/api/clientes") // Define que todos os endpoints nesta classe começarão com /api/clientes.
@RequiredArgsConstructor // Gera um construtor com 'final' para as dependências, garantindo que sejam injetadas pelo Spring.
public class ClienteController {

    // Usando 'final' para garantir imutabilidade da dependência.
    private final ClienteService clienteService;

    /**
     * Endpoint para criar um novo cliente.
     * Mapeado para requisições POST em /api/clientes.
     * @param clienteDTO Os dados do cliente, vindos do corpo da requisição.
     * @return Uma resposta HTTP 201 (Created) com os dados do novo cliente.
     */
    @PostMapping
    public ResponseEntity<ClienteResponseDTO> criarCliente(@Valid @RequestBody ClienteRequestDTO clienteDTO) {
        ClienteResponseDTO novoCliente = clienteService.criarCliente(clienteDTO);
        // Retorna uma resposta HTTP 201 (Created) com a URL do novo recurso e o corpo do objeto criado.
        return ResponseEntity.created(URI.create("/api/clientes/" + novoCliente.id())).body(novoCliente);
    }

    /**
     * Endpoint de ação para alterar o status de elegibilidade de um cliente.
     * @param id O ID do cliente.
     * @param dto O novo status de elegibilidade.
     * @return O cliente com os dados atualizados.
     */
    @PostMapping("/{id}/alterar-elegibilidade")
    public ResponseEntity<ClienteResponseDTO> alterarElegibilidade(@PathVariable String id, @Valid @RequestBody ClienteAlterarElegibilidadeDTO dto) {
        ClienteResponseDTO clienteAtualizado = clienteService.alterarElegibilidade(id, dto);
        return ResponseEntity.ok(clienteAtualizado);
    }

    /**
     * Endpoint para listar todos os clientes de forma paginada e com filtros.
     * Ex: /api/clientes?nome=Joao&telefone=9999
     * @param nome Filtro opcional para o nome do cliente.
     * @param cpf Filtro opcional para o CPF do cliente.
     * @param telefone Filtro opcional para o telefone do cliente.
     * @param pageable O Spring montará este objeto a partir dos parâmetros da URL.
     * @return Uma resposta HTTP 200 (OK) com a página de clientes.
     */
    @GetMapping
    public ResponseEntity<Page<ClienteResponseDTO>> listarTodosClientes(
            @RequestParam(required = false) String nome,
            @RequestParam(required = false) String cpf,
            @RequestParam(required = false) String telefone,
            @RequestParam(required = false) Boolean elegivel,
            @PageableDefault(sort = "nome", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<ClienteResponseDTO> clientes = clienteService.listarTodosClientes(nome, cpf, telefone, elegivel, pageable);
        return ResponseEntity.ok(clientes);
    }

    /**
     * Endpoint para buscar um cliente por seu ID.
     * Mapeado para requisições GET em /api/clientes/{id}
     * @param id O ID do cliente, vindo da URL.
     * @return Uma resposta HTTP 200 (OK) com os dados do cliente.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ClienteResponseDTO> buscarClientePorId(@PathVariable String id) {
        ClienteResponseDTO cliente = clienteService.buscarClientePorId(id);
        return ResponseEntity.ok(cliente);
    }

    /**
     * Endpoint para atualizar um cliente existente.
     * Mapeado para requisições PUT em /api/clientes/{id}
     * @param id O ID do cliente a ser atualizado, vindo da URL.
     * @param clienteDTO Os novos dados para o cliente.
     * @return Uma resposta HTTP 200 (OK) com os dados atualizados do cliente.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ClienteResponseDTO> atualizarCliente(@PathVariable String id, @Valid @RequestBody ClienteRequestDTO clienteDTO) {
        ClienteResponseDTO clienteAtualizado = clienteService.atualizarCliente(id, clienteDTO);
        return ResponseEntity.ok(clienteAtualizado);
    }



    /**
     * Endpoint para deletar um cliente.
     * Mapeado para requisições DELETE em /api/clientes/{id}
     * @param id O ID do cliente a ser deletado, vindo da URL.
     * @return Uma resposta HTTP 204 (No Content) indicando sucesso.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletarCliente(@PathVariable String id) {
        clienteService.deletarCliente(id);
        // Retorna uma resposta 204 No Content, que é o padrão para operações de delete bem-sucedidas.
        return ResponseEntity.noContent().build();
    }
    
}
