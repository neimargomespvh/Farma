#!/usr/bin/env bash
# ==============================================================================
#    🌿 FARMACORE ERP - SCRIPT SHELL FULL (UBUNTU / DEBIAN LINUX)
# ==============================================================================
set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m'

echo -e "${CYAN}${BOLD}"
echo "=============================================================================="
echo "    🌿  FARMACORE ERP - INICIALIZADOR FULL SHELL (LINUX UBUNTU)"
echo "=============================================================================="
echo -e "${NC}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 1. Verifica se python3 está instalado
if ! command -v python3 &> /dev/null; then
    echo -e "${YELLOW}Python 3 não encontrado. Instalando pacotes necessários via apt...${NC}"
    sudo apt update
    sudo apt install -y python3 python3-venv python3-pip curl nodejs npm
fi

# 2. Executa o script Python Full
python3 setup_full.py "$@"
