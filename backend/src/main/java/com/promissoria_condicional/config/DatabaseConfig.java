package com.promissoria_condicional.config;

import org.flywaydb.core.Flyway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.DependsOn;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import javax.sql.DataSource;
import java.net.URISyntaxException;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Configuração centralizada do banco de dados SQLite.
 * 
 * <p>Esta classe garante que tanto o JPA quanto o Flyway utilizem
 * exatamente o mesmo arquivo de banco de dados.</p>
 * 
 * <p><b>Lógica de Resolução do Caminho:</b></p>
 * <ol>
 *   <li>Verifica se existe a variável de ambiente DB_PATH (para Docker)</li>
 *   <li>Se não, obtém a localização do código em execução (JAR ou classes)</li>
 *   <li>O banco fica no mesmo diretório do JAR ou na raiz do projeto (em dev)</li>
 *   <li>Nome do arquivo: <code>comercio.db</code></li>
 * </ol>
 */
@Configuration
public class DatabaseConfig {

    private static final Logger logger = LoggerFactory.getLogger(DatabaseConfig.class);
    private static final String DB_FILENAME = "comercio.db";
    private static final String DB_PATH_ENV = "DB_PATH"; // Variável de ambiente para Docker
    
    // Armazena o caminho resolvido para ser reutilizado
    private String resolvedDbPath;
    private String resolvedJdbcUrl;

    /**
     * Resolve e retorna o caminho absoluto do arquivo do banco de dados.
     * Este método é chamado uma única vez e o resultado é cacheado.
     * 
     * @return O caminho absoluto do arquivo comercio.db
     */
    public String getResolvedDbPath() {
        if (resolvedDbPath == null) {
            resolvedDbPath = computeDbPath();
        }
        return resolvedDbPath;
    }

    /**
     * Retorna a URL JDBC completa para conexão com o banco.
     * 
     * @return A URL JDBC no formato jdbc:sqlite:/caminho/comercio.db
     */
    public String getResolvedJdbcUrl() {
        if (resolvedJdbcUrl == null) {
            resolvedJdbcUrl = "jdbc:sqlite:" + getResolvedDbPath();
        }
        return resolvedJdbcUrl;
    }

    /**
     * Cria e configura o DataSource do SQLite.
     * Este bean é usado tanto pelo JPA quanto pode ser injetado em outros serviços.
     */
    @Bean
    public DataSource dataSource() {
        String jdbcUrl = getResolvedJdbcUrl();
        
        DriverManagerDataSource ds = new DriverManagerDataSource();
        ds.setDriverClassName("org.sqlite.JDBC");
        ds.setUrl(jdbcUrl);
        
        logger.info("=================================================");
        logger.info("BANCO DE DADOS CONFIGURADO:");
        logger.info("  Caminho: {}", getResolvedDbPath());
        logger.info("  URL JDBC: {}", jdbcUrl);
        logger.info("=================================================");
        
        return ds;
    }

    /**
     * Configura o Flyway para usar o mesmo DataSource/caminho do banco.
     * Isso garante que as migrações sejam aplicadas no mesmo arquivo que o JPA usa.
     */
    @Bean
    @DependsOn("dataSource")
    public Flyway flyway(DataSource dataSource) {
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration")
                .load();
        
        flyway.migrate();
        logger.info("Flyway: Migrações aplicadas com sucesso no banco: {}", getResolvedDbPath());
        
        return flyway;
    }

    /**
     * Calcula o caminho do banco de dados baseado na localização do código em execução.
     * 
     * <p><b>Estratégia:</b></p>
     * <ul>
     *   <li>Se variável DB_PATH definida (Docker): usa esse caminho</li>
     *   <li>Se executando de um JAR: banco fica no mesmo diretório do JAR</li>
     *   <li>Se executando de classes (IDE): banco fica na raiz do projeto (user.dir)</li>
     * </ul>
     */
    private String computeDbPath() {
        // Primeiro, verifica se há variável de ambiente (para Docker)
        String envDbPath = System.getenv(DB_PATH_ENV);
        if (envDbPath != null && !envDbPath.isBlank()) {
            Path dbPath = Paths.get(envDbPath);
            ensureParentDirectoryExists(dbPath);
            logger.info("Usando caminho do banco via variável de ambiente DB_PATH: {}", dbPath);
            return dbPath.toAbsolutePath().toString();
        }
        
        try {
            URL codeLocation = DatabaseConfig.class.getProtectionDomain().getCodeSource().getLocation();
            Path codePath = Paths.get(codeLocation.toURI()).toAbsolutePath();
            
            logger.debug("Localização do código: {}", codePath);
            
            Path dbPath;
            
            // Se é um arquivo (JAR), o banco fica no mesmo diretório
            if (Files.isRegularFile(codePath) && codePath.toString().endsWith(".jar")) {
                dbPath = codePath.getParent().resolve(DB_FILENAME);
                logger.info("Executando de JAR. Banco será em: {}", dbPath);
            } else {
                // Executando de classes (desenvolvimento/IDE)
                // Usa o diretório de trabalho atual (raiz do projeto)
                dbPath = Paths.get(System.getProperty("user.dir")).resolve(DB_FILENAME);
                logger.info("Executando em modo desenvolvimento. Banco será em: {}", dbPath);
            }
            
            // Garante que o diretório pai existe
            ensureParentDirectoryExists(dbPath);
            
            return dbPath.toAbsolutePath().toString();
            
        } catch (URISyntaxException e) {
            logger.warn("Erro ao resolver caminho do código, usando fallback: {}", e.getMessage());
            return getFallbackDbPath();
        }
    }

    /**
     * Retorna o caminho fallback caso a resolução principal falhe.
     */
    private String getFallbackDbPath() {
        Path fallback = Paths.get(System.getProperty("user.dir")).resolve(DB_FILENAME);
        ensureParentDirectoryExists(fallback);
        logger.info("Usando caminho fallback para o banco: {}", fallback);
        return fallback.toAbsolutePath().toString();
    }

    /**
     * Garante que o diretório pai do arquivo existe.
     */
    private void ensureParentDirectoryExists(Path filePath) {
        try {
            Path parent = filePath.getParent();
            if (parent != null && !Files.exists(parent)) {
                Files.createDirectories(parent);
                logger.info("Diretório criado: {}", parent);
            }
        } catch (Exception e) {
            logger.warn("Não foi possível criar diretório pai: {}", e.getMessage());
        }
    }
}
