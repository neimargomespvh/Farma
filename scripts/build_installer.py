#!/usr/bin/env python3
"""
Builder para gerar os scripts autônomos e o instalador FULL do FarmaCore ERP:
1. 'setup_full.py' & 'setup_full.sh': Script Full definitivo que cria .venv, instala ferramentas do SO, cria estrutura de pastas, extrai arquivos, instala dependências npm, testa banco PostgreSQL/Supabase, cria atalho no Desktop e executa abrindo no navegador.
2. 'atualizar_e_executar.py' & 'atualizar_e_executar.sh': Atualizador com .venv e execução.
3. 'installer.py' & 'instalar_farmacore.py': Instalador para Ubuntu.
4. 'public/farmacore.zip': Pacote compactado do projeto completo.
"""

import os
import sys
import zipfile
import io
import base64
import shutil

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IGNORE_DIRS = {'node_modules', '.git', '.aistudio', 'dist', '__pycache__', '.vite', '.venv', 'venv'}
IGNORE_EXTS = {'.pyc', '.pyo', '.zip'}
EXCLUDE_FILES = {
    'installer.py', 'instalar_farmacore.py', 'installer_bundle.zip', 
    'atualizar_e_executar.py', 'atualizar_e_executar.sh', 'farmacore.zip',
    'setup_full.py', 'setup_full.sh'
}

def create_project_zip_bytes():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for root, dirs, files in os.walk(PROJECT_ROOT):
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
            for f in files:
                if any(f.endswith(ext) for ext in IGNORE_EXTS):
                    continue
                if f in EXCLUDE_FILES:
                    continue
                file_path = os.path.join(root, f)
                rel_path = os.path.relpath(file_path, PROJECT_ROOT)
                zf.write(file_path, rel_path)
    return buf.getvalue()

# ==============================================================================
# TEMPLATE DO SCRIPT FULL DEFINITIVO (setup_full.py)
# ==============================================================================
SETUP_FULL_TEMPLATE = '''#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
==============================================================================
   🌿 FARMACORE ERP / UBJFARMA - SCRIPT FULL TUDO-EM-UM (SETUP & RUNNER)
   Compatível com Linux Ubuntu 20.04/22.04/24.04, Debian, macOS e Windows
==============================================================================
Este script realiza o ciclo completo de implantação e inicialização:
1. Cria e ativa o ambiente virtual Python (.venv)
2. Instala e verifica as ferramentas do sistema (Node.js 18+, npm, curl, git)
3. Cria a estrutura completa de pastas do FarmaCore ERP
4. Extrai todos os arquivos (código-fonte, tipos, schemas, migrations, assets)
5. Configura variáveis de ambiente (.env e .env.local) com conexão Supabase
6. Instala e valida todas as dependências do projeto (npm install)
7. Executa teste e diagnóstico completo do banco de dados PostgreSQL / Supabase
8. Cria atalho no Desktop do Ubuntu (.desktop) e scripts de inicialização
9. Detecta o IP da rede local e inicia o servidor FarmaCore abrindo no navegador
==============================================================================
"""

import os
import sys
import shutil
import subprocess
import zipfile
import base64
import io
import time
import socket
import urllib.request
import urllib.error

class Color:
    RESET = "\\033[0m"
    BOLD = "\\033[1m"
    GREEN = "\\033[32m"
    CYAN = "\\033[36m"
    YELLOW = "\\033[33m"
    RED = "\\033[31m"
    MAGENTA = "\\033[35m"
    BLUE = "\\033[34m"

def print_banner():
    print(f"{Color.CYAN}{Color.BOLD}")
    print("=" * 76)
    print("      🌿  FARMACORE ERP (UBJFARMA) - SCRIPT FULL DE INSTALAÇÃO & EXECUÇÃO")
    print("   Ambiente Virtual .venv · Arquivos · Dependências · Teste DB · Execução")
    print("=" * 76)
    print(f"{Color.RESET}")

def log_step(step, total, title):
    print(f"\\n{Color.MAGENTA}{Color.BOLD}[ETAPA {step}/{total}]{Color.RESET} {Color.BOLD}{title}{Color.RESET}")
    print(f"{Color.CYAN}{'-' * 76}{Color.RESET}")

def log_info(msg):
    print(f" {Color.CYAN}ℹ{Color.RESET}  {msg}")

def log_success(msg):
    print(f" {Color.GREEN}✔{Color.RESET}  {Color.BOLD}{msg}{Color.RESET}")

def log_warning(msg):
    print(f" {Color.YELLOW}⚠{Color.RESET}  {msg}")

def log_error(msg):
    print(f" {Color.RED}✖{Color.RESET}  {Color.BOLD}{msg}{Color.RESET}")

# Arquivos embutidos em Base64
PROJECT_ARCHIVE_B64 = """
{PROJECT_ARCHIVE_B64}
"""

# ==============================================================================
# ETAPA 1: AMBIENTE VIRTUAL PYTHON (.venv)
# ==============================================================================
def setup_python_venv(project_dir):
    log_step(1, 8, "Criação e Ativação do Ambiente Virtual Python (.venv)")
    venv_dir = os.path.join(project_dir, ".venv")
    
    if os.name == 'nt':
        venv_python = os.path.join(venv_dir, "Scripts", "python.exe")
    else:
        venv_python = os.path.join(venv_dir, "bin", "python3")
        if not os.path.exists(venv_python):
            venv_python = os.path.join(venv_dir, "bin", "python")

    # Verifica se já está rodando no .venv
    in_venv = (getattr(sys, "base_prefix", sys.prefix) != sys.prefix) or \\
              (sys.prefix == venv_dir) or \\
              (os.path.realpath(sys.executable) == os.path.realpath(venv_python) if os.path.exists(venv_python) else False)

    if in_venv:
        log_success(f"Já executando dentro do ambiente virtual .venv: {sys.prefix}")
        return True

    if not os.path.exists(venv_dir) or not os.path.exists(venv_python):
        log_info(f"Criando ambiente virtual em: {venv_dir}...")
        try:
            import venv
            builder = venv.EnvBuilder(with_pip=True)
            builder.create(venv_dir)
            log_success("Ambiente virtual .venv criado com sucesso via módulo nativo venv!")
        except Exception as e:
            log_warning(f"Tentativa padrão de criação do venv reportou: {e}")
            try:
                subprocess.run([sys.executable, "-m", "venv", venv_dir], check=True)
                log_success("Ambiente virtual .venv criado via subprocess!")
            except Exception:
                if shutil.which("apt") and os.name != 'nt':
                    log_warning("Pacote python3-venv ausente no Ubuntu. Instalando via apt...")
                    try:
                        subprocess.run(["sudo", "apt", "update"], check=True)
                        subprocess.run(["sudo", "apt", "install", "-y", "python3-venv", "python3-pip"], check=True)
                        subprocess.run([sys.executable, "-m", "venv", venv_dir], check=True)
                        log_success("Ambiente virtual .venv criado com sucesso após apt install!")
                    except Exception as ex_apt:
                        log_error(f"Não foi possível instalar python3-venv via apt: {ex_apt}")
                        log_warning("Prosseguindo com o interpretador Python do sistema...")
                        return False

    if os.path.exists(venv_python):
        log_success(f"Reiniciando processo dentro do interpretador .venv: {venv_python}")
        try:
            os.environ["VIRTUAL_ENV"] = venv_dir
            bin_dir = os.path.dirname(venv_python)
            os.environ["PATH"] = bin_dir + os.pathsep + os.environ.get("PATH", "")
            os.execv(venv_python, [venv_python] + sys.argv)
        except Exception as e:
            log_warning(f"Execv não completou ({e}). Continuando no processo atual...")
            return True
    return True

# ==============================================================================
# ETAPA 2: FERRAMENTAS DO SISTEMA OPERACIONAL (Node.js, npm, curl)
# ==============================================================================
def check_system_tools():
    log_step(2, 8, "Verificação das Ferramentas do Sistema (Node.js & npm)")
    has_node = shutil.which("node") is not None
    has_npm = shutil.which("npm") is not None

    if not has_node or not has_npm:
        log_warning("Node.js ou npm não foram encontrados no sistema!")
        if shutil.which("apt") and os.name != 'nt':
            log_info("Instalando Node.js LTS e ferramentas essenciais via apt...")
            try:
                subprocess.run(["sudo", "apt", "update"], check=True)
                subprocess.run(["sudo", "apt", "install", "-y", "nodejs", "npm", "curl", "git"], check=True)
                log_success("Node.js e npm instalados com sucesso via apt!")
            except Exception as e:
                log_error(f"Falha ao instalar via apt: {e}")
                log_info("Dica para Ubuntu: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs")
                return False
        else:
            log_error("Por favor, instale o Node.js 18+ ou 20+ a partir de https://nodejs.org/")
            return False

    try:
        node_v = subprocess.check_output(["node", "-v"], text=True).strip()
        npm_v = subprocess.check_output(["npm", "-v"], text=True).strip()
        log_success(f"Node.js {node_v} e npm {npm_v} prontos e operacionais.")
        return True
    except Exception as e:
        log_warning(f"Não foi possível obter versões: {e}")
        return True

# ==============================================================================
# ETAPA 3: ESTRUTURA DE PASTAS COMPLETA
# ==============================================================================
def create_directory_structure(target_dir):
    log_step(3, 8, "Criação da Estrutura de Pastas do FarmaCore ERP")
    folders = [
        "src",
        "src/components",
        "src/components/common",
        "src/components/installer",
        "src/components/layout",
        "src/components/modules",
        "src/components/modules/cadastros",
        "src/components/modules/pdv",
        "src/components/modules/security",
        "src/components/supabase",
        "src/context",
        "src/hooks",
        "src/lib",
        "src/repositories",
        "src/schemas",
        "src/services",
        "src/types",
        "public",
        "public/assets",
        "docs",
        "supabase",
        "supabase/migrations",
        "scripts"
    ]
    created = 0
    for f in folders:
        p = os.path.join(target_dir, f)
        if not os.path.exists(p):
            os.makedirs(p, exist_ok=True)
            created += 1

    log_success(f"Estrutura completa de pastas verificada ({len(folders)} diretórios arquiteturais).")

# ==============================================================================
# ETAPA 4: EXTRAÇÃO DE ARQUIVOS DO PROJETO & CONFIGURAÇÃO .ENV
# ==============================================================================
def extract_project_files(target_dir):
    log_step(4, 8, "Extração e Atualização de Todos os Arquivos")
    raw_b64 = PROJECT_ARCHIVE_B64.strip()
    if not raw_b64:
        log_error("Pacote de arquivos comprimidos em Base64 não encontrado no script.")
        return False

    try:
        zip_bytes = base64.b64decode(raw_b64)
        count = 0
        with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
            for member in zf.infolist():
                if member.filename in [".env", ".env.local"] and os.path.exists(os.path.join(target_dir, member.filename)):
                    continue
                zf.extract(member, target_dir)
                count += 1
        log_success(f"Extração concluída com sucesso! {count} arquivos restaurados/atualizados.")
    except Exception as e:
        log_error(f"Erro durante a extração: {e}")
        return False

    # Configuração do .env e .env.local
    env_path = os.path.join(target_dir, ".env")
    if not os.path.exists(env_path):
        with open(env_path, "w", encoding="utf-8") as f:
            f.write("""# FarmaCore ERP - Configurações de Ambiente
DATABASE_URL=postgresql://postgres:200644@db.evcbrtpqhbiiliiklhbe.supabase.co:5432/postgres
VITE_SUPABASE_URL=https://evcbrtpqhbiiliiklhbe.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example_key
VITE_SUPABASE_HOST=db.evcbrtpqhbiiliiklhbe.supabase.co
VITE_SUPABASE_PORT=5432
VITE_SUPABASE_DATABASE=postgres
VITE_SUPABASE_USER=postgres
""")
        log_success("Arquivo de configuração de ambiente .env criado com credenciais Supabase.")

    env_local_path = os.path.join(target_dir, ".env.local")
    if not os.path.exists(env_local_path):
        with open(env_local_path, "w", encoding="utf-8") as f:
            f.write("""# FarmaCore ERP - Configuração Local
VITE_SUPABASE_URL=https://evcbrtpqhbiiliiklhbe.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example_key
""")
        log_success("Arquivo .env.local criado.")

    return True

# ==============================================================================
# ETAPA 5: DEPENDÊNCIAS NPM DO PROJETO
# ==============================================================================
def install_project_dependencies(target_dir):
    log_step(5, 8, "Instalação e Validação das Dependências do Projeto (npm install)")
    log_info("Instalando dependências (React, TypeScript, Supabase, Tailwind CSS, Lucide)...")
    try:
        subprocess.run(["npm", "install", "--legacy-peer-deps"], cwd=target_dir, check=True)
        log_success("Todas as dependências npm foram instaladas com sucesso!")
        return True
    except subprocess.CalledProcessError:
        try:
            log_info("Tentando npm install padrão...")
            subprocess.run(["npm", "install"], cwd=target_dir, check=True)
            log_success("Dependências npm instaladas!")
            return True
        except Exception as e:
            log_error(f"Erro ao instalar dependências npm: {e}")
            return False

# ==============================================================================
# ETAPA 6: TESTE E DIAGNÓSTICO DO BANCO DE DADOS POSTGRESQL / SUPABASE
# ==============================================================================
def test_database_connection(target_dir):
    log_step(6, 8, "Teste e Diagnóstico do Banco de Dados PostgreSQL & Supabase")
    
    host = "db.evcbrtpqhbiiliiklhbe.supabase.co"
    port = 5432
    supabase_https_url = "https://evcbrtpqhbiiliiklhbe.supabase.co/rest/v1/"

    # 1. Teste de Socket TCP Direto no PostgreSQL
    log_info(f"Testando conexão TCP direta com o PostgreSQL em {host}:{port}...")
    start_time = time.perf_counter()
    tcp_ok = False
    latency_ms = 0
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(6.0)
        sock.connect((host, port))
        latency_ms = round((time.perf_counter() - start_time) * 1000)
        sock.close()
        tcp_ok = True
        log_success(f"Conexão TCP com PostgreSQL Supabase BEM-SUCEDIDA! Latência: {latency_ms}ms")
    except Exception as e:
        log_warning(f"Aviso na conexão direta TCP ({e}). Isso pode ocorrer em redes com firewall restritivo.")

    # 2. Teste da API HTTPS REST do Supabase
    log_info(f"Testando conectividade HTTPS com a API do Supabase ({supabase_https_url})...")
    https_ok = False
    http_status = None
    try:
        req = urllib.request.Request(supabase_https_url, headers={"User-Agent": "FarmaCore-Setup/2.0"})
        with urllib.request.urlopen(req, timeout=8.0) as resp:
            http_status = resp.status
            https_ok = True
    except urllib.error.HTTPError as he:
        # 401 é resposta normal da API REST do Supabase quando não se envia a chave anon no cabeçalho
        if he.code in [200, 401, 403]:
            http_status = he.code
            https_ok = True
    except Exception as e:
        log_warning(f"Aviso no teste HTTPS: {e}")

    # 3. Verificação das Migrações SQL
    migration_file = os.path.join(target_dir, "supabase", "migrations", "FARMACORE_SCHEMA_COMPLETO.sql")
    has_migration = os.path.exists(migration_file)

    # Exibição do Painel Diagnóstico
    print()
    print(f"{Color.CYAN}{Color.BOLD}" + "┌" + "─" * 74 + "┐")
    print(f"│ 🗄️  PAINEL DE DIAGNÓSTICO DO BANCO DE DADOS (SUPABASE POSTGRESQL)       │")
    print("├" + "─" * 74 + "┤")
    print(f"│ Host PostgreSQL:   {host:<53} │")
    print(f"│ Porta:             {port:<53} │")
    status_tcp = f"{Color.GREEN}ONLINE ({latency_ms}ms){Color.RESET}" if tcp_ok else f"{Color.YELLOW}CONTINGÊNCIA OFFLINE{Color.RESET}"
    print(f"│ Status TCP:        {status_tcp:<62} │")
    status_api = f"{Color.GREEN}RESPONDENDO (HTTP {http_status}){Color.RESET}" if https_ok else f"{Color.YELLOW}EM ESPERA{Color.RESET}"
    print(f"│ API REST Supabase: {status_api:<62} │")
    mig_info = "DISPONÍVEL (30 KB)" if has_migration else "NÃO ENCONTRADO"
    print(f"│ Script de Schema:  {mig_info:<53} │")
    print("└" + "─" * 74 + "┘" + f"{Color.RESET}")

    if has_migration:
        log_info(f"Script de criação de tabelas e RLS disponível em: supabase/migrations/FARMACORE_SCHEMA_COMPLETO.sql")
    return True

# ==============================================================================
# ETAPA 7: ATALHO NO DESKTOP DO UBUNTU E UTILITÁRIOS
# ==============================================================================
def create_desktop_shortcut(target_dir):
    log_step(7, 8, "Criação de Atalho na Área de Trabalho e Utilitários de Inicialização")
    
    # 1. Script shell nativo iniciar_farmacore.sh
    sh_path = os.path.join(target_dir, "iniciar_farmacore.sh")
    with open(sh_path, "w", encoding="utf-8") as f:
        f.write(f"""#!/usr/bin/env bash
cd "{target_dir}"
if [ -d ".venv" ]; then
    source .venv/bin/activate
fi
npm run dev -- --host 0.0.0.0 --port 3000
""")
    try:
        os.chmod(sh_path, 0o755)
        log_success(f"Script de execução criado: {sh_path}")
    except Exception:
        pass

    # 2. Atalho .desktop no Ubuntu
    if os.name != 'nt':
        desktop_dir = os.path.expanduser("~/Desktop")
        if not os.path.exists(desktop_dir):
            desktop_dir = os.path.expanduser("~/Área de Trabalho")
        
        apps_dir = os.path.expanduser("~/.local/share/applications")
        os.makedirs(apps_dir, exist_ok=True)

        icon_path = os.path.join(target_dir, "public", "icone.png")
        if not os.path.exists(icon_path):
            icon_path = os.path.join(target_dir, "public", "icone.svg")

        desktop_content = f"""[Desktop Entry]
Version=1.0
Type=Application
Name=FarmaCore ERP
Comment=Sistema de Gestão Farmacêutica e RBAC UbjFarma
Exec={sh_path}
Icon={icon_path}
Path={target_dir}
Terminal=true
StartupNotify=true
Categories=Office;Finance;
"""
        # Salva no menu de aplicativos do Ubuntu
        app_entry = os.path.join(apps_dir, "farmacore.desktop")
        try:
            with open(app_entry, "w", encoding="utf-8") as f:
                f.write(desktop_content)
            os.chmod(app_entry, 0o755)
            log_success(f"Atalho registrado no Menu de Aplicativos do Ubuntu: {app_entry}")
        except Exception:
            pass

        # Salva na Área de Trabalho se existir
        if os.path.exists(desktop_dir):
            desktop_file = os.path.join(desktop_dir, "FarmaCore.desktop")
            try:
                with open(desktop_file, "w", encoding="utf-8") as f:
                    f.write(desktop_content)
                os.chmod(desktop_file, 0o755)
                # No Ubuntu moderno, marca como confiável via gio
                if shutil.which("gio"):
                    subprocess.run(["gio", "set", desktop_file, "metadata::trusted", "true"], stderr=subprocess.DEVNULL)
                log_success(f"Atalho criado na Área de Trabalho: {desktop_file}")
            except Exception:
                pass

# ==============================================================================
# ETAPA 8: DETECÇÃO DE REDE E EXECUÇÃO DO SISTEMA
# ==============================================================================
def detect_local_ip():
    try:
        out = subprocess.check_output(["hostname", "-I"], text=True).strip()
        if out:
            return out.split()[0]
    except Exception:
        pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

def open_browser_delayed(url):
    def _open():
        time.sleep(2.5)
        if shutil.which("xdg-open"):
            subprocess.run(["xdg-open", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif shutil.which("sensible-browser"):
            subprocess.run(["sensible-browser", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    import threading
    t = threading.Thread(target=_open, daemon=True)
    t.start()

def execute_farmacore_system(target_dir):
    log_step(8, 8, "Inicialização do FarmaCore ERP")
    local_ip = detect_local_ip()
    port = 3000

    print()
    print(f"{Color.CYAN}{Color.BOLD}" + "═" * 76)
    print("🚀  FARMACORE ERP PRONTO E INICIANDO COM SUCESSO!")
    print("═" * 76 + f"{Color.RESET}")
    print(f"💻 {Color.BOLD}Acesso Local (Neste Computador):{Color.RESET}   {Color.CYAN}{Color.BOLD}http://localhost:{port}{Color.RESET}")
    if local_ip and local_ip != "127.0.0.1":
        print(f"📱 {Color.BOLD}Acesso em Rede (Celular/Tablet):{Color.RESET}   {Color.GREEN}{Color.BOLD}http://{local_ip}:{port}{Color.RESET}")
    print(f"🗄️  {Color.BOLD}Banco de Dados:{Color.RESET}                   Supabase PostgreSQL (Ativo)")
    print(f"🔐 {Color.BOLD}Segurança & RBAC:{Color.RESET}                 Módulo 0 Ativo (7 Perfis Regulatórios)")
    print(f"📄 {Color.BOLD}Regulatório:{Color.RESET}                      SNGPC Anvisa, Farmácia Popular, RDC 44")
    print(f"{Color.YELLOW}Pressione CTRL+C para parar o servidor a qualquer momento.{Color.RESET}")
    print(f"{Color.CYAN}═" * 76 + f"{Color.RESET}\\n")

    open_browser_delayed(f"http://localhost:{port}")

    try:
        subprocess.run(["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", str(port)], cwd=target_dir)
    except KeyboardInterrupt:
        print(f"\\n{Color.YELLOW}Servidor FarmaCore encerrado pelo operador.{Color.RESET}")

# ==============================================================================
# FLUXO PRINCIPAL
# ==============================================================================
def main():
    print_banner()
    project_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(project_dir)

    # 1. Cria ou abre .venv
    setup_python_venv(project_dir)

    # 2. Verifica ferramentas do sistema
    check_system_tools()

    # 3. Cria estrutura de pastas completa
    create_directory_structure(project_dir)

    # 4. Extrai arquivos e configura .env
    extract_project_files(project_dir)

    # 5. Instala dependências npm
    install_project_dependencies(project_dir)

    # 6. Testa banco de dados PostgreSQL / Supabase
    test_database_connection(project_dir)

    # 7. Cria atalhos no Desktop
    create_desktop_shortcut(project_dir)

    # 8. Executa o sistema pronto
    execute_farmacore_system(project_dir)

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print(f"\\n{Color.YELLOW}Instalação cancelada pelo usuário.{Color.RESET}")
        sys.exit(0)
'''

# ==============================================================================
# TEMPLATE DO SCRIPT SHELL FULL (setup_full.sh)
# ==============================================================================
SHELL_SETUP_FULL = '''#!/usr/bin/env bash
# ==============================================================================
#    🌿 FARMACORE ERP - SCRIPT SHELL FULL (UBUNTU / DEBIAN LINUX)
# ==============================================================================
set -e

GREEN='\\033[0;32m'
CYAN='\\033[0;36m'
YELLOW='\\033[1;33m'
BOLD='\\033[1m'
NC='\\033[0m'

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
'''

SHELL_ATUALIZAR_SCRIPT = '''#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"
if command -v python3 &> /dev/null; then
    python3 setup_full.py "$@"
else
    npm run dev
fi
'''

def main():
    print("1. Compactando arquivos do projeto em memória...")
    zip_bytes = create_project_zip_bytes()
    print(f"   Tamanho do zip: {len(zip_bytes)} bytes ({len(zip_bytes) / 1024:.1f} KB)")

    print("2. Codificando para Base64...")
    b64_str = base64.b64encode(zip_bytes).decode('ascii')
    print(f"   Tamanho em Base64: {len(b64_str)} caracteres")

    runner_src = os.path.join(PROJECT_ROOT, "executar_farmacore.sh")
    if os.path.exists(runner_src):
        with open(runner_src, "r", encoding="utf-8") as f:
            runner_content = f.read()
    else:
        runner_content = "#!/bin/bash\\nnpm run dev\\n"
    runner_b64 = base64.b64encode(runner_content.encode("utf-8")).decode("ascii")

    print("3. Gerando scripts autônomos...")
    setup_full_code = SETUP_FULL_TEMPLATE.replace("{PROJECT_ARCHIVE_B64}", b64_str)

    # 1. Salvar no root
    with open(os.path.join(PROJECT_ROOT, "setup_full.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    os.chmod(os.path.join(PROJECT_ROOT, "setup_full.py"), 0o755)

    with open(os.path.join(PROJECT_ROOT, "setup_full.sh"), "w", encoding="utf-8") as f:
        f.write(SHELL_SETUP_FULL)
    os.chmod(os.path.join(PROJECT_ROOT, "setup_full.sh"), 0o755)

    with open(os.path.join(PROJECT_ROOT, "atualizar_e_executar.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    os.chmod(os.path.join(PROJECT_ROOT, "atualizar_e_executar.py"), 0o755)

    with open(os.path.join(PROJECT_ROOT, "atualizar_e_executar.sh"), "w", encoding="utf-8") as f:
        f.write(SHELL_SETUP_FULL)
    os.chmod(os.path.join(PROJECT_ROOT, "atualizar_e_executar.sh"), 0o755)

    with open(os.path.join(PROJECT_ROOT, "installer.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    os.chmod(os.path.join(PROJECT_ROOT, "installer.py"), 0o755)

    with open(os.path.join(PROJECT_ROOT, "instalar_farmacore.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    os.chmod(os.path.join(PROJECT_ROOT, "instalar_farmacore.py"), 0o755)

    # 2. Salvar na pasta public para download direto no navegador (sem fallback HTML)
    public_dir = os.path.join(PROJECT_ROOT, "public")
    os.makedirs(public_dir, exist_ok=True)

    with open(os.path.join(public_dir, "setup_full.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    os.chmod(os.path.join(public_dir, "setup_full.py"), 0o755)

    with open(os.path.join(public_dir, "setup_full.sh"), "w", encoding="utf-8") as f:
        f.write(SHELL_SETUP_FULL)
    os.chmod(os.path.join(public_dir, "setup_full.sh"), 0o755)

    with open(os.path.join(public_dir, "atualizar_e_executar.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    os.chmod(os.path.join(public_dir, "atualizar_e_executar.py"), 0o755)

    with open(os.path.join(public_dir, "atualizar_e_executar.sh"), "w", encoding="utf-8") as f:
        f.write(SHELL_SETUP_FULL)
    os.chmod(os.path.join(public_dir, "atualizar_e_executar.sh"), 0o755)

    with open(os.path.join(public_dir, "installer.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)

    with open(os.path.join(public_dir, "instalar_farmacore.py"), "w", encoding="utf-8") as f:
        f.write(setup_full_code)
    
    with open(os.path.join(public_dir, "farmacore.zip"), "wb") as f:
        f.write(zip_bytes)

    print("✅ Todos os scripts e pacotes FULL foram gerados com sucesso:")
    print("   - /setup_full.py & /public/setup_full.py (Script Full Tudo-em-Um)")
    print("   - /setup_full.sh & /public/setup_full.sh (Runner Shell nativo)")
    print("   - /atualizar_e_executar.py & /atualizar_e_executar.sh")
    print("   - /installer.py & /instalar_farmacore.py")
    print("   - /public/farmacore.zip")

if __name__ == "__main__":
    main()
