# Gestão de Promissórias e Condicionais

Sistema completo de gestão financeira desenvolvido para o comércio varejista, com controle de promissórias, condicionais, parcelas, pagamentos e clientes. Construído com **Spring Boot** no backend e **Next.js** no frontend, empacotado com **Docker** para deploy simplificado em rede local.

O projeto nasceu de uma necessidade real: substituir o controle manual em papel de um comércio, onde promissórias e condicionais eram gerenciados com cadernos e planilhas. A solução automatiza cálculos de parcelas, acompanha status de pagamentos, bloqueia clientes inadimplentes e gera relatórios em PDF — tudo acessível por qualquer dispositivo na rede local.

---

## Funcionalidades

**Promissórias**
- Criação com parcelamento flexível (intervalos customizáveis por parcela)
- Recálculo automático de datas de vencimento ao editar
- Status automático: pendente → atrasada → paga / paga com atraso
- Número sequencial por cliente para identificação amigável

**Condicionais**
- Registro de mercadorias retiradas pelo cliente para avaliação
- Finalização com conversão automática em promissória (itens vendidos geram parcelas)
- Controle de itens: com cliente / devolvido / vendido
- Detecção automática de condicionais vencidas

**Pagamentos**
- Pagamento individual por parcela ou distribuído automaticamente entre parcelas em aberto
- Suporte a estorno com rastreabilidade (link para pagamento original)
- Tipos: Dinheiro, PIX, Cartão de Crédito, Cartão de Débito
- Filtros avançados por cliente, tipo, data e status

**Clientes**
- Cadastro completo com CPF, endereço, telefone e local de trabalho
- Limite de crédito com bloqueio automático por inadimplência (2+ parcelas atrasadas ou saldo excedido)
- Toggle de elegibilidade com suporte a desbloqueio manual por gerentes
- Histórico completo de promissórias, condicionais e pagamentos

**Relatórios**
- Geração de PDF com dados da promissória, parcelas e itens
- Preenchimento automático a partir dos dados do sistema
- Valor por extenso calculado automaticamente
- Campo para avalista e observações

**Sistema**
- Autenticação JWT com 3 níveis de acesso (Proprietário, Gerente, Funcionário)
- Dashboard com KPIs: total em aberto, total pago, inadimplência, contadores
- Rotina agendada (meia-noite) para atualização automática de status
- Backup automático do banco de dados com retenção configurável
- Tema claro/escuro
- Interface responsiva

---

## Stack Tecnológica

### Backend
| Tecnologia | Versão | Função |
|---|---|---|
| Java | 17 | Linguagem |
| Spring Boot | 3.5.5 | Framework web + DI + segurança |
| Spring Security | — | Autenticação e autorização |
| Spring Data JPA | — | Acesso a dados com Hibernate |
| SQLite | 3.50 | Banco de dados embarcado |
| Flyway | 11.10 | Migrações de schema |
| jjwt | 0.12.6 | Geração e validação de tokens JWT |
| PDFBox | 3.0.6 | Geração de relatórios em PDF |
| Lombok | — | Redução de boilerplate |
| Maven | — | Build e gestão de dependências |

### Frontend
| Tecnologia | Versão | Função |
|---|---|---|
| Next.js | 15 | Framework React com SSR |
| React | 18 | Biblioteca de UI |
| TypeScript | 5 | Tipagem estática |
| Tailwind CSS | 3.4 | Estilização utilitária |
| shadcn/ui + Radix UI | — | Componentes acessíveis |
| React Hook Form + Zod | — | Formulários com validação |
| Recharts | 3.7 | Gráficos no dashboard |
| date-fns | 4.1 | Manipulação de datas |
| Sonner | 2.0 | Notificações toast |

### Infraestrutura
| Tecnologia | Função |
|---|---|
| Docker + Docker Compose | Containerização e orquestração |
| Multi-stage builds | Imagens otimizadas para produção |
| Health checks | Monitoramento automático do backend |
| Volume mounts | Persistência de dados e backups |

---

## Arquitetura

```
┌──────────────────┐         ┌──────────────────┐
│     Frontend     │  HTTP   │     Backend      │
│    (Next.js)     │────────▶│  (Spring Boot)   │
│   :3000          │  REST   │   :8080          │
└──────────────────┘         └────────┬─────────┘
                                      │ JPA
                                      ▼
                             ┌──────────────────┐
                             │     SQLite        │
                             │   comercio.db     │
                             └──────────────────┘
```

O backend segue uma arquitetura em camadas:

```
Controller → Service → Repository → Database
     ↕            ↕
    DTO        Mapper ↔ Entity
```

- **Controllers** recebem requisições e delegam para services
- **Services** contêm regras de negócio (elegibilidade, cálculo de status, distribuição de pagamentos)
- **Repositories** fazem o acesso a dados com JPA Specifications para filtros dinâmicos
- **DTOs** isolam a API das entidades internas; **Mappers** fazem a conversão
- **Flyway** gerencia a evolução do schema com migrações versionadas

---

## Estrutura do Projeto

```
├── docker-compose.yml
├── .env.example
├── iniciar.bat / parar.bat / status.bat
│
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/promissoria_condicional/
│       ├── config/          # SecurityConfig, DatabaseConfig, CORS, Flyway
│       ├── controller/      # 8 controllers REST
│       ├── dto/             # Request/Response DTOs por domínio
│       ├── exception/       # Handler global + exceções customizadas
│       ├── mapper/          # Conversão Entity ↔ DTO
│       ├── model/           # Entidades JPA + Enums
│       ├── repository/      # Spring Data + Specifications
│       ├── runner/          # DataInitializer (seed de dados)
│       ├── security/        # JWT filter, token service, auth service
│       └── service/         # Lógica de negócio (7 services)
│
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── app/                 # App Router (Next.js 15)
        ├── dashboard/       # KPIs e visão geral
        ├── clientes/        # CRUD + detalhes + histórico
        ├── promissorias/    # CRUD + detalhes + parcelas
        ├── condicionais/    # CRUD + finalização + itens
        ├── pagamentos/      # Registro + estorno + distribuição
        ├── relatorios/      # Geração de PDF
        ├── usuarios/        # Gestão de usuários (admin)
        ├── configuracoes/   # Backup e parâmetros do sistema
        └── login/           # Autenticação
```

---

## Como Rodar

### Pré-requisitos

- **Docker Desktop** 4.x+ ([download](https://www.docker.com/products/docker-desktop/))
- Ou, para desenvolvimento local:
  - **Java 17+** e **Maven 3.8+**
  - **Node.js 18+** e **npm 9+**

### Com Docker (recomendado)

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/Gestao-Promissoria-Condicional.git
cd Gestao-Promissoria-Condicional

# 2. Crie o arquivo de ambiente
cp .env.example .env
# Edite o .env com seu IP local (ipconfig) e gere um JWT_SECRET:
# openssl rand -base64 64

# 3. Crie as pastas de dados
mkdir data backup

# 4. Suba os containers
docker-compose up -d

# 5. Acesse
# Frontend: http://localhost:3000
# Backend:  http://localhost:8080
```

No Windows, basta executar `iniciar.bat` — ele verifica o Docker, cria as pastas e sobe tudo automaticamente.

### Desenvolvimento Local (sem Docker)

**Backend:**
```bash
cd backend
./mvnw spring-boot:run
# Sobe em http://localhost:8080
# O banco SQLite é criado automaticamente em ./comercio.db
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
# Sobe em http://localhost:3000
```

Crie um arquivo `frontend/.env.local` com:
```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

### Usuário Padrão

Na primeira execução, o sistema cria automaticamente:

| Campo | Valor |
|---|---|
| Usuário | `admin` |
| Senha | `admin` |
| Cargo | Proprietário |

> Altere a senha após o primeiro login.

---

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `SERVER_IP` | IP da máquina na rede local | `localhost` |
| `SERVER_PORT` | Porta do backend | `8080` |
| `FRONTEND_PORT` | Porta do frontend | `3000` |
| `JWT_SECRET` | Chave secreta para tokens JWT | dev fallback |
| `DB_PATH` | Caminho do banco SQLite (Docker) | `/app/data/comercio.db` |
| `BACKUP_PATH` | Diretório de backups (Docker) | `/app/backup` |

---

## API — Principais Endpoints

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/auth/login` | Autenticação (retorna JWT) |
| `GET` | `/api/auth/usuarios-ativos` | Lista usuários para login |
| `GET/POST` | `/api/clientes` | Listagem (paginada) e cadastro |
| `GET/PUT/DELETE` | `/api/clientes/{id}` | Detalhe, edição e exclusão |
| `GET/POST` | `/api/promissorias` | Listagem com filtros e criação |
| `GET/PUT/DELETE` | `/api/promissorias/{id}` | Detalhe, edição e exclusão |
| `GET/POST` | `/api/condicionais` | Listagem e criação |
| `POST` | `/api/condicionais/{id}/finalizar` | Finaliza e converte em promissória |
| `POST` | `/api/pagamentos` | Registra pagamento em parcela |
| `POST` | `/api/pagamentos/distribuir` | Distribui valor entre parcelas |
| `POST` | `/api/pagamentos/{id}/estornar` | Estorna pagamento |
| `GET/PUT` | `/api/configuracoes` | Parâmetros do sistema |
| `GET/POST/PUT` | `/api/usuarios` | Gestão de usuários |
| `POST` | `/api/reports/promissoria` | Gera PDF da promissória |

Todas as rotas (exceto login e usuários ativos) exigem token JWT no header `Authorization: Bearer <token>`.

---

## Migrações do Banco

O schema evolui via Flyway. Cada migration é idempotente e versionada:

| Versão | Descrição |
|---|---|
| V1 | Schema inicial (clientes, promissórias, parcelas, pagamentos, condicionais, itens, usuários, configurações) |
| V2 | Refatoração do modelo de itens das condicionais |
| V3 | Itens podem existir sem vínculo com condicional |
| V4 | Correção do tipo de dado do valor unitário |
| V5 | Adição do campo de desbloqueio manual de clientes |

---

## Permissões por Cargo

| Ação | Proprietário | Gerente | Funcionário |
|---|:---:|:---:|:---:|
| Visualizar dados | ✅ | ✅ | ✅ |
| Criar promissórias/condicionais | ✅ | ✅ | ✅ |
| Registrar pagamentos | ✅ | ✅ | ✅ |
| Estornar pagamentos | ✅ | ✅ | ❌ |
| Gerenciar usuários | ✅ | ❌ | ❌ |
| Alterar configurações | ✅ | ❌ | ❌ |
| Desbloquear clientes | ✅ | ✅ | ❌ |

---

## Licença

Este projeto está sob a licença GNU. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
