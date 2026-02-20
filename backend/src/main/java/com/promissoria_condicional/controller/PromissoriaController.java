package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.promissoria.BuscaPromissoriaResponseDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaRequestDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaResponseDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaUpdateRequestDTO;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import com.promissoria_condicional.service.PromissoriaService;

import jakarta.validation.Valid;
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

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;

/**
 * Define os endpoints da API REST para operações relacionadas a Promissórias.
 */
@RestController
@RequestMapping("/api/promissorias")
@RequiredArgsConstructor
public class PromissoriaController {

    private final PromissoriaService promissoriaService;

    /**
     * Endpoint para criar uma nova promissória.
     * @param dto Os dados da nova promissória.
     * @return Uma resposta HTTP 201 (Created) com a localização e os dados da promissória.
     */
    @PostMapping
    public ResponseEntity<PromissoriaResponseDTO> criarPromissoria(@Valid @RequestBody PromissoriaRequestDTO dto) {
        PromissoriaResponseDTO novaPromissoria = promissoriaService.criarPromissoria(dto);
        return ResponseEntity.created(URI.create("/api/promissorias/" + novaPromissoria.id())).body(novaPromissoria);
    }

    /**
     * Endpoint para listar todas as promissórias de um cliente específico.
     * @param clienteId O ID do cliente.
     * @return Uma lista de promissórias detalhadas.
     */
    @GetMapping("/cliente/{clienteId}")
    public ResponseEntity<List<PromissoriaResponseDTO>> listarPromissoriasPorCliente(@PathVariable String clienteId) {
        List<PromissoriaResponseDTO> promissorias = promissoriaService.listarPromissoriasPorCliente(clienteId);
        return ResponseEntity.ok(promissorias);
    }

    /**
     * Endpoint para buscar uma única promissória pelo seu ID.
     * @param id O ID da promissória.
     * @return Os dados detalhados da promissória.
     */
    @GetMapping("/{id}")
    public ResponseEntity<PromissoriaResponseDTO> buscarPromissoriaPorId(@PathVariable String id) {
        PromissoriaResponseDTO promissoria = promissoriaService.buscarPromissoriaPorId(id);
        return ResponseEntity.ok(promissoria);
    }

    /**
     * Endpoint para a busca geral de promissórias, com paginação e filtros.
     * @param status Filtro opcional pelo status da promissória.
     * @param dataVencimentoAte Filtro opcional pela data de vencimento.
     * @param dataEmissaoDe Filtro opcional pela data de emissão inicial.
     * @param dataEmissaoAte Filtro opcional pela data de emissão final.
     * @param valorMinimo Filtro opcional para o valor total mínimo.
     * @param valorMaximo Filtro opcional para o valor total máximo.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de DTOs de busca.
     */
    @GetMapping
    public ResponseEntity<Page<BuscaPromissoriaResponseDTO>> listarTodasPromissorias(
            @RequestParam(required = false) StatusPromissoria status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataVencimentoAte,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataEmissaoDe,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataEmissaoAte,
            @RequestParam(required = false) BigDecimal valorMinimo,
            @RequestParam(required = false) BigDecimal valorMaximo,
            @PageableDefault(sort = "dataVencimento", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<BuscaPromissoriaResponseDTO> promissorias = promissoriaService.listarTodasPromissorias(
                status, dataVencimentoAte, dataEmissaoDe, dataEmissaoAte, valorMinimo, valorMaximo, pageable);
        return ResponseEntity.ok(promissorias);
    }

    /**
     * Endpoint para atualizar uma promissória existente.
     * @param id O ID da promissória a ser atualizada.
     * @param dto Os novos dados.
     * @return Uma resposta HTTP 200 (OK) com os dados atualizados.
     */
    @PutMapping("/{id}")
    public ResponseEntity<PromissoriaResponseDTO> atualizarPromissoria(@PathVariable String id, @Valid @RequestBody PromissoriaUpdateRequestDTO dto) {
        PromissoriaResponseDTO promissoriaAtualizada = promissoriaService.atualizarPromissoria(id, dto);
        return ResponseEntity.ok(promissoriaAtualizada);
    }

    /**
     * Endpoint para deletar uma promissória.
     * @param id O ID da promissória a ser deletada.
     * @return Uma resposta HTTP 204 (No Content) indicando sucesso.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletarPromissoria(@PathVariable String id) {
        promissoriaService.deletarPromissoria(id);
        return ResponseEntity.noContent().build();
    }
    
}
