# ===== STAGE 1: Build =====
FROM maven:3.9-eclipse-temurin-17 AS builder

WORKDIR /build

# Copia apenas os arquivos necessários para baixar dependências (cache layer)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copia o código fonte e compila
COPY src ./src
RUN mvn clean package -DskipTests -B

# ===== STAGE 2: Runtime =====
FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

# Atualiza índice e instala curl para health check
RUN apk update && apk add --no-cache curl

# Cria usuário não-root para segurança
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup

# Cria diretórios necessários
RUN mkdir -p /app/data /app/backup && \
    chown -R appuser:appgroup /app

# Copia o JAR compilado
COPY --from=builder /build/target/*.jar app.jar
RUN chown appuser:appgroup app.jar

# Define usuário não-root
USER appuser

# Variáveis de ambiente padrão
ENV SPRING_DATASOURCE_URL=jdbc:sqlite:/app/data/comercio.db
ENV JAVA_OPTS="-Xmx512m -Xms256m"

# Expõe a porta
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8080/actuator/health || exit 1

# Comando de inicialização
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
