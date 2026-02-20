@echo off
chcp 65001 >nul

echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║              Parando Sistema de Gestão                       ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.

cd /d "%~dp0"

echo [INFO] Parando containers...
docker-compose down

if %errorlevel% equ 0 (
    echo.
    echo [OK] Sistema parado com sucesso!
) else (
    echo.
    echo [AVISO] Houve um problema ao parar. Verifique os containers manualmente.
)

echo.
pause
