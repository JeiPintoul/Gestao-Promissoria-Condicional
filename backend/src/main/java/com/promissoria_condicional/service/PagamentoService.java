package com.promissoria_condicional.service;

import com.promissoria_condicional.dto.pagamento.DistribuirPagamentoRequestDTO;
import com.promissoria_condicional.dto.pagamento.EstornoRequestDTO;
import com.promissoria_condicional.dto.pagamento.PagamentoRequestDTO;
import com.promissoria_condicional.dto.pagamento.PagamentoResponseDTO;
import com.promissoria_condicional.exception.ResourceNotFoundException;
import com.promissoria_condicional.mapper.PagamentoMapper;
import com.promissoria_condicional.model.Cliente;
import com.promissoria_condicional.model.Pagamento;
import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.Usuario;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import com.promissoria_condicional.model.enums.TipoPagamento;
import com.promissoria_condicional.repository.ClienteRepository;
import com.promissoria_condicional.repository.ParcelaRepository;
import com.promissoria_condicional.repository.PagamentoRepository;
import com.promissoria_condicional.repository.PromissoriaRepository;
import com.promissoria_condicional.repository.UsuarioRepository;
import com.promissoria_condicional.repository.specification.PagamentoSpecification;
import lombok.RequiredArgsConstructor;


import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PagamentoService {

    private final PagamentoRepository pagamentoRepository;
    private final ParcelaRepository parcelaRepository;
    private final PromissoriaRepository promissoriaRepository;
    private final UsuarioRepository usuarioRepository;
    private final PagamentoSpecification pagamentoSpecification;
    private final StatusCalculatorService statusCalculatorService;
    private final ClienteRepository clienteRepository;

    /**
     * Registra um novo pagamento para uma parcela específica, atualizando todos os status relacionados.
     * @param dto Os dados do pagamento.
     * @return Um DTO com os dados do pagamento registrado.
     */
    @Transactional(rollbackFor = Exception.class)
    public PagamentoResponseDTO registrarPagamento(PagamentoRequestDTO dto) {
        Parcela parcela = parcelaRepository.findById(dto.parcelaId())
                .orElseThrow(() -> new ResourceNotFoundException("Parcela não encontrada com o ID: " + dto.parcelaId()));
        Usuario usuario = usuarioRepository.findById(dto.usuarioId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado com o ID: " + dto.usuarioId()));
        Promissoria promissoria = parcelaRepository.findPromissoriaByParcelaId(parcela.getId())
                .orElseThrow(() -> new IllegalStateException("Inconsistência de dados: Parcela sem Promissória associada."));

        if (parcela.getStatus() == StatusPromissoria.PAGA || parcela.getStatus() == StatusPromissoria.PAGA_COM_ATRASO) {
            throw new IllegalStateException("Esta parcela já foi totalmente paga.");
        }
        BigDecimal valorDevido = parcela.getValor().subtract(parcela.getValorPago()).setScale(2, RoundingMode.HALF_UP);
        if (dto.valor().compareTo(valorDevido) > 0) {
            throw new IllegalArgumentException("O valor do pagamento (R$ " + dto.valor() + ") não pode ser maior que o valor devido (R$ " + valorDevido + ").");
        }

        Pagamento novoPagamento = new Pagamento(
                UUID.randomUUID().toString(),
                parcela,
                dto.valor(),
                dto.tipo(),
                dto.dataPagamento(),
                dto.observacoes(),
                usuario,
                false,
                null,
                Instant.now()
        );

        parcela.setValorPago(parcela.getValorPago().add(dto.valor()));
        statusCalculatorService.atualizarStatusParcela(parcela, dto.dataPagamento());

        promissoria.setValorPago(promissoria.getValorPago().add(dto.valor()));
        statusCalculatorService.atualizarStatusPromissoria(promissoria);

        pagamentoRepository.save(novoPagamento);
        parcelaRepository.save(parcela);
        promissoriaRepository.save(promissoria);

        verificarEDesbloquearCliente(promissoria.getCliente());
        
        return PagamentoMapper.toResponseDTO(novoPagamento);
    }

    /**
     * Estorna um pagamento existente, revertendo seus efeitos de forma segura.
     * @param pagamentoId O ID do pagamento a ser estornado.
     * @param dto Contém o ID do usuário que está realizando o estorno.
     * @return O DTO do novo pagamento de estorno que foi criado.
     */
    @Transactional(rollbackFor = Exception.class)
    public PagamentoResponseDTO estornarPagamento(String pagamentoId, EstornoRequestDTO dto) {
        Pagamento pagamentoOriginal = pagamentoRepository.findById(pagamentoId)
                .orElseThrow(() -> new ResourceNotFoundException("Pagamento não encontrado com o ID: " + pagamentoId));
        
        Usuario usuarioEstorno = usuarioRepository.findById(dto.usuarioId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + dto.usuarioId()));

        if (pagamentoOriginal.getTipo() == TipoPagamento.ESTORNO) {
            throw new IllegalStateException("Não é possível estornar um estorno.");
        }
        if (pagamentoOriginal.isEstornado()) {
            throw new IllegalStateException("Este pagamento já foi estornado anteriormente.");
        }

        Pagamento estorno = new Pagamento(
                UUID.randomUUID().toString(),
                pagamentoOriginal.getParcela(),
                pagamentoOriginal.getValor().negate(), // Valor negativo
                TipoPagamento.ESTORNO,
                Instant.now(),
                "Estorno do pagamento ID: " + pagamentoOriginal.getId(),
                usuarioEstorno,
                false,
                pagamentoOriginal.getId(),
                Instant.now()
        );

        pagamentoOriginal.setEstornado(true);

        Parcela parcela = pagamentoOriginal.getParcela();
        Promissoria promissoria = parcelaRepository.findPromissoriaByParcelaId(parcela.getId())
                .orElseThrow(() -> new IllegalStateException("Inconsistência de dados."));

        parcela.setValorPago(parcela.getValorPago().subtract(pagamentoOriginal.getValor()));
        promissoria.setValorPago(promissoria.getValorPago().subtract(pagamentoOriginal.getValor()));

        statusCalculatorService.atualizarStatusParcela(parcela);
        statusCalculatorService.atualizarStatusPromissoria(promissoria);

        pagamentoRepository.save(estorno);
        pagamentoRepository.save(pagamentoOriginal);
        parcelaRepository.save(parcela);
        promissoriaRepository.save(promissoria);

        verificarEBloquearCliente(promissoria.getCliente());

        return PagamentoMapper.toResponseDTO(estorno);
    }

    /**
     * Lista todos os pagamentos (e estornos) de uma parcela específica.
     * @param parcelaId O ID da parcela.
     * @return Uma lista com o histórico de transações da parcela.
     */
    @Transactional(readOnly = true)
    public List<PagamentoResponseDTO> listarPagamentosPorParcela(String parcelaId) {
        if (!parcelaRepository.existsById(parcelaId)) {
            throw new ResourceNotFoundException("Parcela não encontrada com o ID: " + parcelaId);
        }
        return pagamentoRepository.findByParcelaId(parcelaId).stream()
                .map(PagamentoMapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    /**
     * Recebe um valor de pagamento e o distribui inteligentemente entre as parcelas
     * em aberto de um cliente, priorizando as mais antigas.
     * @param dto Os dados do pagamento a ser distribuído.
     * @return Uma lista de DTOs dos pagamentos que foram criados.
     */
    @Transactional(rollbackFor = Exception.class)
    public List<PagamentoResponseDTO> distribuirPagamentoPorCliente(DistribuirPagamentoRequestDTO dto) {
        Usuario usuario = usuarioRepository.findById(dto.usuarioId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + dto.usuarioId()));

        List<Parcela> parcelasEmAberto = parcelaRepository.findParcelasEmAbertoPorCliente(dto.clienteId());
        if (parcelasEmAberto.isEmpty()) {
            throw new IllegalStateException("Este cliente não possui parcelas em aberto.");
        }

        BigDecimal saldoDevedorTotal = parcelasEmAberto.stream()
                .map(p -> p.getValor().subtract(p.getValorPago()).setScale(2, RoundingMode.HALF_UP))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (dto.valor().compareTo(saldoDevedorTotal) > 0) {
            throw new IllegalArgumentException("O valor do pagamento (R$ " + dto.valor() + ") não pode ser maior que o saldo devedor total do cliente (R$ " + saldoDevedorTotal + ").");
        }

        BigDecimal valorRestantePagamento = dto.valor();
        List<Pagamento> pagamentosGerados = new ArrayList<>();

        for (Parcela parcela : parcelasEmAberto) {
            if (valorRestantePagamento.compareTo(BigDecimal.ZERO) <= 0) {
                break;
            }

            BigDecimal valorDevidoParcela = parcela.getValor().subtract(parcela.getValorPago()).setScale(2, RoundingMode.HALF_UP);
            BigDecimal valorAPagarNestaParcela = valorRestantePagamento.min(valorDevidoParcela);

            Pagamento novoPagamento = new Pagamento(
                    UUID.randomUUID().toString(), parcela, valorAPagarNestaParcela, dto.tipo(),
                    dto.dataPagamento(), dto.observacoes(), usuario, false, null, Instant.now()
            );
            pagamentosGerados.add(novoPagamento);

            parcela.setValorPago(parcela.getValorPago().add(valorAPagarNestaParcela));
            statusCalculatorService.atualizarStatusParcela(parcela, dto.dataPagamento());

            Promissoria promissoria = parcelaRepository.findPromissoriaByParcelaId(parcela.getId()).get();
            promissoria.setValorPago(promissoria.getValorPago().add(valorAPagarNestaParcela));
            statusCalculatorService.atualizarStatusPromissoria(promissoria);

            valorRestantePagamento = valorRestantePagamento.subtract(valorAPagarNestaParcela).setScale(2, RoundingMode.HALF_UP);
        }

        pagamentoRepository.saveAll(pagamentosGerados);

        if (!parcelasEmAberto.isEmpty()) {
            verificarEDesbloquearCliente(parcelasEmAberto.get(0).getPromissoria().getCliente());
        }

        return pagamentosGerados.stream()
                .map(PagamentoMapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    /**
     * Lista o histórico completo de pagamentos de um cliente, com ordenação.
     * @param clienteId O ID do cliente.
     * @param pageable Objeto com as informações de paginação e ordenação vindas do controller.
     * @return Uma página de DTOs de pagamento.
     */
    @Transactional(readOnly = true)
    public Page<PagamentoResponseDTO> listarPagamentosPorCliente(String clienteId, Pageable pageable) {
        Page<Pagamento> pagamentosPage = pagamentoRepository.findByClienteId(clienteId, pageable);

        return pagamentosPage.map(pagamento -> {
            PagamentoResponseDTO dto = PagamentoMapper.toResponseDTO(pagamento);
            return dto;
        });
    }

    /**
     * Lista todos os pagamentos do sistema de forma paginada, com filtros dinâmicos.
     * @param dataInicial Filtro para data de pagamento a partir de (inclusivo).
     * @param dataFinal Filtro para data de pagamento até (inclusivo).
     * @param valorMinimo Filtro para valor de pagamento a partir de (inclusivo).
     * @param valorMaximo Filtro para valor de pagamento até (inclusivo).
     * @param tipo Filtro para um tipo de pagamento específico.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de DTOs de pagamentos que correspondem aos filtros.
     */
    @Transactional(readOnly = true)
    public Page<PagamentoResponseDTO> listarTodosPagamentos(
            String nomeCliente,
            Instant dataInicial,
            Instant dataFinal,
            BigDecimal valorMinimo,
            BigDecimal valorMaximo,
            TipoPagamento tipo,
            Pageable pageable) {
        
        Specification<Pagamento> spec = (root, query, criteriaBuilder) -> criteriaBuilder.conjunction();

        if (nomeCliente != null && !nomeCliente.isBlank()) {
            spec = spec.and(pagamentoSpecification.comNomeClienteContendo(nomeCliente));
        }
        if (dataInicial != null) {
            spec = spec.and(pagamentoSpecification.comDataAPartirDe(dataInicial));
        }
        if (dataFinal != null) {
            spec = spec.and(pagamentoSpecification.comDataAte(dataFinal));
        }
        if (valorMinimo != null) {
            spec = spec.and(pagamentoSpecification.comValorMinimo(valorMinimo));
        }
        if (valorMaximo != null) {
            spec = spec.and(pagamentoSpecification.comValorMaximo(valorMaximo));
        }
        if (tipo != null) {
            spec = spec.and(pagamentoSpecification.comTipo(tipo));
        }
        
        Page<Pagamento> pagamentosPage = pagamentoRepository.findAll(spec, pageable);

        return pagamentosPage.map(PagamentoMapper::toResponseDTO);
    }
    
    /**
     * Verifica se o cliente pode ser desbloqueado após um pagamento.
     * O cliente será desbloqueado se:
     * - Tiver 1 ou menos parcelas em atraso
     * - E o saldo em atraso não exceder o limite de crédito
     * 
     * @param cliente O cliente a ser verificado
     */
    private void verificarEDesbloquearCliente(Cliente cliente) {
        if (cliente.isElegivel()) {
            return; // Já está desbloqueado
        }
        
        // Recarrega o cliente do banco para ter dados atualizados
        Cliente clienteAtualizado = clienteRepository.findById(cliente.getId())
                .orElseThrow(() -> new RuntimeException("Cliente não encontrado"));
        
        // Verifica quantas parcelas em atraso o cliente tem
        Long parcelasAtrasadas = parcelaRepository.countParcelasAtrasadasPorCliente(clienteAtualizado.getId());
        
        // Verifica o saldo em atraso
        BigDecimal saldoAtrasado = promissoriaRepository.getSaldoAtrasadoPorCliente(clienteAtualizado.getId());
        if (saldoAtrasado == null) saldoAtrasado = BigDecimal.ZERO;
        
        // Desbloqueia se tiver 1 ou menos parcelas em atraso E saldo não exceder limite
        if ((parcelasAtrasadas == null || parcelasAtrasadas <= 1) && 
            saldoAtrasado.compareTo(clienteAtualizado.getLimiteDeCredito()) <= 0) {
            clienteAtualizado.setElegivel(true);
            // Reseta o flag de desbloqueio manual, pois a situação foi resolvida naturalmente
            clienteAtualizado.setDesbloqueioManual(false);
            clienteRepository.save(clienteAtualizado);
        }
    }
    
    /**
     * Verifica se o cliente deve ser bloqueado após um estorno.
     * O cliente será bloqueado se:
     * - Tiver 2 ou mais parcelas em atraso
     * - OU o saldo em atraso exceder o limite de crédito
     * 
     * @param cliente O cliente a ser verificado
     */
    private void verificarEBloquearCliente(Cliente cliente) {
        if (!cliente.isElegivel()) {
            return; // Já está bloqueado
        }
        
        // Recarrega o cliente do banco para ter dados atualizados
        Cliente clienteAtualizado = clienteRepository.findById(cliente.getId())
                .orElseThrow(() -> new RuntimeException("Cliente não encontrado"));
        
        // Verifica quantas parcelas em atraso o cliente tem
        Long parcelasAtrasadas = parcelaRepository.countParcelasAtrasadasPorCliente(clienteAtualizado.getId());
        boolean bloquearPorParcelas = parcelasAtrasadas != null && parcelasAtrasadas >= 2;
        
        // Verifica o saldo em atraso
        BigDecimal saldoAtrasado = promissoriaRepository.getSaldoAtrasadoPorCliente(clienteAtualizado.getId());
        if (saldoAtrasado == null) saldoAtrasado = BigDecimal.ZERO;
        boolean bloquearPorSaldo = saldoAtrasado.compareTo(clienteAtualizado.getLimiteDeCredito()) > 0;
        
        // Bloqueia se qualquer uma das condições for verdadeira
        if (bloquearPorParcelas || bloquearPorSaldo) {
            clienteAtualizado.setElegivel(false);
            // Reseta o flag de desbloqueio manual ao bloquear por novo débito
            clienteAtualizado.setDesbloqueioManual(false);
            clienteRepository.save(clienteAtualizado);
        }
    }
}
