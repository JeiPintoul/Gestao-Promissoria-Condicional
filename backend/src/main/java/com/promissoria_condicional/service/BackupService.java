package com.promissoria_condicional.service;

import com.promissoria_condicional.config.DatabaseConfig;
import com.promissoria_condicional.model.Configuracoes;
import com.promissoria_condicional.repository.ConfiguracoesRepository;
import jakarta.annotation.PostConstruct;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.lang.NonNull;
import org.springframework.scheduling.annotation.SchedulingConfigurer;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

/**
 * Serviço responsável por criar e gerenciar backups do banco de dados.
 * 
 * <p>O caminho do banco é obtido diretamente do {@link DatabaseConfig},
 * garantindo que o backup seja feito do arquivo correto.</p>
 * 
 * <p>O diretório de backup pode ser definido via variável de ambiente BACKUP_PATH
 * (útil para Docker) ou usa "backup" relativo ao diretório de trabalho.</p>
 */
@Service
@RequiredArgsConstructor
public class BackupService implements SchedulingConfigurer {

    private static final Logger logger = LoggerFactory.getLogger(BackupService.class);
    
    private final ConfiguracoesRepository configuracoesRepository;
    private final DatabaseConfig databaseConfig;

    // Diretório de backup: variável de ambiente ou padrão "backup"
    private static final String BACKUP_DIR = resolveBackupDir();
    private static final int MAX_BACKUP_DAYS = 7;
    
    /**
     * Resolve o diretório de backup.
     * Usa variável de ambiente BACKUP_PATH se definida, senão usa "backup".
     */
    private static String resolveBackupDir() {
        String envPath = System.getenv("BACKUP_PATH");
        if (envPath != null && !envPath.isBlank()) {
            return envPath;
        }
        return "backup";
    }

    /**
     * Este método é chamado pelo Spring para configurar as tarefas agendadas.
     * Ele permite que o intervalo seja dinâmico, baseado no que está no banco de dados.
     */
    @Override
    public void configureTasks(@NonNull ScheduledTaskRegistrar taskRegistrar) {
        // Busca o intervalo de backup do banco de dados.
        Integer intervaloHoras = configuracoesRepository.findById("DEFAULT")
                .map(Configuracoes::getBackupIntervaloHoras)
                .orElse(0);

        // Se o intervalo for maior que 0, agenda a tarefa.
        if (intervaloHoras != null && intervaloHoras > 0) {
            taskRegistrar.addFixedRateTask(() -> {
                logger.info("Executando backup periódico agendado...");
                try {
                    criarBackup();
                } catch (IOException e) {
                    logger.error("!!! FALHA NO BACKUP PERIÓDICO AGENDADO !!!", e);
                }
            }, Duration.ofHours(intervaloHoras));
            logger.info("Backup periódico agendado para ser executado a cada {} hora(s).", intervaloHoras);
        } else {
            logger.info("Backup periódico está desativado nas configurações.");
        }
    }

    /**
     * Executa o backup na inicialização da aplicação, independentemente do agendamento.
     */
    @PostConstruct
    public void executarBackupAoIniciar() {
        try {
            logger.info("INICIANDO ROTINA DE BACKUP NA INICIALIZAÇÃO...");
            limparBackupsAntigos();
            criarBackup();
            logger.info("ROTINA DE BACKUP NA INICIALIZAÇÃO FINALIZADA.");
        } catch (IOException e) {
            logger.error("!!! FALHA CRÍTICA NO BACKUP DE INICIALIZAÇÃO !!!", e);
        }
    }

    private void criarBackup() throws IOException {
        String dbFilePath = databaseConfig.getResolvedDbPath();
        Path sourcePath = Paths.get(dbFilePath);

        if (!Files.exists(sourcePath)) {
            logger.warn("Ficheiro do banco de dados '{}' não encontrado. Backup ignorado.", dbFilePath);
            return;
        }

        // Extrai apenas o nome do arquivo para usar no backup
        String dbFileName = sourcePath.getFileName().toString();

        String hojeDir = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE);
        Path todayBackupPath = Paths.get(BACKUP_DIR, hojeDir);
        Files.createDirectories(todayBackupPath);

        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH'h'mm'm'ss's'"));
        String backupFileName = String.format("backup-%s-%s", timestamp, dbFileName);
        Path destinationPath = todayBackupPath.resolve(backupFileName);

        Files.copy(sourcePath, destinationPath, StandardCopyOption.REPLACE_EXISTING);
        logger.info("Backup criado com sucesso em: {}", destinationPath);
    }

    private void limparBackupsAntigos() throws IOException {
        Path backupRoot = Paths.get(BACKUP_DIR);
        if (!Files.exists(backupRoot)) {
            return; // Nenhuma pasta de backup para limpar.
        }

        try (Stream<Path> dateDirs = Files.list(backupRoot).filter(Files::isDirectory)) {
            List<Path> sortedDirs = dateDirs
                    .sorted(Comparator.comparing(path -> LocalDate.parse(path.getFileName().toString())))
                    .toList();

            if (sortedDirs.size() >= MAX_BACKUP_DAYS) {
                int dirsToDeleteCount = sortedDirs.size() - MAX_BACKUP_DAYS + 1;
                for (int i = 0; i < dirsToDeleteCount; i++) {
                    Path oldDir = sortedDirs.get(i);
                    logger.warn("Limpando backup antigo: {}", oldDir);
                    try (Stream<Path> files = Files.walk(oldDir)) {
                        files.sorted(Comparator.reverseOrder()).forEach(path -> {
                            try {
                                Files.delete(path);
                            } catch (IOException e) {
                                logger.error("Falha ao deletar o ficheiro de backup antigo: {}", path, e);
                            }
                        });
                    }
                }
            }
        }
    }
}
