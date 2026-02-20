@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║     Sistema de Gestão de Promissórias e Condicionais         ║
echo ║                   Inicialização Automática                   ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

:: Define o diretório do projeto
cd /d "%~dp0"
set "PROJECT_DIR=%CD%"

echo [INFO] Diretório do projeto: %PROJECT_DIR%
echo.

:: Verifica se o Docker está instalado
where docker >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERRO] Docker não encontrado no sistema.
    echo        Por favor, instale o Docker Desktop primeiro.
    pause
    exit /b 1
)

:: Verifica se o Docker está rodando
echo [INFO] Verificando se o Docker está rodando...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [AVISO] Docker não está rodando. Tentando iniciar...
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    
    echo [INFO] Aguardando Docker inicializar (pode levar até 2 minutos)...
    set "attempts=0"
    
    :wait_docker
    timeout /t 10 /nobreak >nul
    docker info >nul 2>&1
    if %errorlevel% equ 0 (
        echo [OK] Docker iniciado com sucesso!
        goto :docker_ready
    )
    
    set /a attempts+=1
    if !attempts! lss 12 (
        echo [INFO] Aguardando... tentativa !attempts! de 12
        goto :wait_docker
    )
    
    echo [ERRO] Timeout ao aguardar Docker. Por favor, inicie manualmente.
    pause
    exit /b 1
)

:docker_ready
echo [OK] Docker está rodando.
echo.

:: Verifica se existe o arquivo .env
if not exist "%PROJECT_DIR%\.env" (
    echo [AVISO] Arquivo .env não encontrado.
    if exist "%PROJECT_DIR%\.env.example" (
        echo [INFO] Copiando .env.example para .env...
        copy "%PROJECT_DIR%\.env.example" "%PROJECT_DIR%\.env" >nul
        echo [IMPORTANTE] Edite o arquivo .env e configure o SERVER_IP!
        notepad "%PROJECT_DIR%\.env"
        pause
    ) else (
        echo [ERRO] Arquivo .env.example não encontrado.
        pause
        exit /b 1
    )
)

:: Cria diretórios necessários
if not exist "%PROJECT_DIR%\data" mkdir "%PROJECT_DIR%\data"
if not exist "%PROJECT_DIR%\backup" mkdir "%PROJECT_DIR%\backup"

echo [INFO] Iniciando containers...
echo.

:: Inicia os containers
docker-compose up -d

if %errorlevel% equ 0 (
    echo.
    echo ╔══════════════════════════════════════════════════════════════╗
    echo ║                    Sistema Iniciado!                         ║
    echo ╠══════════════════════════════════════════════════════════════╣
    echo ║  Frontend: http://localhost:3000                             ║
    echo ║  Backend:  http://localhost:8080                             ║
    echo ║                                                              ║
    echo ║  Para acessar de outros computadores, use o IP do servidor   ║
    echo ╚══════════════════════════════════════════════════════════════╝
    echo.
) else (
    echo.
    echo [ERRO] Falha ao iniciar os containers.
    echo        Execute 'docker-compose logs' para ver os erros.
    pause
    exit /b 1
)

:: Aguarda 5 segundos e verifica status
timeout /t 5 /nobreak >nul
echo [INFO] Verificando status dos serviços...
docker-compose ps

echo.
echo Pressione qualquer tecla para fechar esta janela...
echo Os serviços continuarão rodando em background.
pause >nul
