package com.promissoria_condicional.controller;

import com.promissoria_condicional.dto.pagamento.DistribuirPagamentoRequestDTO;
import com.promissoria_condicional.dto.pagamento.EstornoRequestDTO;
import com.promissoria_condicional.dto.pagamento.PagamentoRequestDTO;
import com.promissoria_condicional.dto.pagamento.PagamentoResponseDTO;
import com.promissoria_condicional.model.enums.TipoPagamento;
import com.promissoria_condicional.service.PagamentoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.net.URI;
import java.time.Instant;
import java.util.List;

/**
 * Define os endpoints da API REST para operações de Pagamento.
 */
@RestController
@RequestMapping("/api/pagamentos")
@RequiredArgsConstructor
public class PagamentoController {

    private final PagamentoService pagamentoService;

    /**
     * Endpoint para registrar um novo pagamento.
     * @param dto Os dados do pagamento.
     * @return Uma resposta HTTP 201 (Created) com os dados do pagamento.
     */
    @PostMapping
    public ResponseEntity<PagamentoResponseDTO> registrarPagamento(@Valid @RequestBody PagamentoRequestDTO dto) {
        PagamentoResponseDTO novoPagamento = pagamentoService.registrarPagamento(dto);
        return ResponseEntity.created(URI.create("/api/pagamentos/" + novoPagamento.id())).body(novoPagamento);
    }

    /**
     * Endpoint para estornar um pagamento existente.
     * @param id O ID do pagamento a ser estornado.
     * @param dto Contém o ID do usuário que está realizando a operação.
     * @return Uma resposta HTTP 200 (OK) com os dados do novo registro de estorno.
     */
    @PostMapping("/{id}/estornar")
    public ResponseEntity<PagamentoResponseDTO> estornarPagamento(@PathVariable String id, @Valid @RequestBody EstornoRequestDTO dto) {
        PagamentoResponseDTO estorno = pagamentoService.estornarPagamento(id, dto);
        return ResponseEntity.ok(estorno);
    }

    /**
     * Endpoint de ação para distribuir um pagamento entre as parcelas de um cliente.
     * @param dto Os dados do pagamento a ser distribuído.
     * @return Uma resposta HTTP 200 (OK) com a lista de pagamentos que foram criados.
     */
    @PostMapping("/distribuir-por-cliente")
    public ResponseEntity<List<PagamentoResponseDTO>> distribuirPagamento(@Valid @RequestBody DistribuirPagamentoRequestDTO dto) {
        List<PagamentoResponseDTO> pagamentosGerados = pagamentoService.distribuirPagamentoPorCliente(dto);
        return ResponseEntity.ok(pagamentosGerados);
    }

    /**
     * Endpoint para listar todos os pagamentos do sistema com filtros avançados.
     * Ex: /api/pagamentos/gerenciamento?tipo=PIX&dataInicial=2025-08-01T00:00:00Z&valorMinimo=50
     * @param nomeCliente Nome (ou parte do nome) do cliente.
     * @param dataInicial Data inicial do filtro (formato ISO: YYYY-MM-DDTHH:mm:ssZ).
     * @param dataFinal Data final do filtro.
     * @param valorMinimo Valor mínimo do pagamento.
     * @param valorMaximo Valor máximo do pagamento.
     * @param tipo Tipo de pagamento.
     * @param pageable Objeto de paginação e ordenação.
     * @return Uma página de pagamentos.
     */
    @GetMapping
    public ResponseEntity<Page<PagamentoResponseDTO>> listarTodosPagamentos(
            @RequestParam(required = false) String nomeCliente,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant dataInicial,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant dataFinal,
            @RequestParam(required = false) BigDecimal valorMinimo,
            @RequestParam(required = false) BigDecimal valorMaximo,
            @RequestParam(required = false) TipoPagamento tipo,
            @PageableDefault(sort = "dataPagamento", direction = Sort.Direction.DESC) Pageable pageable) {
        
        Page<PagamentoResponseDTO> pagamentos = pagamentoService.listarTodosPagamentos(
            nomeCliente, dataInicial, dataFinal, valorMinimo, valorMaximo, tipo, pageable
        );
        return ResponseEntity.ok(pagamentos);
    }

    /**
     * Endpoint para listar o histórico de pagamentos de uma parcela.
     * @param parcelaId O ID da parcela.
     * @return Uma lista de transações (pagamentos e estornos).
     */
    @GetMapping("/parcela/{parcelaId}")
    public ResponseEntity<List<PagamentoResponseDTO>> listarPagamentosPorParcela(@PathVariable String parcelaId) {
        List<PagamentoResponseDTO> pagamentos = pagamentoService.listarPagamentosPorParcela(parcelaId);
        return ResponseEntity.ok(pagamentos);
    }

    /**
     * Endpoint para buscar o histórico de pagamentos de um cliente.
     * Aceita parâmetros de paginação e ordenação.
     * Ex: /api/pagamentos/cliente/{id}?sort=dataPagamento,desc&size=20
     * @param clienteId O ID do cliente.
     * @param pageable O Spring montará este objeto a partir dos parâmetros da URL.
     * @return Uma página de pagamentos.
     */
    @GetMapping("/cliente/{clienteId}")
    public ResponseEntity<Page<PagamentoResponseDTO>> listarPagamentosPorCliente(
            @PathVariable String clienteId,
            @PageableDefault(sort = "dataPagamento", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        Page<PagamentoResponseDTO> pagamentos = pagamentoService.listarPagamentosPorCliente(clienteId, pageable);
        return ResponseEntity.ok(pagamentos);
    }

}
