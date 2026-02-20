package com.promissoria_condicional.service;

import com.promissoria_condicional.dto.condicional.BuscaCondicionalResponseDTO;
import com.promissoria_condicional.dto.condicional.CondicionalRequestDTO;
import com.promissoria_condicional.dto.condicional.CondicionalResponseDTO;
import com.promissoria_condicional.dto.condicional.CondicionalUpdateRequestDTO;
import com.promissoria_condicional.dto.condicional.FinalizarCondicionalRequestDTO;
import com.promissoria_condicional.dto.item.ItemRequestDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaRequestDTO;
import com.promissoria_condicional.dto.promissoria.PromissoriaResponseDTO;
import com.promissoria_condicional.exception.ResourceNotFoundException;
import com.promissoria_condicional.mapper.CondicionalMapper;
import com.promissoria_condicional.model.Cliente;
import com.promissoria_condicional.model.Condicional;
import com.promissoria_condicional.model.Item;
import com.promissoria_condicional.model.enums.StatusCondicional;
import com.promissoria_condicional.model.enums.StatusItem;
import com.promissoria_condicional.repository.ClienteRepository;
import com.promissoria_condicional.repository.CondicionalRepository;
import com.promissoria_condicional.repository.PromissoriaRepository;
import com.promissoria_condicional.repository.ParcelaRepository;
import com.promissoria_condicional.repository.specification.CondicionalSpecification;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Contém a lógica de negócio para operações relacionadas a Condicionais.
 * 
 * <p>Este serviço gerencia o ciclo de vida completo das condicionais,
 * desde a criação até a finalização com geração de promissórias.</p>
 */
@Service
@RequiredArgsConstructor
public class CondicionalService {

    private final CondicionalRepository condicionalRepository;
    private final ClienteRepository clienteRepository;
    private final PromissoriaRepository promissoriaRepository;
    private final ParcelaRepository parcelaRepository;
    private final PromissoriaService promissoriaService;
    private final CondicionalSpecification condicionalSpecification;

    /**
     * Cria uma nova condicional com base nos itens fornecidos.
     * 
     * <p>O valor total é calculado automaticamente a partir da soma de
     * (valorUnitario × quantidade) de cada item.</p>
     * 
     * @param dto Os dados da nova condicional, incluindo a lista de itens
     * @return Um DTO com os dados da condicional criada
     * @throws ResourceNotFoundException se o cliente não for encontrado
     * @throws IllegalStateException se o cliente não estiver elegível ou se não houver itens
     */
    @Transactional(rollbackFor = Exception.class)
    public CondicionalResponseDTO criarCondicional(CondicionalRequestDTO dto) {
        Cliente cliente = clienteRepository.findById(dto.clienteId())
                .orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado com o ID: " + dto.clienteId()));

        verificarEAtualizarElegibilidade(cliente);
        
        if (!cliente.isElegivel()) {
            throw new IllegalStateException("Este cliente não está elegível para novas condicionais.");
        }
        if (dto.itens() == null || dto.itens().isEmpty()) {
            throw new IllegalStateException("Uma condicional deve ter pelo menos um item.");
        }

        BigDecimal valorTotalCondicional = dto.itens().stream()
                .map(ItemRequestDTO::valorTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Condicional novaCondicional = new Condicional(
                UUID.randomUUID().toString(), cliente, dto.dataRetirada(), dto.dataLimiteDevolucao(),
                new ArrayList<>(), valorTotalCondicional, StatusCondicional.ABERTA, null,
                Instant.now(), Instant.now()
        );

        List<Item> itens = dto.itens().stream().map(itemDto ->
            new Item(
                UUID.randomUUID().toString(),
                novaCondicional,
                itemDto.descricaoProduto(),
                itemDto.valorUnitario(),
                itemDto.codigoProduto(),
                itemDto.quantidade(),
                StatusItem.COM_CLIENTE
            )
        ).collect(Collectors.toList());
        novaCondicional.setItens(itens);

        Condicional condicionalSalva = condicionalRepository.save(novaCondicional);
        return CondicionalMapper.toResponseDTO(condicionalSalva);
    }

    /**
     * Lista todas as condicionais do sistema de forma paginada e com filtros.
     * @param statusFiltro Filtro opcional pelo status da condicional.
     * @param dataLimiteAte Filtro opcional pela data limite de devolução.
     * @param pageable Objeto com as informações de paginação e ordenação.
     * @return Uma página de DTOs de busca de condicionais.
     */
    @Transactional(readOnly = true)
    public Page<BuscaCondicionalResponseDTO> listarTodasCondicionais(StatusCondicional statusFiltro, LocalDate dataLimiteAte, Pageable pageable) {
        Specification<Condicional> spec = (root, query, criteriaBuilder) -> criteriaBuilder.conjunction();

        if (statusFiltro != null) {
            spec = spec.and(condicionalSpecification.comStatus(statusFiltro));
        }
        if (dataLimiteAte != null) {
            spec = spec.and(condicionalSpecification.comDataLimiteAte(dataLimiteAte));
        }

        return condicionalRepository.findAll(spec, pageable)
                .map(CondicionalMapper::toBuscaResponseDTO);
    }

    /**
     * Lista todas as condicionais de um cliente específico.
     * @param clienteId O ID do cliente.
     * @return Uma lista de DTOs das condicionais.
     */
    @Transactional(readOnly = true)
    public List<CondicionalResponseDTO> listarCondicionaisPorCliente(String clienteId) {
        if (!clienteRepository.existsById(clienteId)) {
            throw new ResourceNotFoundException("Cliente não encontrado com o ID: " + clienteId);
        }
        return condicionalRepository.findByClienteId(clienteId).stream()
                .map(CondicionalMapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    /**
     * Busca uma única condicional pelo seu ID.
     * @param id O ID da condicional.
     * @return Um DTO com os dados detalhados da condicional.
     */
    @Transactional(readOnly = true)
    public CondicionalResponseDTO buscarCondicionalPorId(String id) {
        Condicional condicional = condicionalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Condicional não encontrada com o ID: " + id));
        return CondicionalMapper.toResponseDTO(condicional);
    }

    /**
     * Atualiza os dados de uma condicional existente.
     * @param id O ID da condicional a ser atualizada.
     * @param dto Os novos dados para a condicional.
     * @return Os dados da condicional após a atualização.
     */
    @Transactional(rollbackFor = Exception.class)
    public CondicionalResponseDTO atualizarCondicional(String id, CondicionalUpdateRequestDTO dto) {
        Condicional condicionalExistente = condicionalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Condicional não encontrada com o ID: " + id));

        if (condicionalExistente.getStatus() == StatusCondicional.FINALIZADA) {
            throw new IllegalStateException("Não é possível alterar uma condicional que já foi finalizada.");
        }

        if (dto.dataLimiteDevolucao().isBefore(condicionalExistente.getDataRetirada())) {
            throw new IllegalStateException("A data limite de devolução não pode ser anterior à data de retirada.");
        }

        condicionalExistente.setDataLimiteDevolucao(dto.dataLimiteDevolucao());

        Condicional condicionalAtualizada = condicionalRepository.saveAndFlush(condicionalExistente);

        return CondicionalMapper.toResponseDTO(condicionalAtualizada);
    }

    /**
     * Deleta uma condicional do sistema.
     * 
     * <p>Se a condicional gerou uma promissória, a promissória também será deletada
     * em cascata (incluindo parcelas e pagamentos).</p>
     * 
     * @param id O ID da condicional a ser deletada.
     */
    @Transactional(rollbackFor = Exception.class)
    public void deletarCondicional(String id) {
        Condicional condicional = condicionalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Condicional não encontrada com o ID: " + id));

        if (condicional.getPromissoriaGeradaId() != null) {
            promissoriaRepository.findById(condicional.getPromissoriaGeradaId()).ifPresent(promissoria -> {
                promissoriaRepository.delete(promissoria);
            });
        }

        condicionalRepository.delete(condicional);
    }

    /**
     * Adiciona novos itens a uma condicional existente que está aberta.
     * 
     * <p>Verifica o limite de crédito antes de adicionar os itens.</p>
     * 
     * @param condicionalId O ID da condicional a ser modificada
     * @param novosItensDto A lista de novos itens a serem adicionados
     * @return O DTO da condicional atualizada com os novos itens
     * @throws ResourceNotFoundException se a condicional não for encontrada
     * @throws IllegalStateException se a condicional não estiver aberta ou limite excedido
     */
    @Transactional(rollbackFor = Exception.class)
    public CondicionalResponseDTO adicionarItens(String condicionalId, List<ItemRequestDTO> novosItensDto) {
        Condicional condicional = condicionalRepository.findById(condicionalId)
                .orElseThrow(() -> new ResourceNotFoundException("Condicional não encontrada com o ID: " + condicionalId));

        if (condicional.getStatus() != StatusCondicional.ABERTA) {
            throw new IllegalStateException("Itens só podem ser adicionados a uma condicional com status ABERTA.");
        }
        if (novosItensDto == null || novosItensDto.isEmpty()) {
            throw new IllegalStateException("A lista de novos itens não pode ser vazia.");
        }

        BigDecimal valorAdicional = novosItensDto.stream()
                .map(ItemRequestDTO::valorTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal saldoDevedorAtual = promissoriaRepository.getSaldoDevedorPorCliente(condicional.getCliente().getId());
        saldoDevedorAtual = (saldoDevedorAtual == null) ? BigDecimal.ZERO : saldoDevedorAtual;
        BigDecimal novoSaldo = saldoDevedorAtual.add(condicional.getValorTotal()).add(valorAdicional);
        if (novoSaldo.compareTo(condicional.getCliente().getLimiteDeCredito()) > 0) {
            throw new IllegalStateException("Operação negada. O limite de crédito do cliente seria ultrapassado ao adicionar estes itens.");
        }

        List<Item> novosItens = novosItensDto.stream().map(itemDto ->
                new Item(
                        UUID.randomUUID().toString(),
                        condicional,
                        itemDto.descricaoProduto(),
                        itemDto.valorUnitario(),
                        itemDto.codigoProduto(),
                        itemDto.quantidade(),
                        StatusItem.COM_CLIENTE
                )
        ).collect(Collectors.toList());

        condicional.getItens().addAll(novosItens);
        condicional.setValorTotal(condicional.getValorTotal().add(valorAdicional));

        Condicional condicionalAtualizada = condicionalRepository.saveAndFlush(condicional);
        return CondicionalMapper.toResponseDTO(condicionalAtualizada);
    }
    
    /**
     * Finaliza uma condicional, marcando itens como vendidos/devolvidos e, se necessário,
     * gerando uma nova promissória para os itens vendidos.
     * 
     * <p>O valor total da venda considera a quantidade de cada item (valorUnitario × quantidade).</p>
     * 
     * <p>Os itens vendidos são automaticamente vinculados à promissória gerada,
     * permitindo rastrear quais produtos originaram a dívida.</p>
     * 
     * @param condicionalId O ID da condicional a ser finalizada
     * @param dto Contém a lista de IDs dos itens vendidos e os termos do parcelamento
     * @return O DTO da promissória gerada, ou null se nenhum item foi vendido
     * @throws ResourceNotFoundException se a condicional não for encontrada
     * @throws IllegalStateException se a condicional não estiver aberta
     */
    @Transactional(rollbackFor = Exception.class)
    public PromissoriaResponseDTO finalizarEConverter(String condicionalId, FinalizarCondicionalRequestDTO dto) {
        Condicional condicional = condicionalRepository.findById(condicionalId)
                .orElseThrow(() -> new ResourceNotFoundException("Condicional não encontrada com o ID: " + condicionalId));

        if (condicional.getStatus() != StatusCondicional.ABERTA && condicional.getStatus() != StatusCondicional.VENCIDA) {
            throw new IllegalStateException("Apenas condicionais com status ABERTA ou VENCIDA podem ser finalizadas.");
        }

        BigDecimal valorVenda = BigDecimal.ZERO;
        List<Item> itensVendidos = new ArrayList<>();
        for (Item item : condicional.getItens()) {
            if (dto.idsItensVendidos().contains(item.getId())) {
                item.setStatus(StatusItem.VENDIDO);
                valorVenda = valorVenda.add(item.getValorTotal());
                itensVendidos.add(item);
            } else {
                item.setStatus(StatusItem.DEVOLVIDO);
            }
        }

        condicional.setStatus(StatusCondicional.FINALIZADA);

        PromissoriaResponseDTO promissoriaGerada = null;

        if (valorVenda.compareTo(BigDecimal.ZERO) > 0) {
            PromissoriaRequestDTO novaPromissoriaDTO = new PromissoriaRequestDTO(
                    condicional.getCliente().getId(),
                    valorVenda,
                    LocalDate.now(),
                    dto.numeroDeParcelas(),
                    dto.intervaloEntreParcelas(),
                    dto.intervalosPorParcela(),
                    "Promissória gerada a partir da condicional ID: " + condicional.getId(),
                    null  // não vincula itens aqui, será feito depois
            );
            promissoriaGerada = promissoriaService.criarPromissoria(novaPromissoriaDTO);
            condicional.setPromissoriaGeradaId(promissoriaGerada.id());

            com.promissoria_condicional.model.Promissoria promissoria = 
                    promissoriaRepository.findById(promissoriaGerada.id())
                    .orElseThrow(() -> new ResourceNotFoundException("Promissória recém-criada não encontrada"));
            
            for (Item item : itensVendidos) {
                item.setPromissoria(promissoria);
            }
        }

        condicionalRepository.saveAndFlush(condicional);
        return promissoriaGerada;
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
     * @param cliente O cliente a ser verificado
     */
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
