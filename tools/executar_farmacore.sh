#!/usr/bin/env bash
# ==============================================================================
# FarmaCore ERP - Script de Execução e Inicialização no Linux Ubuntu
# ==============================================================================

set -e

# Obter diretório do script de forma 100% universal e compatível (bash, dash, sh, zsh)
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" 2>/dev/null && pwd -P)"
if [ -z "$SCRIPT_DIR" ] || [ ! -d "$SCRIPT_DIR" ]; then
    SCRIPT_DIR="$(pwd)"
fi
cd "$SCRIPT_DIR"

# Cores no terminal
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m' # No Color

clear 2>/dev/null || true

echo -e "${CYAN}${BOLD}"
echo "======================================================================"
echo "    🌿 FarmaCore - Sistema ERP Farmacêutico & RBAC"
echo "    Execução no Linux Ubuntu"
echo "======================================================================"
echo -e "${NC}"

# 1. Verificar se Node.js está presente
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js não foi encontrado no sistema!${NC}"
    echo "Para instalar no Ubuntu, execute:"
    echo "  sudo apt update && sudo apt install -y nodejs npm"
    exit 1
fi

NODE_VER=$(node -v)
echo -e "${GREEN}✔ Node.js detectado:${NC} $NODE_VER"

# 2. Verificar dependências
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Pasta node_modules não encontrada. Instalando dependências...${NC}"
    npm install --legacy-peer-deps || npm install
fi

# 3. Detectar IP Local da Rede Wi-Fi/Ethernet
LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}')
if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP=$(ip route get 1.1.1.1 2>/dev/null | grep -oP 'src \K\S+')
fi

# 4. Informações de Conexão e Acesso
echo -e "${CYAN}----------------------------------------------------------------------${NC}"
echo -e "🚀 ${BOLD}Iniciando servidor FarmaCore ERP na porta 3000...${NC}"
echo -e "💻 ${BOLD}Acesso Local (PC):${NC}        ${CYAN}http://localhost:3000${NC}"
if [ -n "$LOCAL_IP" ]; then
    echo -e "📱 ${BOLD}Acesso no Celular (Wi-Fi):${NC} ${GREEN}${BOLD}http://${LOCAL_IP}:3000${NC}"
fi
echo -e "🗄️  ${BOLD}Banco de Dados:${NC}          Supabase PostgreSQL"
echo -e "🔒 ${BOLD}Segurança:${NC}               Autenticação RBAC Ativa"
echo -e "${CYAN}----------------------------------------------------------------------${NC}"
echo -e "${YELLOW}Pressione CTRL+C para encerrar o sistema.${NC}\n"

# 4. Abrir navegador automaticamente
(
  sleep 2
  if command -v xdg-open &> /dev/null; then
      xdg-open "http://localhost:3000" >/dev/null 2>&1 || true
  elif command -v sensible-browser &> /dev/null; then
      sensible-browser "http://localhost:3000" >/dev/null 2>&1 || true
  fi
) &

# 5. Executar aplicação Vite
exec npm run dev
