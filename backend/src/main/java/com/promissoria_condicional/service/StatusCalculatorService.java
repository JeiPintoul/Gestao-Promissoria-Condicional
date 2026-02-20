package com.promissoria_condicional.service;

import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;

/**
 * Serviço utilitário que centraliza toda a lógica de cálculo de status
 * para Parcelas e Promissórias.
 * 
 * <p><b>IMPORTANTE:</b> Este serviço é a ÚNICA fonte de verdade para cálculos de status.
 * Nenhum outro código deve manipular status de parcelas ou promissórias diretamente.</p>
 * 
 * <p><b>Regras de Negócio Unificadas:</b></p>
 * 
 * <h3>Para Parcelas:</h3>
 * <ul>
 *   <li><b>PAGA:</b> valorPago >= valor E dataPagamento <= dataVencimento</li>
 *   <li><b>PAGA_COM_ATRASO:</b> valorPago >= valor E dataPagamento > dataVencimento</li>
 *   <li><b>ATRASADA:</b> valorPago < valor E hoje > dataVencimento</li>
 *   <li><b>PENDENTE:</b> valorPago < valor E hoje <= dataVencimento</li>
 * </ul>
 * 
 * <h3>Para Promissórias (Regra Principal):</h3>
 * <ul>
 *   <li><b>PAGA:</b> valorPago >= valorTotal E última parcela não é PAGA_COM_ATRASO</li>
 *   <li><b>PAGA_COM_ATRASO:</b> valorPago >= valorTotal E última parcela é PAGA_COM_ATRASO</li>
 *   <li><b>ATRASADA:</b> valorPago < valorTotal E última parcela está ATRASADA</li>
 *   <li><b>PENDENTE:</b> valorPago < valorTotal E última parcela está PENDENTE</li>
 * </ul>
 * 
 * <p><b>Regra Crítica:</b> Uma promissória NUNCA pode ter status ATRASADA se sua
 * última parcela estiver PENDENTE. O status da promissória SEMPRE deriva do status
 * da última parcela, não da data de vencimento diretamente.</p>
 */
@Service
public class StatusCalculatorService {

    private static final Logger logger = LoggerFactory.getLogger(StatusCalculatorService.class);
    private static final ZoneId ZONE_BRAZIL = ZoneId.of("America/Sao_Paulo");

    /**
     * Atualiza o status de uma parcela com base no valor pago e na data do pagamento.
     * 
     * @param parcela A parcela a ter o status atualizado.
     * @param dataPagamento A data efetiva do pagamento (quando o dinheiro foi recebido).
     *                      Se null, usa a data atual para verificação de atraso.
     */
    public void atualizarStatusParcela(Parcela parcela, Instant dataPagamento) {
        if (parcela == null) {
            logger.warn("Tentativa de atualizar status de parcela nula ignorada.");
            return;
        }

        LocalDate hoje = LocalDate.now(ZONE_BRAZIL);
        LocalDate dataVencimento = parcela.getDataVencimento();
        StatusPromissoria statusAnterior = parcela.getStatus();
        StatusPromissoria novoStatus;
        
        // Parcela está quitada (valorPago >= valor)?
        if (parcela.getValorPago().compareTo(parcela.getValor()) >= 0) {
            // Determina se foi paga com atraso baseando-se na data REAL do pagamento
            LocalDate dataPagamentoLocal = (dataPagamento != null) 
                ? dataPagamento.atZone(ZONE_BRAZIL).toLocalDate()
                : hoje;
            
            if (dataPagamentoLocal.isAfter(dataVencimento)) {
                novoStatus = StatusPromissoria.PAGA_COM_ATRASO;
            } else {
                novoStatus = StatusPromissoria.PAGA;
            }
        } else {
            // Parcela não quitada: verifica se está atrasada
            if (hoje.isAfter(dataVencimento)) {
                novoStatus = StatusPromissoria.ATRASADA;
            } else {
                novoStatus = StatusPromissoria.PENDENTE;
            }
        }
        
        parcela.setStatus(novoStatus);
        
        if (statusAnterior != novoStatus) {
            logger.debug("Status da parcela {} alterado: {} -> {}", 
                parcela.getId(), statusAnterior, novoStatus);
        }
    }

    /**
     * Atualiza o status de uma parcela sem considerar data de pagamento específica.
     * Útil para recálculos em rotinas ou ao alterar datas de vencimento.
     * 
     * @param parcela A parcela a ter o status atualizado.
     */
    public void atualizarStatusParcela(Parcela parcela) {
        atualizarStatusParcela(parcela, null);
    }

    /**
     * Atualiza o status de uma promissória com base no estado de suas parcelas.
     * 
     * <p><b>REGRA CRÍTICA:</b> O status da promissória é SEMPRE derivado do status
     * da sua ÚLTIMA parcela. Se a última parcela está PENDENTE, a promissória
     * DEVE estar PENDENTE. Se a última parcela está ATRASADA, a promissória
     * DEVE estar ATRASADA.</p>
     * 
     * <p>Esta é uma regra de negócio fundamental que garante consistência visual
     * entre o que o usuário vê nas parcelas e o status geral da promissória.</p>
     * 
     * @param promissoria A promissória a ter o status atualizado.
     */
    public void atualizarStatusPromissoria(Promissoria promissoria) {
        if (promissoria == null) {
            logger.warn("Tentativa de atualizar status de promissória nula ignorada.");
            return;
        }

        List<Parcela> parcelas = promissoria.getParcelas();
        if (parcelas == null || parcelas.isEmpty()) {
            logger.warn("Promissória {} sem parcelas, definindo status como PENDENTE.", promissoria.getId());
            promissoria.setStatus(StatusPromissoria.PENDENTE);
            return;
        }

        // Encontra a última parcela (maior número)
        Parcela ultimaParcela = parcelas.stream()
                .max(Comparator.comparingInt(Parcela::getNumeroDaParcela))
                .orElse(null);

        StatusPromissoria statusAnterior = promissoria.getStatus();
        StatusPromissoria novoStatus = calcularStatusPromissoria(promissoria, ultimaParcela);
        
        promissoria.setStatus(novoStatus);
        
        if (statusAnterior != novoStatus) {
            logger.info("Status da promissória {} alterado: {} -> {} (última parcela: {})", 
                promissoria.getId(), statusAnterior, novoStatus, ultimaParcela.getStatus());
        }
        
        // Validação de consistência redundante (defesa em profundidade)
        validarConsistenciaStatus(promissoria, ultimaParcela);
    }

    /**
     * Calcula o status apropriado para a promissória baseado nas regras de negócio.
     * 
     * @param promissoria A promissória sendo avaliada.
     * @param ultimaParcela A última parcela da promissória.
     * @return O status calculado para a promissória.
     */
    private StatusPromissoria calcularStatusPromissoria(Promissoria promissoria, Parcela ultimaParcela) {
        StatusPromissoria statusUltimaParcela = ultimaParcela.getStatus();
        boolean promissoriaQuitada = promissoria.getValorPago().compareTo(promissoria.getValorTotal()) >= 0;

        // CASO 1: Promissória totalmente paga
        if (promissoriaQuitada) {
            // Herda o status "com atraso" se a última parcela foi paga com atraso
            if (statusUltimaParcela == StatusPromissoria.PAGA_COM_ATRASO) {
                return StatusPromissoria.PAGA_COM_ATRASO;
            }
            return StatusPromissoria.PAGA;
        }

        // CASO 2: Promissória NÃO totalmente paga - o status deriva da última parcela
        // REGRA CRÍTICA: O status da promissória ESPELHA o status da última parcela
        switch (statusUltimaParcela) {
            case ATRASADA:
                return StatusPromissoria.ATRASADA;
            case PAGA:
            case PAGA_COM_ATRASO:
                // Se a última parcela já foi paga mas a promissória não está quitada,
                // significa que o valor pago ainda não atingiu o valorTotal.
                // Isso pode acontecer com pagamentos parciais.
                // Neste caso, verificamos o status das parcelas não pagas.
                return calcularStatusParcelasNaoPagas(promissoria);
            case PENDENTE:
            default:
                return StatusPromissoria.PENDENTE;
        }
    }

    /**
     * Calcula o status baseado nas parcelas ainda não pagas quando a última
     * parcela já foi paga mas o valor total da promissória ainda não foi atingido.
     */
    private StatusPromissoria calcularStatusParcelasNaoPagas(Promissoria promissoria) {
        LocalDate hoje = LocalDate.now(ZONE_BRAZIL);
        
        // Verifica se existe alguma parcela não paga e vencida
        boolean existeParcelaAtrasada = promissoria.getParcelas().stream()
                .filter(p -> p.getStatus() != StatusPromissoria.PAGA && 
                            p.getStatus() != StatusPromissoria.PAGA_COM_ATRASO)
                .anyMatch(p -> hoje.isAfter(p.getDataVencimento()));
        
        return existeParcelaAtrasada ? StatusPromissoria.ATRASADA : StatusPromissoria.PENDENTE;
    }

    /**
     * Validação de consistência redundante para garantir que não haja estados inválidos.
     * Esta é uma verificação de "defesa em profundidade".
     * 
     * @param promissoria A promissória a validar.
     * @param ultimaParcela A última parcela da promissória.
     */
    private void validarConsistenciaStatus(Promissoria promissoria, Parcela ultimaParcela) {
        StatusPromissoria statusPromissoria = promissoria.getStatus();
        StatusPromissoria statusUltimaParcela = ultimaParcela.getStatus();
        boolean promissoriaQuitada = promissoria.getValorPago().compareTo(promissoria.getValorTotal()) >= 0;

        // VALIDAÇÃO 1: Se última parcela está PENDENTE e promissória não quitada,
        // promissória NÃO PODE estar ATRASADA
        if (!promissoriaQuitada && 
            statusUltimaParcela == StatusPromissoria.PENDENTE && 
            statusPromissoria == StatusPromissoria.ATRASADA) {
            
            logger.error("INCONSISTÊNCIA DETECTADA E CORRIGIDA: Promissória {} estava ATRASADA " +
                        "mas última parcela está PENDENTE. Corrigindo para PENDENTE.", 
                        promissoria.getId());
            promissoria.setStatus(StatusPromissoria.PENDENTE);
        }

        // VALIDAÇÃO 2: Se promissória está quitada, não pode estar PENDENTE ou ATRASADA
        if (promissoriaQuitada && 
            (statusPromissoria == StatusPromissoria.PENDENTE || 
             statusPromissoria == StatusPromissoria.ATRASADA)) {
            
            StatusPromissoria statusCorreto = (statusUltimaParcela == StatusPromissoria.PAGA_COM_ATRASO) 
                ? StatusPromissoria.PAGA_COM_ATRASO 
                : StatusPromissoria.PAGA;
            
            logger.error("INCONSISTÊNCIA DETECTADA E CORRIGIDA: Promissória {} quitada estava {}. " +
                        "Corrigindo para {}.", promissoria.getId(), statusPromissoria, statusCorreto);
            promissoria.setStatus(statusCorreto);
        }

        // VALIDAÇÃO 3: Se promissória não está quitada, não pode estar PAGA
        if (!promissoriaQuitada && 
            (statusPromissoria == StatusPromissoria.PAGA || 
             statusPromissoria == StatusPromissoria.PAGA_COM_ATRASO)) {
            
            logger.error("INCONSISTÊNCIA DETECTADA E CORRIGIDA: Promissória {} não quitada estava {}. " +
                        "Corrigindo baseado na última parcela.", promissoria.getId(), statusPromissoria);
            
            // Recalcula baseado na última parcela
            if (statusUltimaParcela == StatusPromissoria.ATRASADA) {
                promissoria.setStatus(StatusPromissoria.ATRASADA);
            } else {
                promissoria.setStatus(StatusPromissoria.PENDENTE);
            }
        }
    }

    /**
     * Recalcula o status de todas as parcelas de uma promissória e depois
     * atualiza o status da promissória em si.
     * 
     * <p>Útil após alterações em datas de vencimento ou em rotinas de manutenção.</p>
     * 
     * @param promissoria A promissória a ter todos os status recalculados.
     */
    public void recalcularTodosStatus(Promissoria promissoria) {
        if (promissoria == null || promissoria.getParcelas() == null) {
            logger.warn("Tentativa de recalcular status de promissória nula ou sem parcelas.");
            return;
        }

        logger.debug("Recalculando todos os status da promissória {}", promissoria.getId());
        
        // Primeiro, recalcula o status de cada parcela
        for (Parcela parcela : promissoria.getParcelas()) {
            atualizarStatusParcela(parcela);
        }
        
        // Depois, recalcula o status da promissória
        atualizarStatusPromissoria(promissoria);
    }

    /**
     * Verifica se uma parcela está vencida (não paga e com data de vencimento ultrapassada).
     * 
     * @param parcela A parcela a verificar.
     * @return true se a parcela estiver vencida.
     */
    public boolean isParcelaVencida(Parcela parcela) {
        if (parcela == null) {
            return false;
        }
        
        if (parcela.getStatus() == StatusPromissoria.PAGA || 
            parcela.getStatus() == StatusPromissoria.PAGA_COM_ATRASO) {
            return false;
        }
        
        LocalDate hoje = LocalDate.now(ZONE_BRAZIL);
        return hoje.isAfter(parcela.getDataVencimento());
    }

    /**
     * Verifica se a última parcela de uma promissória está vencida.
     * 
     * @param promissoria A promissória a verificar.
     * @return true se a última parcela estiver vencida.
     */
    public boolean isUltimaParcelaVencida(Promissoria promissoria) {
        if (promissoria == null || promissoria.getParcelas() == null) {
            return false;
        }
        
        return promissoria.getParcelas().stream()
                .max(Comparator.comparingInt(Parcela::getNumeroDaParcela))
                .map(this::isParcelaVencida)
                .orElse(false);
    }

    /**
     * Método utilitário para verificar se existe inconsistência entre o status
     * de uma promissória e suas parcelas. Útil para diagnóstico.
     * 
     * @param promissoria A promissória a verificar.
     * @return true se existir inconsistência.
     */
    public boolean existeInconsistencia(Promissoria promissoria) {
        if (promissoria == null || promissoria.getParcelas() == null || promissoria.getParcelas().isEmpty()) {
            return false;
        }

        Parcela ultimaParcela = promissoria.getParcelas().stream()
                .max(Comparator.comparingInt(Parcela::getNumeroDaParcela))
                .orElse(null);
        
        if (ultimaParcela == null) {
            return false;
        }

        StatusPromissoria statusPromissoria = promissoria.getStatus();
        StatusPromissoria statusUltimaParcela = ultimaParcela.getStatus();
        boolean promissoriaQuitada = promissoria.getValorPago().compareTo(promissoria.getValorTotal()) >= 0;

        // Verificação 1: Última parcela PENDENTE, promissória não quitada -> promissória não pode ser ATRASADA
        if (!promissoriaQuitada && 
            statusUltimaParcela == StatusPromissoria.PENDENTE && 
            statusPromissoria == StatusPromissoria.ATRASADA) {
            return true;
        }

        // Verificação 2: Promissória quitada -> não pode estar PENDENTE ou ATRASADA
        if (promissoriaQuitada && 
            (statusPromissoria == StatusPromissoria.PENDENTE || 
             statusPromissoria == StatusPromissoria.ATRASADA)) {
            return true;
        }

        // Verificação 3: Promissória não quitada -> não pode estar PAGA
        if (!promissoriaQuitada && 
            (statusPromissoria == StatusPromissoria.PAGA || 
             statusPromissoria == StatusPromissoria.PAGA_COM_ATRASO)) {
            return true;
        }

        return false;
    }
}
