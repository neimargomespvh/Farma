#!/usr/bin/env bash
# ==============================================================================
# FarmaCore ERP / UbjFarma - Script de Inicialização de Servidor Local & Rede
# Inicia o servidor ouvindo em 0.0.0.0:3000 para acesso de PCs, Tablets e Celulares
# ==============================================================================

set -e

GREEN="\033[0;32m"
BLUE="\033[0;34m"
CYAN="\033[0;36m"
YELLOW="\033[1;33m"
RESET="\033[0m"

echo -e "${BLUE}================================================================${RESET}"
echo -e "${GREEN}      UbjFarma ERP - Servidor Local & Conexão de Rede           ${RESET}"
echo -e "${BLUE}================================================================${RESET}"

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

# Descobre o IP local da máquina na rede Wi-Fi / Ethernet
LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}')
if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP=$(ip route get 1.1.1.1 2>/dev/null | awk '{print $7}')
fi
if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP="127.0.0.1"
fi

echo ""
echo -e "${CYAN}Disponibilidade do Servidor:${RESET}"
echo -e "   [1] Acesso neste computador:  ${GREEN}http://localhost:3000${RESET}"
echo -e "   [2] Acesso no Celular/Tablet: ${GREEN}http://${LOCAL_IP}:3000${RESET} (Mesma rede Wi-Fi)"
echo -e "   [3] Acesso Online Remoto:     ${GREEN}https://evcbrtpqhbiiliiklhbe.supabase.co${RESET} (Sincronizado na Nuvem)"
echo ""
echo -e "${YELLOW}Iniciando servidor de alta performance com banco IndexedDB + Supabase...${RESET}"
echo ""

# Verifica se dependências estão instaladas
if [ ! -d "node_modules" ]; then
    echo -e "${CYAN}Instalando dependências pela primeira vez...${RESET}"
    npm install
fi

# Executa o servidor ouvindo em 0.0.0.0
npx vite --host 0.0.0.0 --port 3000
