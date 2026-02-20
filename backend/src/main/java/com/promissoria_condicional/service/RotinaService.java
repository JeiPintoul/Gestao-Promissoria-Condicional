package com.promissoria_condicional.service;

import com.promissoria_condicional.model.Cliente;
import com.promissoria_condicional.model.Condicional;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.StatusCondicional;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import com.promissoria_condicional.repository.ClienteRepository;
import com.promissoria_condicional.repository.CondicionalRepository;
import com.promissoria_condicional.repository.PagamentoRepository;
import com.promissoria_condicional.repository.ParcelaRepository;
import com.promissoria_condicional.repository.PromissoriaRepository;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Serviço para executar rotinas automáticas do sistema,
 * tanto na inicialização quanto de forma agendada.
 */
@Service
@RequiredArgsConstructor
public class RotinaService {

    private static final Logger logger = LoggerFactory.getLogger(RotinaService.class);

    private final ParcelaRepository parcelaRepository;
    private final CondicionalRepository condicionalRepository;
    private final PromissoriaRepository promissoriaRepository;
    private final ClienteRepository clienteRepository;
    private final PagamentoRepository pagamentoRepository;
    private final StatusCalculatorService statusCalculatorService;

    /**
     * Este método é executado uma vez, logo após a inicialização da aplicação.
     * Garante que a verificação seja feita assim que o servidor é ligado.
     */
    @PostConstruct
    @Transactional(rollbackFor = Exception.class)
    public void verificarStatusAoIniciar() {
        logger.info("ROTINA DE INICIALIZAÇÃO: Limpando dados órfãos...");
        limparDadosOrfaos();
        
        logger.info("ROTINA DE INICIALIZAÇÃO: Verificando status de pendências...");
        atualizarStatusDePendencias();
    }

    /**
     * Este método é executado automaticamente todos os dias à meia-noite.
     * A expressão CRON "0 0 0 * * ?" significa (segundo, minuto, hora, dia, mês, dia da semana).
     */
    @Scheduled(cron = "0 0 0 * * ?")
    @Transactional(rollbackFor = Exception.class)
    public void verificarStatusAMeiaNoite() {
        logger.info("ROTINA AGENDADA (00:00): Verificando status de pendências...");
        atualizarStatusDePendencias();
    }

    /*
     * Lógica central para atualizar o status de todas as pendências.
     */
    public void atualizarStatusDePendencias() {
        LocalDate hoje = LocalDate.now();

        atualizarParcelasEVincularPromissorias(hoje);
        atualizarCondicionais(hoje);
        verificarEBloquearClientes();

        logger.info("Rotina de atualização de status finalizada.");
    }

    private void atualizarParcelasEVincularPromissorias(LocalDate hoje) {
        List<Promissoria> promissoriasComParcelasPendentes = promissoriaRepository
                .findByParcelasStatusIn(List.of(StatusPromissoria.PENDENTE));
        
        if (promissoriasComParcelasPendentes.isEmpty()) {
            logger.info("ROTINA: Nenhuma promissória com parcelas pendentes encontrada para verificar.");
            return;
        }
        
        int parcelasAtualizadas = 0;
        int promissoriasAtualizadas = 0;

        for (Promissoria promissoria : promissoriasComParcelasPendentes) {
            StatusPromissoria statusAnteriorPromissoria = promissoria.getStatus();
            
            // Conta parcelas que mudarão de status
            long parcelasQueVaoMudar = promissoria.getParcelas().stream()
                    .filter(p -> p.getStatus() == StatusPromissoria.PENDENTE)
                    .filter(p -> hoje.isAfter(p.getDataVencimento()))
                    .count();
            
            // Recalcula todos os status
            statusCalculatorService.recalcularTodosStatus(promissoria);
            
            parcelasAtualizadas += parcelasQueVaoMudar;
            
            if (statusAnteriorPromissoria != promissoria.getStatus()) {
                promissoriasAtualizadas++;
            }
            
            // Salva a promissória (cascata atualiza as parcelas)
            if (parcelasQueVaoMudar > 0 || statusAnteriorPromissoria != promissoria.getStatus()) {
                promissoriaRepository.save(promissoria);
            }
        }
        
        if (parcelasAtualizadas > 0) {
            logger.info("ROTINA: {} parcelas foram atualizadas para o status ATRASADA.", parcelasAtualizadas);
        } else {
            logger.info("ROTINA: Nenhuma parcela pendente precisou ser atualizada.");
        }
        
        if (promissoriasAtualizadas > 0) {
            logger.info("ROTINA: {} promissórias tiveram seu status atualizado.", promissoriasAtualizadas);
        }
    }

    private void atualizarCondicionais(LocalDate hoje) {
        List<Condicional> condicionaisVencidas = condicionalRepository.findCondicionaisAbertasVencidas(hoje);
        if (condicionaisVencidas.isEmpty()) {
            logger.info("ROTINA: Nenhuma condicional em aberto encontrada para atualizar.");
            return;
        }

        for (Condicional condicional : condicionaisVencidas) {
            condicional.setStatus(StatusCondicional.VENCIDA);
        }

        condicionalRepository.saveAll(condicionaisVencidas);
        logger.info("ROTINA: {} condicionais foram atualizadas para o status VENCIDA.", condicionaisVencidas.size());
    }

    private void verificarEBloquearClientes() {
        logger.info("ROTINA: Verificando elegibilidade de clientes...");
        List<Cliente> clientesAtivos = clienteRepository.findAll();
        int clientesBloqueados = 0;

        for (Cliente cliente : clientesAtivos) {
            if (!cliente.isElegivel()) continue;

            // CRÍTICO: Respeita desbloqueios manuais - se um gerente desbloqueou,
            // não bloqueia automaticamente na rotina
            if (cliente.isDesbloqueioManual()) {
                logger.debug("Cliente '{}' tem desbloqueio manual. Pulando verificação automática.", 
                            cliente.getNome());
                continue;
            }

            // Regra 1: Bloquear se o saldo em atraso exceder o limite de crédito
            BigDecimal saldoAtrasado = promissoriaRepository.getSaldoAtrasadoPorCliente(cliente.getId());
            if (saldoAtrasado == null) saldoAtrasado = BigDecimal.ZERO;

            boolean bloquearPorSaldo = saldoAtrasado.compareTo(cliente.getLimiteDeCredito()) > 0;

            // Regra 2: Bloquear se tiver 2 ou mais parcelas em atraso
            Long parcelasAtrasadas = parcelaRepository.countParcelasAtrasadasPorCliente(cliente.getId());
            boolean bloquearPorParcelas = parcelasAtrasadas != null && parcelasAtrasadas >= 2;

            if (bloquearPorSaldo || bloquearPorParcelas) {
                cliente.setElegivel(false);
                cliente.setDesbloqueioManual(false); // Reseta o flag ao bloquear
                clienteRepository.save(cliente);
                clientesBloqueados++;
                
                String motivo = bloquearPorSaldo && bloquearPorParcelas 
                    ? "dívida excessiva e " + parcelasAtrasadas + " parcelas em atraso"
                    : bloquearPorSaldo 
                        ? "dívida excessiva"
                        : parcelasAtrasadas + " parcelas em atraso";
                
                logger.warn("Cliente '{}' (ID: {}) foi bloqueado automaticamente por {}.",
                            cliente.getNome(), cliente.getId(), motivo);
            }
        }

        if (clientesBloqueados > 0) {
            logger.info("ROTINA: {} clientes foram bloqueados automaticamente.", clientesBloqueados);
        } else {
            logger.info("ROTINA: Nenhum cliente precisou ser bloqueado.");
        }
    }
    
    /**
     * Limpa registros órfãos no banco de dados para manter a integridade.
     * Isso inclui pagamentos que referenciam parcelas que não existem mais.
     */
    private void limparDadosOrfaos() {
        try {
            List<String> orphanIds = pagamentoRepository.findOrphanPagamentoIds();
            if (orphanIds.isEmpty()) {
                logger.info("ROTINA: Nenhum dado órfão encontrado para limpeza.");
                return;
            }
            pagamentoRepository.deleteAllByIdIn(orphanIds);
            logger.warn("ROTINA: {} pagamentos órfãos foram removidos do banco de dados.", orphanIds.size());
        } catch (Exception e) {
            logger.error("ROTINA: Erro ao limpar dados órfãos: {}", e.getMessage());
        }
    }

}
