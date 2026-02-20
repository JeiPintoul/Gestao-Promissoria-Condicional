# ===== STAGE 1: Dependencies =====
FROM node:20-alpine AS deps

WORKDIR /app

# Copia arquivos de dependências
COPY package.json package-lock.json* ./

# Instala todas as dependências (incluindo devDependencies para build)
RUN npm ci

# ===== STAGE 2: Build =====
FROM node:20-alpine AS builder

WORKDIR /app

# Argumento para a URL da API (passado no build)
ARG NEXT_PUBLIC_API_URL=http://localhost:8080

# Define variável de ambiente para o build
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

# Copia dependências e código
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build da aplicação (standalone mode)
RUN npm run build

# ===== STAGE 3: Runtime =====
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Cria usuário não-root
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copia arquivos públicos
COPY --from=builder /app/public ./public

# Copia o build standalone
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Health check usando node
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "server.js"]
