#!/usr/bin/env python3
"""
UbjFarma ERP - Sincronizador Automático com GitHub
Diagnóstica permissões de token e realiza git push com tratamento de erros.
"""

import os
import sys
import subprocess
import urllib.request
import urllib.error
import json

def run_cmd(cmd, check=True):
    res = subprocess.run(cmd, shell=True, text=True, capture_output=True)
    if check and res.returncode != 0:
        print(f"Erro ao executar: {cmd}")
        print(res.stderr)
    return res

def main():
    token = ""
    # 1. Procurar em argumentos ou arquivo token.txt
    if len(sys.argv) > 1:
        token = sys.argv[1].strip()
    elif os.path.exists("token.txt"):
        with open("token.txt") as f:
            token = f.read().strip()
    elif os.path.exists("public/assets/aistudio/token_c3772519.txt"):
        with open("public/assets/aistudio/token_c3772519.txt") as f:
            token = f.read().strip()
    
    if not token:
        token = os.environ.get("GITHUB_TOKEN", "").strip()

    if not token:
        print("Uso: python3 sincronizar_github.py <SEU_GITHUB_TOKEN>")
        sys.exit(1)

    print("🔍 Validando token junto à API do GitHub...")
    req = urllib.request.Request(
        "https://api.github.com/user",
        headers={
            "Authorization": f"Bearer {token}",
            "User-Agent": "UbjFarma-Deployer"
        }
    )
    
    try:
        with urllib.request.urlopen(req) as resp:
            user_data = json.loads(resp.read().decode())
            username = user_data.get("login")
            print(f"✅ Autenticado com sucesso como: {username} ({user_data.get('name')})")
    except urllib.error.HTTPError as e:
        print(f"❌ Token inválido ou expirado! Erro HTTP {e.code}: {e.reason}")
        sys.exit(1)

    # 2. Listar repositórios do usuário
    req_repos = urllib.request.Request(
        "https://api.github.com/user/repos?per_page=100",
        headers={
            "Authorization": f"Bearer {token}",
            "User-Agent": "UbjFarma-Deployer"
        }
    )
    repos = []
    try:
        with urllib.request.urlopen(req_repos) as resp:
            repos_data = json.loads(resp.read().decode())
            repos = [r.get("name") for r in repos_data]
    except Exception as e:
        print(f"⚠️ Aviso ao listar repositórios: {e}")

    # Verificar se 'Farma' existe ou 'sistema-farmacia'
    target_repo = "Farma"
    if "Farma" not in repos:
        print(f"⚠️ O repositório '{target_repo}' ainda não foi criado na sua conta do GitHub ({username}).")
        if "sistema-farmacia" in repos:
            print(f"💡 Repositório alternativo encontrado: '{username}/sistema-farmacia'")
            choice = input("Deseja sincronizar com 'sistema-farmacia'? (s/n): ").strip().lower()
            if choice == 's':
                target_repo = "sistema-farmacia"
            else:
                print(f"👉 Por favor, crie o repositório '{target_repo}' em: https://github.com/new")
                sys.exit(1)
        else:
            print(f"👉 Crie o repositório em: https://github.com/new com o nome '{target_repo}'")
            sys.exit(1)

    # 3. Configurar git e fazer push
    repo_url_auth = f"https://x-access-token:{token}@github.com/{username}/{target_repo}.git"
    clean_repo_url = f"https://github.com/{username}/{target_repo}.git"

    print(f"🚀 Enviando commits para: {clean_repo_url}...")
    run_cmd(f"git remote set-url origin {repo_url_auth}")
    
    push_res = run_cmd("git push -u origin main --force", check=False)
    
    # Sempre restaurar a URL limpa por segurança
    run_cmd(f"git remote set-url origin {clean_repo_url}")

    if push_res.returncode == 0:
        print(f"🎉 Sucesso absoluto! O código do UbjFarma está sincronizado:")
        print(f"🔗 {clean_repo_url}")
    else:
        print("❌ Falha no git push:")
        print(push_res.stderr)
        if "denied" in push_res.stderr.lower() or "403" in push_res.stderr:
            print("\n📋 CAUSA DO ERRO 403:")
            print("O token Fine-Grained (github_pat_...) foi criado sem permissão de ESCRITA.")
            print("Para corrigir em 1 minuto:")
            print("1. Acesse: https://github.com/settings/tokens")
            print("2. Clique no seu token e vá em 'Repository permissions' -> 'Contents'")
            print("3. Altere de 'Read-only' para 'Read and write' e salve!")
            print("OU gere um Token Classic com o checkbox [x] repo marcado.")

if __name__ == "__main__":
    main()
