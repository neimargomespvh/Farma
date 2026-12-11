@echo off
chcp 65001 >nul
cd /d "C:\projetos\ubjfarma\Farma"

echo ================================
echo  Farma - Verificação e sincronização do repositório
echo ================================
echo.

echo [1/4] Status atual do repositório:
git status
git config --global user.name "neimargomespvh"
git config --global user.email "neimargomespvh@gmail.com"
echo.

echo [2/4] Baixando atualizações remotas...
git pull origin main
if errorlevel 1 (
    echo.
    echo Aviso: git pull falhou. Pode haver conflitos ou alterações locais não enviadas.
    echo Verifique manualmente ou execute git stash antes de tentar novamente.
    pause
    exit /b 1
)

echo.
echo [3/4] Adicionando todas as alterações locais...
git add -A

echo.
echo [4/4] Enviando para o GitHub...
git commit -m "Atualização automática: %date% %time%"
git push origin main

echo.
echo Concluído.
pause