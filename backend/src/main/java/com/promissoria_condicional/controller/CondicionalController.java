package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.condicional.BuscaCondicionalResponseDTO;
import com.promissoria_condicional.dto.condicional.CondicionalRequestDTO;
import com.promissoria_condicional.dto.condicional.CondicionalResponseDTO;
import com.promissoria_condicional.dto.condicional.CondicionalUpdateRequestDTO;
import com.promissoria_condicional.dto.condicional.FinalizarCondicionalRequestDTO;
import com.promissoria_condicional.dto.item.ItemRequestDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaResponseDTO;
import com.promissoria_condicional.model.enums.StatusCondicional;
import com.promissoria_condicional.service.CondicionalService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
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
import java.time.LocalDate;
import java.util.List;

/**
 * Define os endpoints da API REST para operações relacionadas a Condicionais.
 */
@RestController
@RequestMapping("/api/condicionais")
@RequiredArgsConstructor
public class CondicionalController {

    private final CondicionalService condicionalService;

    /**
     * Endpoint para criar uma nova condicional.
     * @param dto Os dados da nova condicional.
     * @return Uma resposta HTTP 201 (Created) com os dados da condicional.
     */
    @PostMapping
    public ResponseEntity<CondicionalResponseDTO> criarCondicional(@Valid @RequestBody CondicionalRequestDTO dto) {
        CondicionalResponseDTO novaCondicional = condicionalService.criarCondicional(dto);
        return ResponseEntity.created(URI.create("/api/condicionais/" + novaCondicional.id())).body(novaCondicional);
    }

    /**
     * Endpoint de ação para adicionar novos itens a uma condicional existente.
     * @param id O ID da condicional a ser modificada.
     * @param novosItensDto A lista de novos itens.
     * @return Uma resposta HTTP 200 (OK) com os dados da condicional atualizada.
     */
    @PostMapping("/{id}/itens")
    public ResponseEntity<CondicionalResponseDTO> adicionarItens(@PathVariable String id, @NotEmpty @Valid @RequestBody List<ItemRequestDTO> novosItensDto) {
        CondicionalResponseDTO condicionalAtualizada = condicionalService.adicionarItens(id, novosItensDto);
        return ResponseEntity.ok(condicionalAtualizada);
    }

    /**
     * Endpoint de ação para finalizar uma condicional e convertê-la em promissória.
     * @param id O ID da condicional a ser finalizada.
     * @param dto Os dados da finalização (itens vendidos, parcelas).
     * @return Os dados da nova promissória gerada, ou 200 OK se nada foi vendido.
     */
    @PostMapping("/{id}/finalizar")
    public ResponseEntity<PromissoriaResponseDTO> finalizarCondicional(@PathVariable String id, @Valid @RequestBody FinalizarCondicionalRequestDTO dto) {
        PromissoriaResponseDTO promissoriaGerada = condicionalService.finalizarEConverter(id, dto);
        if (promissoriaGerada != null) {
            // Se uma promissória foi criada, retorna 201 Created.
            return ResponseEntity.created(URI.create("/api/promissorias/" + promissoriaGerada.id())).body(promissoriaGerada);
        }
        // Se nenhum item foi vendido, apenas retorna 200 OK.
        return ResponseEntity.ok().build();
    }

    /**
     * Endpoint para a busca geral de condicionais, com paginação e filtros.
     * @param status Filtro opcional pelo status da condicional.
     * @param dataLimiteAte Filtro opcional pela data limite de devolução.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de DTOs de busca.
     */
    @GetMapping
    public ResponseEntity<Page<BuscaCondicionalResponseDTO>> listarTodasCondicionais(
            @RequestParam(required = false) StatusCondicional status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataLimiteAte,
            @PageableDefault(sort = "dataLimiteDevolucao", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<BuscaCondicionalResponseDTO> condicionais = condicionalService.listarTodasCondicionais(status, dataLimiteAte, pageable);
        return ResponseEntity.ok(condicionais);
    }

    /**
     * Endpoint para listar todas as condicionais de um cliente.
     * @param clienteId O ID do cliente.
     * @return Uma lista de condicionais.
     */
    @GetMapping("/cliente/{clienteId}")
    public ResponseEntity<List<CondicionalResponseDTO>> listarCondicionaisPorCliente(@PathVariable String clienteId) {
        List<CondicionalResponseDTO> condicionais = condicionalService.listarCondicionaisPorCliente(clienteId);
        return ResponseEntity.ok(condicionais);
    }

    /**
     * Endpoint para buscar uma condicional pelo seu ID.
     * @param id O ID da condicional.
     * @return Os dados da condicional encontrada.
     */
    @GetMapping("/{id}")
    public ResponseEntity<CondicionalResponseDTO> buscarCondicionalPorId(@PathVariable String id) {
        CondicionalResponseDTO condicional = condicionalService.buscarCondicionalPorId(id);
        return ResponseEntity.ok(condicional);
    }

    /**
     * Endpoint para atualizar uma condicional existente.
     * @param id O ID da condicional a ser atualizada.
     * @param dto Os novos dados.
     * @return Uma resposta HTTP 200 (OK) com os dados atualizados.
     */
    @PutMapping("/{id}")
    public ResponseEntity<CondicionalResponseDTO> atualizarCondicional(@PathVariable String id, @Valid @RequestBody CondicionalUpdateRequestDTO dto) {
        CondicionalResponseDTO condicionalAtualizada = condicionalService.atualizarCondicional(id, dto);
        return ResponseEntity.ok(condicionalAtualizada);
    }

    /**
     * Endpoint para deletar uma condicional.
     * @param id O ID da condicional a ser deletada.
     * @return Uma resposta HTTP 204 (No Content) indicando sucesso.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletarCondicional(@PathVariable String id) {
        condicionalService.deletarCondicional(id);
        return ResponseEntity.noContent().build();
    }
    
}
