package com.promissoria_condicional.service;

import com.promissoria_condicional.dto.item.ItemRequestDTO;
import com.promissoria_condicional.dto.promissoria.BuscaPromissoriaResponseDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaRequestDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaResponseDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaUpdateRequestDTO;
import com.promissoria_condicional.exception.ResourceNotFoundException;
import com.promissoria_condicional.mapper.PromissoriaMapper;
import com.promissoria_condicional.model.Cliente;
import com.promissoria_condicional.model.Condicional;
import com.promissoria_condicional.model.Item;
import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.StatusCondicional;
import com.promissoria_condicional.model.enums.StatusItem;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import com.promissoria_condicional.repository.ClienteRepository;
import com.promissoria_condicional.repository.CondicionalRepository;
import com.promissoria_condicional.repository.ParcelaRepository;
import com.promissoria_condicional.repository.PromissoriaRepository;
import com.promissoria_condicional.repository.specification.PromissoriaSpecification;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import java.util.stream.Collectors;

/**
/**
 * Contém a lógica de negócio para operações relacionadas a Promissórias.
 */
@Service
@RequiredArgsConstructor
public class PromissoriaService {

    private final PromissoriaRepository promissoriaRepository;
    private final ClienteRepository clienteRepository;
    private final CondicionalRepository condicionalRepository;
    private final ParcelaRepository parcelaRepository;
    private final PromissoriaSpecification promissoriaSpecification;
    private final PromissoriaMapper promissoriaMapper;
    private final StatusCalculatorService statusCalculatorService;

    /**
     * Cria uma nova promissória e suas parcelas associadas.
     * 
     * <p>Se a lista de itens for informada, os itens serão criados e vinculados
     * à promissória com status VENDIDO. Se o valor total não for informado,
     * será calculado a partir da soma dos itens.</p>
     * 
     * @param dto Os dados da nova promissória.
     * @return Um DTO com os dados da promissória criada.
     */
    @Transactional(rollbackFor = Exception.class)
    public PromissoriaResponseDTO criarPromissoria(PromissoriaRequestDTO dto) {
        Cliente cliente = clienteRepository.findById(dto.clienteId())
                .orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado com o ID: " + dto.clienteId()));

        verificarEAtualizarElegibilidade(cliente);
        
        if (!cliente.isElegivel()) {
            throw new IllegalStateException("Este cliente não está elegível para novas promissórias.");
        }

        BigDecimal valorTotal = dto.valorTotal();
        if ((valorTotal == null || valorTotal.compareTo(BigDecimal.ZERO) <= 0) && dto.itens() != null && !dto.itens().isEmpty()) {
            valorTotal = dto.itens().stream()
                .map(item -> {
                    int qtd = item.quantidade() != null ? item.quantidade() : 1;
                    return item.valorUnitario().multiply(BigDecimal.valueOf(qtd));
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        }
        
        if (valorTotal == null || valorTotal.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("O valor total da promissória deve ser positivo.");
        }

        BigDecimal saldoDevedorAtual = promissoriaRepository.getSaldoDevedorPorCliente(cliente.getId());
        if (saldoDevedorAtual == null) {
            saldoDevedorAtual = BigDecimal.ZERO;
        }
        BigDecimal novoSaldo = saldoDevedorAtual.add(valorTotal);
        if (novoSaldo.compareTo(cliente.getLimiteDeCredito()) > 0) {
            throw new IllegalStateException("Operação negada. O limite de crédito do cliente seria ultrapassado.");
        }

        Integer maxSequencial = promissoriaRepository.findMaxSequencialByClienteId(cliente.getId());
        int proximoSequencial = (maxSequencial == null) ? 1 : (maxSequencial + 1);

        Promissoria novaPromissoria = new Promissoria(
            UUID.randomUUID().toString(),
            cliente,
            valorTotal,
            BigDecimal.ZERO,
            dto.dataEmissao(),
            null,
            StatusPromissoria.PENDENTE,
            dto.observacoes(),
            new ArrayList<>(),
            proximoSequencial,
            Instant.now(),
            Instant.now()
        );

        if (dto.itens() != null && !dto.itens().isEmpty()) {
            List<Item> itens = criarItensParaPromissoria(dto.itens(), novaPromissoria);
            novaPromissoria.setItens(itens);
        }

        List<Parcela> parcelas;
        if (dto.intervalosPorParcela() != null && !dto.intervalosPorParcela().isEmpty()) {
            if (dto.intervalosPorParcela().size() != dto.numeroDeParcelas()) {
                throw new IllegalArgumentException(
                    "O número de intervalos personalizados (" + dto.intervalosPorParcela().size() + 
                    ") deve ser igual ao número de parcelas (" + dto.numeroDeParcelas() + ")."
                );
            }
            parcelas = gerarParcelasComIntervalosPersonalizados(novaPromissoria, dto.numeroDeParcelas(), valorTotal, dto.intervalosPorParcela());
        } else {
            int intervaloDias = (dto.intervaloEntreParcelas() != null && dto.intervaloEntreParcelas() > 0) 
                                ? dto.intervaloEntreParcelas() 
                                : 30;
            parcelas = gerarParcelas(novaPromissoria, dto.numeroDeParcelas(), valorTotal, intervaloDias);
        }
        novaPromissoria.setParcelas(parcelas);

        novaPromissoria.setDataVencimento(parcelas.get(parcelas.size() - 1).getDataVencimento());

        statusCalculatorService.recalcularTodosStatus(novaPromissoria);

        // Trata possível violação de constraint única (concorrência de sequencial)
        int attempts = 0;
        while (true) {
            try {
                Promissoria promissoriaSalva = promissoriaRepository.save(novaPromissoria);
                verificarEAtualizarElegibilidadeAposSalvar(cliente);
                return promissoriaMapper.toResponseDTO(promissoriaSalva);
            } catch (DataIntegrityViolationException ex) {
                attempts++;
                if (attempts >= 3) {
                    throw ex;
                }
                Integer novoMax = promissoriaRepository.findMaxSequencialByClienteId(cliente.getId());
                int novoSequencial = (novoMax == null) ? 1 : (novoMax + 1);
                novaPromissoria.setSequencial(novoSequencial);
            }
        }
    }

    /**
     * Busca todas as promissórias de um cliente específico.
     * @param clienteId O ID do cliente.
     * @return Uma lista de DTOs detalhados das promissórias do cliente.
     */
    @Transactional(readOnly = true)
    public List<PromissoriaResponseDTO> listarPromissoriasPorCliente(String clienteId) {
        if (!clienteRepository.existsById(clienteId)) {
            throw new ResourceNotFoundException("Cliente não encontrado com o ID: " + clienteId);
        }
    return promissoriaRepository.findByClienteId(clienteId).stream()
        .map(promissoriaMapper::toResponseDTO)
        .collect(Collectors.toList());
    }

    /**
     * Busca uma única promissória pelo seu ID.
     * @param id O ID da promissória.
     * @return Um DTO detalhado da promissória encontrada.
     */
    @Transactional(readOnly = true)
    public PromissoriaResponseDTO buscarPromissoriaPorId(String id) {
        Promissoria promissoria = promissoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Promissória não encontrada com o ID: " + id));
    return promissoriaMapper.toResponseDTO(promissoria);
    }
    
    /**
     * Lista todas as promissórias do sistema de forma paginada e com filtros dinâmicos.
     * @param statusFiltro Filtro opcional pelo status da promissória.
     * @param dataVencimentoAte Filtro opcional para buscar promissórias que vencem até esta data.
     * @param dataEmissaoDe Filtro opcional para buscar promissórias emitidas a partir desta data.
     * @param dataEmissaoAte Filtro opcional para buscar promissórias emitidas até esta data.
     * @param valorMinimo Filtro opcional para o valor total mínimo.
     * @param valorMaximo Filtro opcional para o valor total máximo.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de DTOs leves com o nome do cliente para exibição.
     */
    @Transactional(readOnly = true)
    public Page<BuscaPromissoriaResponseDTO> listarTodasPromissorias(
            StatusPromissoria statusFiltro, LocalDate dataVencimentoAte,
            LocalDate dataEmissaoDe, LocalDate dataEmissaoAte,
            BigDecimal valorMinimo, BigDecimal valorMaximo, Pageable pageable) {

        Specification<Promissoria> spec = (root, query, criteriaBuilder) -> criteriaBuilder.conjunction();

        // Adiciona os filtros dinamicamente
        if (statusFiltro != null) {
            spec = spec.and(promissoriaSpecification.comStatus(statusFiltro));
        }
        if (dataVencimentoAte != null) {
            spec = spec.and(promissoriaSpecification.comVencimentoAte(dataVencimentoAte));
        }
        if (dataEmissaoDe != null) {
            spec = spec.and(promissoriaSpecification.comEmissaoAPartirDe(dataEmissaoDe));
        }
        if (dataEmissaoAte != null) {
            spec = spec.and(promissoriaSpecification.comEmissaoAte(dataEmissaoAte));
        }
        if (valorMinimo != null) {
            spec = spec.and(promissoriaSpecification.comValorMinimo(valorMinimo));
        }
        if (valorMaximo != null) {
            spec = spec.and(promissoriaSpecification.comValorMaximo(valorMaximo));
        }

    return promissoriaRepository.findAll(spec, pageable)
        .map(promissoriaMapper::toBuscaResponseDTO);

    }

    /**
     * Atualiza os dados de uma promissória existente.
     * @param id O ID da promissória a ser atualizada.
     * @param dto Os novos dados para a promissória.
     * @return Os dados da promissória após a atualização.
     */
    @Transactional(rollbackFor = Exception.class)
    public PromissoriaResponseDTO atualizarPromissoria(String id, PromissoriaUpdateRequestDTO dto) {
        Promissoria promissoriaExistente = promissoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Promissória não encontrada com o ID: " + id));

        promissoriaExistente.setObservacoes(dto.observacoes());
        
        // Se uma nova data de vencimento for fornecida e for diferente da atual, recalcula as parcelas.
        if (dto.dataVencimento() != null && !dto.dataVencimento().equals(promissoriaExistente.getDataVencimento())) {
            recalcularDatasVencimentoParcelas(promissoriaExistente, dto.dataVencimento());
            promissoriaExistente.setDataVencimento(dto.dataVencimento());
        }

    Promissoria promissoriaAtualizada = promissoriaRepository.saveAndFlush(promissoriaExistente);
    return promissoriaMapper.toResponseDTO(promissoriaAtualizada);
    }

    /**
     * Deleta uma promissória do sistema.
     * 
     * <p>Exclusão em cascata: remove a promissória, suas parcelas e todos os pagamentos associados.
     * Se a promissória foi gerada a partir de uma condicional, a condicional é "resetada":
     * o campo promissoriaGeradaId é limpo e os itens voltam ao status DEVOLVIDO.</p>
     * 
     * @param id O ID da promissória a ser deletada.
     */
    @Transactional(rollbackFor = Exception.class)
    public void deletarPromissoria(String id) {
        Promissoria promissoria = promissoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Promissória não encontrada com o ID: " + id));

        // Se essa promissória foi gerada de uma condicional, reseta a condicional
        Condicional condicionalOrigem = condicionalRepository.findByPromissoriaGeradaId(id);
        if (condicionalOrigem != null) {
            condicionalOrigem.setPromissoriaGeradaId(null);
            condicionalOrigem.setStatus(StatusCondicional.FINALIZADA); // Mantém como finalizada
            // Atualiza status dos itens para DEVOLVIDO (já que a promissória está sendo excluída)
            condicionalOrigem.getItens().forEach(item -> item.setStatus(StatusItem.DEVOLVIDO));
            condicionalRepository.save(condicionalOrigem);
        }

        // Exclusão em cascata: JPA remove automaticamente parcelas e pagamentos
        // devido às configurações de cascade e orphanRemoval
        promissoriaRepository.delete(promissoria);
    }

    /**
     * Método auxiliar privado para criar itens a partir dos DTOs de requisição.
     * 
     * <p>Os itens são criados com status VENDIDO, pois em uma promissória os
     * itens já foram vendidos (diferente de uma condicional onde ficam RESERVADO).</p>
     * 
     * @param itensDTO A lista de DTOs dos itens a serem criados.
     * @param promissoria A promissória à qual os itens serão associados.
     * @return A lista de entidades Item criadas.
     */
    private List<Item> criarItensParaPromissoria(List<ItemRequestDTO> itensDTO, Promissoria promissoria) {
        return itensDTO.stream()
            .map(dto -> new Item(
                UUID.randomUUID().toString(),
                null, // condicional = null (item direto na promissória)
                promissoria,
                dto.descricaoProduto(),
                dto.valorUnitario(),
                dto.codigoProduto(),
                dto.quantidade(),
                StatusItem.VENDIDO
            ))
            .collect(Collectors.toList());
    }

    /**
     * Método auxiliar privado para gerar a lista de parcelas de uma nova promissória.
     * 
     * A lógica de divisão concentra os centavos na primeira parcela (entrada):
     * - A partir da segunda parcela, o valor é truncado para o inteiro (sem centavos)
     * - A primeira parcela recebe o valor restante, absorvendo todos os centavos
     * 
     * @param promissoria A promissória à qual as parcelas serão associadas.
     * @param numeroDeParcelas O número total de parcelas a serem geradas.
     * @param valorTotal O valor total a ser dividido entre as parcelas.
     * @param intervaloDias O intervalo em dias entre cada parcela.
     * 
     * Exemplo: R$ 169,89 em 3 parcelas com intervalo de 30 dias
     * - Parcelas 2 e 3: R$ 56,00 cada (169,89 / 3 = 56,63 truncado = 56)
     * - Parcela 1: R$ 169,89 - (2 × 56,00) = R$ 57,89
     * - Vencimentos: +30 dias, +60 dias, +90 dias a partir da data de emissão
     */
    private List<Parcela> gerarParcelas(Promissoria promissoria, int numeroDeParcelas, BigDecimal valorTotal, int intervaloDias) {
        if (numeroDeParcelas <= 0) {
            throw new IllegalArgumentException("O número de parcelas deve ser maior que zero.");
        }

        List<Parcela> parcelas = new ArrayList<>();
        
        if (numeroDeParcelas == 1) {
            // Caso especial: uma única parcela recebe o valor total
            Parcela parcela = new Parcela(
                    UUID.randomUUID().toString(), promissoria, 1, valorTotal, BigDecimal.ZERO,
                    promissoria.getDataEmissao().plusDays(intervaloDias), StatusPromissoria.PENDENTE, Instant.now(), Instant.now()
            );
            parcelas.add(parcela);
            return parcelas;
        }

        // Calcula o valor base truncado (sem centavos) para as parcelas a partir da segunda
        BigDecimal valorBase = valorTotal.divide(new BigDecimal(numeroDeParcelas), 0, RoundingMode.DOWN);
        
        // Calcula o valor da primeira parcela (entrada) que absorve todos os centavos
        BigDecimal somaDemaisParcelas = valorBase.multiply(new BigDecimal(numeroDeParcelas - 1));
        BigDecimal valorPrimeiraParcela = valorTotal.subtract(somaDemaisParcelas);

        // Cria a primeira parcela (entrada) com os centavos concentrados
        Parcela primeiraParcela = new Parcela(
                UUID.randomUUID().toString(), promissoria, 1, valorPrimeiraParcela, BigDecimal.ZERO,
                promissoria.getDataEmissao().plusDays(intervaloDias), StatusPromissoria.PENDENTE, Instant.now(), Instant.now()
        );
        parcelas.add(primeiraParcela);

        // Cria as demais parcelas com valor inteiro (sem centavos)
        for (int i = 2; i <= numeroDeParcelas; i++) {
            Parcela parcela = new Parcela(
                    UUID.randomUUID().toString(), promissoria, i, valorBase, BigDecimal.ZERO,
                    promissoria.getDataEmissao().plusDays((long) intervaloDias * i), StatusPromissoria.PENDENTE, Instant.now(), Instant.now()
            );
            parcelas.add(parcela);
        }
        
        return parcelas;
    }

    /**
     * Método auxiliar privado para gerar parcelas com intervalos personalizados.
     * 
     * A lógica de divisão de valores é a mesma do método gerarParcelas:
     * - As parcelas a partir da segunda têm valor truncado (sem centavos)
     * - A primeira parcela absorve todos os centavos
     * 
     * IMPORTANTE: Cada intervalo representa o número de dias entre a parcela ANTERIOR e a atual.
     * Os intervalos são ACUMULATIVOS a partir da data de emissão.
     * 
     * @param promissoria A promissória à qual as parcelas serão associadas.
     * @param numeroDeParcelas O número total de parcelas a serem geradas.
     * @param valorTotal O valor total a ser dividido entre as parcelas.
     * @param intervalosPorParcela Lista de intervalos em dias entre parcelas consecutivas.
     * 
     * Exemplo: R$ 169,89 em 3 parcelas com intervalos [15, 30, 20]
     * - Parcelas 2 e 3: R$ 56,00 cada
     * - Parcela 1: R$ 57,89
     * - Vencimentos: 
     *   - Parcela 1: dataEmissao + 15 dias (primeiro intervalo)
     *   - Parcela 2: dataEmissao + 15 + 30 = 45 dias (acumulado)
     *   - Parcela 3: dataEmissao + 15 + 30 + 20 = 65 dias (acumulado)
     */
    private List<Parcela> gerarParcelasComIntervalosPersonalizados(Promissoria promissoria, int numeroDeParcelas, 
                                                                     BigDecimal valorTotal, List<Integer> intervalosPorParcela) {
        if (numeroDeParcelas <= 0) {
            throw new IllegalArgumentException("O número de parcelas deve ser maior que zero.");
        }

        List<Parcela> parcelas = new ArrayList<>();
        
        if (numeroDeParcelas == 1) {
            // Caso especial: uma única parcela recebe o valor total
            Parcela parcela = new Parcela(
                    UUID.randomUUID().toString(), promissoria, 1, valorTotal, BigDecimal.ZERO,
                    promissoria.getDataEmissao().plusDays(intervalosPorParcela.get(0)), StatusPromissoria.PENDENTE, Instant.now(), Instant.now()
            );
            parcelas.add(parcela);
            return parcelas;
        }

        // Calcula o valor base truncado (sem centavos) para as parcelas a partir da segunda
        BigDecimal valorBase = valorTotal.divide(new BigDecimal(numeroDeParcelas), 0, RoundingMode.DOWN);
        
        // Calcula o valor da primeira parcela (entrada) que absorve todos os centavos
        BigDecimal somaDemaisParcelas = valorBase.multiply(new BigDecimal(numeroDeParcelas - 1));
        BigDecimal valorPrimeiraParcela = valorTotal.subtract(somaDemaisParcelas);

        // Acumula os dias para calcular a data de vencimento de cada parcela
        long diasAcumulados = 0;

        // Cria a primeira parcela (entrada) com os centavos concentrados
        diasAcumulados += intervalosPorParcela.get(0);
        Parcela primeiraParcela = new Parcela(
                UUID.randomUUID().toString(), promissoria, 1, valorPrimeiraParcela, BigDecimal.ZERO,
                promissoria.getDataEmissao().plusDays(diasAcumulados), StatusPromissoria.PENDENTE, Instant.now(), Instant.now()
        );
        parcelas.add(primeiraParcela);

        // Cria as demais parcelas com valor inteiro (sem centavos)
        for (int i = 2; i <= numeroDeParcelas; i++) {
            diasAcumulados += intervalosPorParcela.get(i - 1);
            Parcela parcela = new Parcela(
                    UUID.randomUUID().toString(), promissoria, i, valorBase, BigDecimal.ZERO,
                    promissoria.getDataEmissao().plusDays(diasAcumulados), StatusPromissoria.PENDENTE, Instant.now(), Instant.now()
            );
            parcelas.add(parcela);
        }
        
        return parcelas;
    }

    /**
     * Método auxiliar para recalcular as datas de vencimento das parcelas pendentes
     * com base em uma nova data de vencimento final da promissória.
     * @param promissoria A promissória a ser atualizada.
     * @param novaDataVencimentoFinal A nova data final para a dívida.
     */
    private void recalcularDatasVencimentoParcelas(Promissoria promissoria, LocalDate novaDataVencimentoFinal) {
        List<Parcela> parcelasPendentes = promissoria.getParcelas().stream()
                .filter(p -> p.getStatus() == StatusPromissoria.PENDENTE || p.getStatus() == StatusPromissoria.ATRASADA)
                .sorted(Comparator.comparingInt(Parcela::getNumeroDaParcela))
                .collect(Collectors.toList());

        if (parcelasPendentes.isEmpty()) {
            return;
        }

        int totalParcelasPendentes = parcelasPendentes.size();
        parcelasPendentes.get(totalParcelasPendentes - 1).setDataVencimento(novaDataVencimentoFinal);

        // Trabalha de trás para frente: cada parcela é definida como 1 mês antes da seguinte
        for (int i = totalParcelasPendentes - 2; i >= 0; i--) {
            Parcela parcelaAtual = parcelasPendentes.get(i);
            Parcela parcelaSeguinte = parcelasPendentes.get(i + 1);
            parcelaAtual.setDataVencimento(parcelaSeguinte.getDataVencimento().minusMonths(1));
        }

        statusCalculatorService.recalcularTodosStatus(promissoria);
        verificarEAtualizarElegibilidadeAposSalvar(promissoria.getCliente());
    }
    
    /**
     * Verifica e atualiza a elegibilidade do cliente após salvar uma promissória.
     * Este método deve ser chamado após a promissória ser salva e seus status recalculados.
     * 
     * @param cliente O cliente cuja elegibilidade deve ser verificada
     */
    private void verificarEAtualizarElegibilidadeAposSalvar(Cliente cliente) {
        // Recarrega o cliente do banco para ter os dados mais atualizados
        Cliente clienteAtualizado = clienteRepository.findById(cliente.getId())
                .orElseThrow(() -> new RuntimeException("Cliente não encontrado"));
        
        verificarEAtualizarElegibilidade(clienteAtualizado);
    }

    /**
     * Verifica a elegibilidade de um cliente em tempo real, considerando:
     * <ul>
     *   <li>Se o cliente está marcado como elegível</li>
     *   <li>Se o saldo em atraso excede o limite de crédito</li>
     *   <li>Se o cliente possui 2 ou mais parcelas em atraso</li>
     * </ul>
     * 
     * <p>Se o cliente não estiver elegível conforme as regras, seu status é atualizado
     * imediatamente no banco de dados.</p>
     * 
     * <p><b>IMPORTANTE:</b> Respeita desbloqueios manuais. Se o cliente foi desbloqueado
     * manualmente por um gerente/proprietário, NÃO bloqueia automaticamente mesmo que
     * as condições de bloqueio sejam atendidas.</p>
     * 
     * @param cliente O cliente a ser verificado
     */
    private void verificarEAtualizarElegibilidade(Cliente cliente) {
        if (!cliente.isElegivel()) {
            return; // Já está bloqueado, não precisa verificar
        }

        // CRÍTICO: Se foi desbloqueado manualmente, respeita a decisão do gerente
        // e não re-bloqueia automaticamente
        if (cliente.isDesbloqueioManual()) {
            return;
        }

        // Regra 1: Verifica se o saldo em atraso excede o limite de crédito
        BigDecimal saldoAtrasado = promissoriaRepository.getSaldoAtrasadoPorCliente(cliente.getId());
        if (saldoAtrasado == null) saldoAtrasado = BigDecimal.ZERO;
        boolean bloquearPorSaldo = saldoAtrasado.compareTo(cliente.getLimiteDeCredito()) > 0;

        // Regra 2: Verifica se tem 2 ou mais parcelas em atraso
        Long parcelasAtrasadas = parcelaRepository.countParcelasAtrasadasPorCliente(cliente.getId());
        boolean bloquearPorParcelas = parcelasAtrasadas != null && parcelasAtrasadas >= 2;

        if (bloquearPorSaldo || bloquearPorParcelas) {
            cliente.setElegivel(false);
            cliente.setDesbloqueioManual(false); // Reseta o flag ao bloquear
            clienteRepository.save(cliente);
        }
    }
    
}
