package com.Promissoria_Condicional.service;

import com.promissoria_condicional.model.Parcela;
import com.promissoria_condicional.model.Promissoria;
import com.promissoria_condicional.model.enums.StatusPromissoria;
import com.promissoria_condicional.service.StatusCalculatorService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Testes unitários abrangentes para o StatusCalculatorService.
 * 
 * Estes testes cobrem todas as regras de negócio críticas para cálculo de status
 * de parcelas e promissórias, garantindo consistência em todos os cenários.
 */
@DisplayName("StatusCalculatorService - Testes de Status")
class StatusCalculatorServiceTest {

    private StatusCalculatorService statusCalculatorService;
    private static final ZoneId ZONE_BRAZIL = ZoneId.of("America/Sao_Paulo");

    @BeforeEach
    void setUp() {
        statusCalculatorService = new StatusCalculatorService();
    }

    // ==================== HELPER METHODS ====================

    /**
     * Cria uma parcela de teste com os parâmetros especificados.
     */
    private Parcela criarParcela(int numero, BigDecimal valor, BigDecimal valorPago, 
                                  LocalDate dataVencimento, StatusPromissoria status) {
        return new Parcela(
            UUID.randomUUID().toString(),
            null, // promissoria será setada depois
            numero,
            valor,
            valorPago,
            dataVencimento,
            status,
            Instant.now(),
            Instant.now()
        );
    }

    /**
     * Cria uma promissória de teste com parcelas.
     */
    private Promissoria criarPromissoria(BigDecimal valorTotal, BigDecimal valorPago,
                                          List<Parcela> parcelas, StatusPromissoria status) {
        Promissoria promissoria = new Promissoria(
            UUID.randomUUID().toString(),
            null, // cliente não é necessário para estes testes
            valorTotal,
            valorPago,
            LocalDate.now(),
            parcelas.isEmpty() ? LocalDate.now().plusMonths(1) :
                parcelas.get(parcelas.size() - 1).getDataVencimento(),
            status,
            null,
            new ArrayList<>(parcelas),
            1,
            Instant.now(),
            Instant.now()
        );
        
        // Vincula as parcelas à promissória
        for (Parcela p : promissoria.getParcelas()) {
            p.setPromissoria(promissoria);
        }
        
        return promissoria;
    }

    /**
     * Converte LocalDate para Instant usando timezone do Brasil.
     */
    private Instant toInstant(LocalDate date) {
        return date.atStartOfDay(ZONE_BRAZIL).toInstant();
    }

    // ==================== TESTES DE PARCELA ====================

    @Nested
    @DisplayName("Testes de Status de Parcela")
    class ParcelaStatusTests {

        @Test
        @DisplayName("Parcela com valor pago igual ao valor total e pagamento em dia deve ser PAGA")
        void parcelaPagaEmDia() {
            LocalDate vencimento = LocalDate.now().plusDays(10);
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela, toInstant(LocalDate.now()));
            
            assertEquals(StatusPromissoria.PAGA, parcela.getStatus(),
                "Parcela paga em dia deve ter status PAGA");
        }

        @Test
        @DisplayName("Parcela com valor pago maior que o valor total e pagamento em dia deve ser PAGA")
        void parcelaPagaComValorExcedente() {
            LocalDate vencimento = LocalDate.now().plusDays(10);
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("150.00"), 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela, toInstant(LocalDate.now()));
            
            assertEquals(StatusPromissoria.PAGA, parcela.getStatus(),
                "Parcela com pagamento excedente em dia deve ter status PAGA");
        }

        @Test
        @DisplayName("Parcela paga após o vencimento deve ser PAGA_COM_ATRASO")
        void parcelaPagaComAtraso() {
            LocalDate vencimento = LocalDate.now().minusDays(5);
            LocalDate dataPagamento = LocalDate.now();
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela, toInstant(dataPagamento));
            
            assertEquals(StatusPromissoria.PAGA_COM_ATRASO, parcela.getStatus(),
                "Parcela paga após vencimento deve ter status PAGA_COM_ATRASO");
        }

        @Test
        @DisplayName("Parcela não paga e vencida deve ser ATRASADA")
        void parcelaAtrasada() {
            LocalDate vencimento = LocalDate.now().minusDays(1);
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela);
            
            assertEquals(StatusPromissoria.ATRASADA, parcela.getStatus(),
                "Parcela não paga e vencida deve ter status ATRASADA");
        }

        @Test
        @DisplayName("Parcela não paga e não vencida deve ser PENDENTE")
        void parcelaPendente() {
            LocalDate vencimento = LocalDate.now().plusDays(10);
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                           vencimento, StatusPromissoria.ATRASADA);
            
            statusCalculatorService.atualizarStatusParcela(parcela);
            
            assertEquals(StatusPromissoria.PENDENTE, parcela.getStatus(),
                "Parcela não paga e não vencida deve ter status PENDENTE");
        }

        @Test
        @DisplayName("Parcela parcialmente paga e vencida deve ser ATRASADA")
        void parcelaParcialmentePagaEVencida() {
            LocalDate vencimento = LocalDate.now().minusDays(1);
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("50.00"), 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela);
            
            assertEquals(StatusPromissoria.ATRASADA, parcela.getStatus(),
                "Parcela parcialmente paga e vencida deve ter status ATRASADA");
        }

        @Test
        @DisplayName("Parcela parcialmente paga e não vencida deve ser PENDENTE")
        void parcelaParcialmentePagaENaoVencida() {
            LocalDate vencimento = LocalDate.now().plusDays(10);
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("50.00"), 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela);
            
            assertEquals(StatusPromissoria.PENDENTE, parcela.getStatus(),
                "Parcela parcialmente paga e não vencida deve ter status PENDENTE");
        }

        @Test
        @DisplayName("Parcela paga exatamente na data de vencimento deve ser PAGA")
        void parcelaPagaNoVencimento() {
            LocalDate vencimento = LocalDate.now();
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                           vencimento, StatusPromissoria.PENDENTE);
            
            statusCalculatorService.atualizarStatusParcela(parcela, toInstant(vencimento));
            
            assertEquals(StatusPromissoria.PAGA, parcela.getStatus(),
                "Parcela paga exatamente no vencimento deve ter status PAGA");
        }

        @Test
        @DisplayName("Parcela nula não deve causar exceção")
        void parcelaNula() {
            assertDoesNotThrow(() -> statusCalculatorService.atualizarStatusParcela(null),
                "Parcela nula não deve causar exceção");
        }
    }

    // ==================== TESTES DE PROMISSÓRIA ====================

    @Nested
    @DisplayName("Testes de Status de Promissória")
    class PromissoriaStatusTests {

        @Test
        @DisplayName("Promissória totalmente paga com parcelas em dia deve ser PAGA")
        void promissoriaPagaEmDia() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.PAGA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PAGA);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now(), StatusPromissoria.PAGA);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), new BigDecimal("300.00"),
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.PAGA, promissoria.getStatus(),
                "Promissória totalmente paga com parcelas em dia deve ter status PAGA");
        }

        @Test
        @DisplayName("Promissória totalmente paga com última parcela paga com atraso deve ser PAGA_COM_ATRASO")
        void promissoriaPagaComAtraso() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.PAGA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PAGA);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusDays(10), StatusPromissoria.PAGA_COM_ATRASO);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), new BigDecimal("300.00"),
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.PAGA_COM_ATRASO, promissoria.getStatus(),
                "Promissória com última parcela paga com atraso deve ter status PAGA_COM_ATRASO");
        }

        @Test
        @DisplayName("REGRA CRÍTICA: Promissória com última parcela PENDENTE NUNCA pode ser ATRASADA")
        void promissoriaComUltimaParcelaPendenteNuncaAtrasada() {
            // Cenário: Parcelas intermediárias atrasadas, mas última pendente
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.ATRASADA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.ATRASADA);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), BigDecimal.ZERO,
                List.of(p1, p2, p3), StatusPromissoria.ATRASADA // Começa com status errado
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "REGRA CRÍTICA: Promissória com última parcela PENDENTE deve ser PENDENTE, não ATRASADA");
        }

        @Test
        @DisplayName("Promissória com última parcela ATRASADA deve ser ATRASADA")
        void promissoriaComUltimaParcelaAtrasada() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.PAGA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PAGA);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusDays(5), StatusPromissoria.ATRASADA);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), new BigDecimal("200.00"),
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.ATRASADA, promissoria.getStatus(),
                "Promissória com última parcela ATRASADA deve ter status ATRASADA");
        }

        @Test
        @DisplayName("Promissória com todas as parcelas pendentes deve ser PENDENTE")
        void promissoriaComTodasParcelasPendentes() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(2), StatusPromissoria.PENDENTE);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(3), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), BigDecimal.ZERO,
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Promissória com todas as parcelas pendentes deve ter status PENDENTE");
        }

        @Test
        @DisplayName("Promissória sem parcelas deve ser PENDENTE")
        void promissoriaSemParcelas() {
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), BigDecimal.ZERO,
                List.of(), StatusPromissoria.ATRASADA
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Promissória sem parcelas deve ter status PENDENTE");
        }

        @Test
        @DisplayName("Promissória nula não deve causar exceção")
        void promissoriaNula() {
            assertDoesNotThrow(() -> statusCalculatorService.atualizarStatusPromissoria(null),
                "Promissória nula não deve causar exceção");
        }
    }

    // ==================== TESTES DE CONSISTÊNCIA ====================

    @Nested
    @DisplayName("Testes de Detecção de Inconsistências")
    class ConsistenciaTests {

        @Test
        @DisplayName("Detecta inconsistência: promissória ATRASADA com última parcela PENDENTE")
        void detectaInconsistenciaAtrasadaComPendente() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.ATRASADA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("200.00"), BigDecimal.ZERO,
                List.of(p1, p2), StatusPromissoria.ATRASADA // Status inconsistente!
            );
            
            assertTrue(statusCalculatorService.existeInconsistencia(promissoria),
                "Deve detectar inconsistência quando promissória está ATRASADA mas última parcela está PENDENTE");
        }

        @Test
        @DisplayName("Detecta inconsistência: promissória quitada com status PENDENTE")
        void detectaInconsistenciaQuitadaPendente() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PAGA);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("100.00"), new BigDecimal("100.00"),
                List.of(p1), StatusPromissoria.PENDENTE // Status inconsistente!
            );
            
            assertTrue(statusCalculatorService.existeInconsistencia(promissoria),
                "Deve detectar inconsistência quando promissória quitada tem status PENDENTE");
        }

        @Test
        @DisplayName("Detecta inconsistência: promissória não quitada com status PAGA")
        void detectaInconsistenciaNaoQuitadaPaga() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("50.00"), 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("100.00"), new BigDecimal("50.00"),
                List.of(p1), StatusPromissoria.PAGA // Status inconsistente!
            );
            
            assertTrue(statusCalculatorService.existeInconsistencia(promissoria),
                "Deve detectar inconsistência quando promissória não quitada tem status PAGA");
        }

        @Test
        @DisplayName("Não detecta inconsistência em promissória consistente")
        void naoDetectaInconsistenciaEmPromissoriaConsistente() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("100.00"), BigDecimal.ZERO,
                List.of(p1), StatusPromissoria.PENDENTE
            );
            
            assertFalse(statusCalculatorService.existeInconsistencia(promissoria),
                "Não deve detectar inconsistência em promissória com status consistente");
        }

        @Test
        @DisplayName("Corrige automaticamente inconsistência ao atualizar status")
        void corrigeInconsistenciaAutomaticamente() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.ATRASADA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("200.00"), BigDecimal.ZERO,
                List.of(p1, p2), StatusPromissoria.ATRASADA // Status inconsistente!
            );
            
            // Verifica que existe inconsistência antes
            assertTrue(statusCalculatorService.existeInconsistencia(promissoria));
            
            // Atualiza o status
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            // Verifica que a inconsistência foi corrigida
            assertFalse(statusCalculatorService.existeInconsistencia(promissoria),
                "A inconsistência deve ser corrigida após atualização de status");
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Status deve ser corrigido para PENDENTE");
        }
    }

    // ==================== TESTES DE RECÁLCULO COMPLETO ====================

    @Nested
    @DisplayName("Testes de Recálculo Completo")
    class RecalculoTests {

        @Test
        @DisplayName("Recalcula todos os status corretamente")
        void recalculaTodosOsStatus() {
            // Cenário: Parcelas com status desatualizados
            // P1: Paga, mas vencida (sem data de pagamento = assume hoje = PAGA_COM_ATRASO)
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.PENDENTE);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusDays(5), StatusPromissoria.PENDENTE); // Deveria ser ATRASADA
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.ATRASADA); // Deveria ser PENDENTE
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), new BigDecimal("100.00"),
                List.of(p1, p2, p3), StatusPromissoria.PAGA // Status totalmente errado
            );
            
            statusCalculatorService.recalcularTodosStatus(promissoria);
            
            // Verifica status das parcelas
            // P1: Como não temos a data original do pagamento, recalculamos com hoje
            // Como hoje > vencimento, fica PAGA_COM_ATRASO
            assertEquals(StatusPromissoria.PAGA_COM_ATRASO, p1.getStatus(), 
                "P1 deve ser PAGA_COM_ATRASO (recálculo sem data = assume hoje)");
            assertEquals(StatusPromissoria.ATRASADA, p2.getStatus(), "P2 deve ser ATRASADA");
            assertEquals(StatusPromissoria.PENDENTE, p3.getStatus(), "P3 deve ser PENDENTE");
            
            // Verifica status da promissória (última parcela é PENDENTE)
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Promissória deve ser PENDENTE pois última parcela é PENDENTE");
        }

        @Test
        @DisplayName("Recálculo não falha com promissória nula")
        void recalculoComPromissoriaNula() {
            assertDoesNotThrow(() -> statusCalculatorService.recalcularTodosStatus(null),
                "Recálculo com promissória nula não deve causar exceção");
        }
    }

    // ==================== TESTES DE VERIFICAÇÃO DE VENCIMENTO ====================

    @Nested
    @DisplayName("Testes de Verificação de Vencimento")
    class VencimentoTests {

        @Test
        @DisplayName("Parcela não paga e vencida é considerada vencida")
        void parcelaNaoPagaEVencidaEhVencida() {
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                           LocalDate.now().minusDays(1), StatusPromissoria.ATRASADA);
            
            assertTrue(statusCalculatorService.isParcelaVencida(parcela),
                "Parcela não paga e vencida deve ser considerada vencida");
        }

        @Test
        @DisplayName("Parcela paga não é considerada vencida")
        void parcelaPagaNaoEhVencida() {
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                           LocalDate.now().minusDays(1), StatusPromissoria.PAGA);
            
            assertFalse(statusCalculatorService.isParcelaVencida(parcela),
                "Parcela paga não deve ser considerada vencida");
        }

        @Test
        @DisplayName("Parcela pendente não vencida não é considerada vencida")
        void parcelaPendenteNaoVencidaNaoEhVencida() {
            Parcela parcela = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                           LocalDate.now().plusDays(1), StatusPromissoria.PENDENTE);
            
            assertFalse(statusCalculatorService.isParcelaVencida(parcela),
                "Parcela pendente não vencida não deve ser considerada vencida");
        }

        @Test
        @DisplayName("Verifica se última parcela da promissória está vencida")
        void verificaUltimaParcelaVencida() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PAGA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusDays(1), StatusPromissoria.ATRASADA);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("200.00"), new BigDecimal("100.00"),
                List.of(p1, p2), StatusPromissoria.ATRASADA
            );
            
            assertTrue(statusCalculatorService.isUltimaParcelaVencida(promissoria),
                "Deve identificar que última parcela está vencida");
        }
    }

    // ==================== TESTES DE CENÁRIOS COMPLEXOS ====================

    @Nested
    @DisplayName("Testes de Cenários Complexos")
    class CenariosComplexosTests {

        @Test
        @DisplayName("Pagamento parcial em várias parcelas")
        void pagamentoParcialEmVariasParcelas() {
            // Cenário: Cliente pagou parte de cada parcela
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("50.00"), 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.PENDENTE);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), new BigDecimal("30.00"), 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PENDENTE);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), new BigDecimal("20.00"), 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), new BigDecimal("100.00"),
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.recalcularTodosStatus(promissoria);
            
            // P1 e P2 estão vencidas e não pagas completamente = ATRASADA
            assertEquals(StatusPromissoria.ATRASADA, p1.getStatus());
            assertEquals(StatusPromissoria.ATRASADA, p2.getStatus());
            // P3 ainda não venceu = PENDENTE
            assertEquals(StatusPromissoria.PENDENTE, p3.getStatus());
            // Última parcela é PENDENTE, então promissória é PENDENTE
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus());
        }

        @Test
        @DisplayName("Promissória com apenas uma parcela")
        void promissoriaComApenasUmaParcela() {
            Parcela p1 = criarParcela(1, new BigDecimal("500.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("500.00"), BigDecimal.ZERO,
                List.of(p1), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Promissória com única parcela pendente deve ser PENDENTE");
        }

        @Test
        @DisplayName("Todas as parcelas pagas exceto a última que está vencida")
        void todasPagasExcetoUltimaVencida() {
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(3), StatusPromissoria.PAGA);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), new BigDecimal("100.00"), 
                                      LocalDate.now().minusMonths(2), StatusPromissoria.PAGA);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusDays(10), StatusPromissoria.ATRASADA);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), new BigDecimal("200.00"),
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            
            assertEquals(StatusPromissoria.ATRASADA, promissoria.getStatus(),
                "Promissória com última parcela atrasada deve ser ATRASADA");
        }

        @Test
        @DisplayName("Simulação de fluxo completo de pagamento")
        void simulacaoFluxoCompletoPagamento() {
            // Estado inicial: todas pendentes
            Parcela p1 = criarParcela(1, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().minusMonths(1), StatusPromissoria.PENDENTE);
            Parcela p2 = criarParcela(2, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now(), StatusPromissoria.PENDENTE);
            Parcela p3 = criarParcela(3, new BigDecimal("100.00"), BigDecimal.ZERO, 
                                      LocalDate.now().plusMonths(1), StatusPromissoria.PENDENTE);
            
            Promissoria promissoria = criarPromissoria(
                new BigDecimal("300.00"), BigDecimal.ZERO,
                List.of(p1, p2, p3), StatusPromissoria.PENDENTE
            );
            
            // Recalcula status inicial
            statusCalculatorService.recalcularTodosStatus(promissoria);
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Estado inicial: PENDENTE");
            
            // Simula pagamento da primeira parcela
            p1.setValorPago(new BigDecimal("100.00"));
            promissoria.setValorPago(new BigDecimal("100.00"));
            statusCalculatorService.atualizarStatusParcela(p1, Instant.now());
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            assertEquals(StatusPromissoria.PAGA_COM_ATRASO, p1.getStatus(), 
                "P1 paga após vencimento");
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Promissória ainda PENDENTE");
            
            // Simula pagamento da segunda parcela em dia
            p2.setValorPago(new BigDecimal("100.00"));
            promissoria.setValorPago(new BigDecimal("200.00"));
            statusCalculatorService.atualizarStatusParcela(p2, Instant.now());
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            assertEquals(StatusPromissoria.PAGA, p2.getStatus(), "P2 paga em dia");
            assertEquals(StatusPromissoria.PENDENTE, promissoria.getStatus(),
                "Promissória ainda PENDENTE");
            
            // Simula pagamento da última parcela em dia
            p3.setValorPago(new BigDecimal("100.00"));
            promissoria.setValorPago(new BigDecimal("300.00"));
            statusCalculatorService.atualizarStatusParcela(p3, Instant.now());
            statusCalculatorService.atualizarStatusPromissoria(promissoria);
            assertEquals(StatusPromissoria.PAGA, p3.getStatus(), "P3 paga em dia");
            assertEquals(StatusPromissoria.PAGA, promissoria.getStatus(),
                "Promissória PAGA (última parcela foi paga em dia)");
        }
    }
}
