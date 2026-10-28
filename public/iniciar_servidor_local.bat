@echo off
TITLE UbjFarma ERP - Servidor Local e Rede
COLOR 0A
echo ================================================================
echo       UbjFarma ERP - Servidor Local & Conexao de Rede
echo ================================================================
echo.

cd /d "%~dp0"

echo [1] Verificando se o Node.js esta instalado...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERRO: Node.js nao encontrado!
    echo Baixe e instale o Node.js v18 ou superior em: https://nodejs.org/
    pause
    exit /b 1
)

if not exist node_modules (
    echo Instalando dependencias do sistema...
    call npm install
)

echo.
echo Obtendo IP local do computador...
for /f "tokens=4" %%a in ('route print^|find " 0.0.0.0"') do set IP=%%a
echo.
echo ================================================================
echo   Servidor pronto para acesso!
echo   - Neste computador:        http://localhost:3000
echo   - Celular / Tablet Android: http://%IP%:3000
echo   - Conexao de Banco:         Supabase PostgreSQL Nuvem
echo ================================================================
echo.
echo Pressione CTRL+C para encerrar o servidor.
echo.

call npx vite --host 0.0.0.0 --port 3000
pause
