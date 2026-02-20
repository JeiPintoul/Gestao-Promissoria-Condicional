@echo off
chcp 65001 >nul

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║              Status do Sistema de Gestão                     ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

cd /d "%~dp0"

echo [INFO] Status dos containers:
echo.
docker-compose ps

echo.
echo ════════════════════════════════════════════════════════════════
echo.

echo [INFO] Verificando saúde do Backend...
curl -s http://localhost:8080/actuator/health 2>nul
if %errorlevel% neq 0 (
    echo [AVISO] Backend não responde ou curl não está disponível
)

echo.
echo.
echo [INFO] Uso de recursos:
docker stats --no-stream comercio-backend comercio-frontend 2>nul

echo.
pause
