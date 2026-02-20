# 📦 Guia de Instalação em Produção Local

Este documento contém todas as instruções para deploy do sistema em um servidor local Windows com Docker.

---

## 📋 Índice por Ordem de Atenção

1. [🔴 CRÍTICO - Pré-requisitos](#-crítico---pré-requisitos)
2. [🟠 IMPORTANTE - Configuração Inicial](#-importante---configuração-inicial)
3. [🟡 ATENÇÃO - Deploy com Docker](#-atenção---deploy-com-docker)
4. [🟢 RECOMENDADO - DNS Local Personalizado](#-recomendado---dns-local-personalizado)
5. [🔵 INFORMATIVO - Inicialização Automática](#-informativo---inicialização-automática)
6. [⚪ OPCIONAL - Atualizações Futuras](#-opcional---atualizações-futuras)

---

## 🔴 CRÍTICO - Pré-requisitos

### Software Necessário no Servidor

| Software | Versão Mínima | Link de Download |
|----------|---------------|------------------|
| Docker Desktop | 4.x | https://www.docker.com/products/docker-desktop/ |
| Git (opcional) | 2.x | https://git-scm.com/download/win |

### Instalação do Docker Desktop no Windows

1. Baixe o instalador do Docker Desktop
2. Execute como Administrador
3. **IMPORTANTE**: Durante a instalação, marque a opção **"Use WSL 2 instead of Hyper-V"**
4. Reinicie o computador após a instalação
5. Abra o Docker Desktop e aguarde inicializar (ícone na bandeja do sistema)
6. Verifique a instalação abrindo o Prompt de Comando:
   ```cmd
   docker --version
   docker-compose --version
   ```

### Configuração do Docker para Iniciar com o Windows

1. Abra o Docker Desktop
2. Clique no ícone de engrenagem (⚙️ Settings)
3. Marque: **"Start Docker Desktop when you log in"**
4. Aplique e reinicie o Docker Desktop

---

## 🟠 IMPORTANTE - Configuração Inicial

### Estrutura de Pastas

O projeto já vem com a estrutura correta. Após copiar para o servidor:

```
C:\comercio-app\                    ← Pasta raiz do projeto
├── docker-compose.yml              ← ✅ Já existe
├── .env.example                    ← ✅ Já existe (template)
├── .env                            ← ⚠️ Você cria copiando .env.example
├── iniciar.bat                     ← ✅ Já existe
├── parar.bat                       ← ✅ Já existe
├── status.bat                      ← ✅ Já existe
├── gestao-app\                     ← Frontend (Next.js)
│   ├── Dockerfile                  ← ✅ Já existe
│   └── ... (código fonte)
├── Promissoria-Condicional\        ← Backend (Spring Boot)
│   ├── Dockerfile                  ← ✅ Já existe
│   └── ... (código fonte)
├── data\                           ← ⚠️ Criar e copiar banco de dados
│   └── comercio.db
└── backup\                         ← Criado automaticamente
```

### Passo 1: Copiar o Projeto

**Opção A - Via Git:**
```cmd
cd C:\
git clone <seu-repositorio> comercio-app
cd comercio-app
```

**Opção B - Cópia Manual:**
1. Copie toda a pasta do projeto para `C:\comercio-app`

### Passo 2: Configurar o Banco de Dados

```cmd
cd C:\comercio-app
mkdir data
copy comercio.db data\comercio.db
```

> ⚠️ **IMPORTANTE**: Se o `comercio.db` estiver na raiz do projeto, copie-o para a pasta `data\`

### Passo 3: Criar o Arquivo .env

```cmd
cd C:\comercio-app
copy .env.example .env
notepad .env
```

Edite apenas o `SERVER_IP`:

```env
# IP do servidor na rede local (OBRIGATÓRIO)
# Execute 'ipconfig' para descobrir o IP
SERVER_IP=192.168.1.100

# Portas (não precisa alterar)
SERVER_PORT=8080
FRONTEND_PORT=3000
```

**Para descobrir o IP:**
```cmd
ipconfig
```
Procure por "Endereço IPv4" na conexão de rede ativa.

---

## 🟡 ATENÇÃO - Deploy com Docker

### Executando o Deploy

Abra o **Prompt de Comando como Administrador**:

```cmd
cd C:\comercio-app

:: Primeiro build (demora 5-10 minutos na primeira vez)
docker-compose build

:: Inicia os containers
docker-compose up -d

:: Verifica se está funcionando
docker-compose ps
```

**OU simplesmente execute o script:**
```cmd
iniciar.bat
```

### Verificando se Funcionou

1. Acesse no navegador: `http://localhost:3000`
2. De outro computador na rede: `http://192.168.1.100:3000` (use seu IP)

### Comandos Úteis

| Comando | Descrição |
|---------|-----------|
| `docker-compose up -d` | Inicia os serviços |
| `docker-compose down` | Para os serviços |
| `docker-compose restart` | Reinicia |
| `docker-compose logs -f` | Ver logs em tempo real |
| `docker-compose logs backend` | Logs do backend |
| `docker-compose logs frontend` | Logs do frontend |
| `docker-compose ps` | Status dos containers |

---

## 🟢 RECOMENDADO - DNS Local Personalizado

Para acessar usando `http://loja:3000` ao invés de IP:

### No Servidor (Windows)

1. Abra o **Bloco de Notas como Administrador**
2. Arquivo → Abrir → `C:\Windows\System32\drivers\etc\hosts`
3. Adicione no final:
   ```
   127.0.0.1    loja
   ```
4. Salve

### Em CADA Computador Cliente

1. Abra o **Bloco de Notas como Administrador**
2. Arquivo → Abrir → `C:\Windows\System32\drivers\etc\hosts`
3. Adicione (use o IP real do servidor):
   ```
   192.168.1.100    loja
   ```
4. Salve

### Teste

Acesse: `http://loja:3000`

---

## 🔵 INFORMATIVO - Inicialização Automática

### O Docker já cuida disso!

Com a configuração do Docker Desktop (seção Pré-requisitos) e o `restart: always` no docker-compose:

1. ✅ Docker inicia com o Windows
2. ✅ Containers reiniciam automaticamente

### Verificação após reiniciar o PC

Aguarde ~2 minutos após o login e verifique:
```cmd
docker-compose ps
```

---

## ⚪ OPCIONAL - Atualizações Futuras

### O projeto pode ser atualizado?

**SIM!** Procedimento:

```cmd
cd C:\comercio-app

:: 1. Backup do banco (IMPORTANTE!)
copy data\comercio.db data\comercio.db.backup

:: 2. Para os serviços
docker-compose down

:: 3. Atualiza o código
git pull origin main
:: (ou copie os arquivos manualmente)

:: 4. Reconstrói as imagens
docker-compose build --no-cache

:: 5. Inicia
docker-compose up -d
```

### Rollback (se algo der errado)

```cmd
docker-compose down
copy data\comercio.db.backup data\comercio.db
docker-compose up -d
```

---

## 📊 Backup

### Sistema Automático

O sistema já possui backup automático:
- **Local**: `C:\comercio-app\backup\`
- **Frequência**: Configurável na tela de Configurações
- **Retenção**: 7 dias
- **Backup na inicialização**: Sim

### Backup Manual

```cmd
copy C:\comercio-app\data\comercio.db C:\comercio-app\backup\manual.db
```

### Restauração

```cmd
docker-compose down
copy C:\comercio-app\backup\<arquivo>.db C:\comercio-app\data\comercio.db
docker-compose up -d
```

---

## 🐛 Solução de Problemas

### Container não inicia

```cmd
docker-compose logs backend
docker-compose logs frontend
```

### Frontend não conecta ao Backend

1. Verifique o IP no `.env`
2. Teste o backend: `curl http://localhost:8080/actuator/health`
3. Reconstrua:
   ```cmd
   docker-compose build --no-cache frontend
   docker-compose up -d
   ```

### Portas em uso

```cmd
netstat -an | findstr "8080"
netstat -an | findstr "3000"
```

### Reset completo

```cmd
docker-compose down -v
docker system prune -a
docker-compose build --no-cache
docker-compose up -d
```

---

## ✅ Checklist Pré-Deploy

- [ ] Docker Desktop instalado e rodando
- [ ] Arquivo `.env` criado com IP correto
- [ ] Pasta `data\` criada com `comercio.db` dentro
- [ ] Portas 3000 e 8080 livres

---

## 📝 Resumo de Acessos

| Serviço | URL Local | URL na Rede |
|---------|-----------|-------------|
| Sistema | http://localhost:3000 | http://SEU_IP:3000 |
| API | http://localhost:8080 | http://SEU_IP:8080 |
| Health | http://localhost:8080/actuator/health | - |

---

*Sistema de Gestão de Promissórias e Condicionais v1.0*
