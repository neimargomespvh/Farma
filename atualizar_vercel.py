#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FarmaCore / UbjFarma — Deploy na Vercel
Produção: https://farma-2weh.vercel.app
Projeto:  farma-2weh  |  Team: ubj-farma

Uso:
  python atualizar_vercel.py --prod
  python atualizar_vercel.py --dir C:\\projetos\\ubjfarma\\Farma --prod
  python atualizar_vercel.py --link-only
  python atualizar_vercel.py --skip-build --prod
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

PROD_URL = "https://farma-2weh.vercel.app"
PROJECT_NAME = "farma-2weh"  # nome válido: minúsculas, sem '---'
IS_WIN = os.name == "nt"


def which(cmd: str) -> str | None:
    found = shutil.which(cmd)
    if found:
        return found
    if IS_WIN:
        for ext in (".cmd", ".bat", ".exe"):
            found = shutil.which(cmd + ext)
            if found:
                return found
    return None


def run(
    cmd: list[str],
    cwd: Path | None = None,
    check: bool = True,
    capture: bool = False,
) -> subprocess.CompletedProcess:
    print(f"  $ {' '.join(cmd)}")
    if IS_WIN:
        line = " ".join(f'"{c}"' if " " in c else c for c in cmd)
        return subprocess.run(
            line,
            cwd=str(cwd) if cwd else None,
            check=check,
            shell=True,
            capture_output=capture,
            text=True if capture else None,
        )
    return subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        check=check,
        capture_output=capture,
        text=True if capture else None,
    )


def ensure_cmd(name: str, hint: str = "") -> str:
    path = which(name)
    if not path:
        print(f"✖ Comando não encontrado: {name}", file=sys.stderr)
        if hint:
            print(f"  {hint}", file=sys.stderr)
        sys.exit(1)
    return path


def ensure_vercel_json(repo: Path) -> None:
    """Garante vercel.json válido (sem name inválido)."""
    path = repo / "vercel.json"
    data = {
        "framework": "vite",
        "buildCommand": "npm run build",
        "outputDirectory": "dist",
        "rewrites": [{"source": "/(.*)", "destination": "/index.html"}],
    }
    if path.is_file():
        try:
            existing = json.loads(path.read_text(encoding="utf-8"))
            # Remove name inválido se existir
            if "name" in existing:
                n = str(existing.get("name", ""))
                if "---" in n or n != n.lower() or not n:
                    existing.pop("name", None)
                    print("! Removido campo 'name' inválido do vercel.json")
            # Garante rewrites
            if "rewrites" not in existing:
                existing["rewrites"] = data["rewrites"]
            if "outputDirectory" not in existing:
                existing["outputDirectory"] = "dist"
            if "framework" not in existing:
                existing["framework"] = "vite"
            path.write_text(json.dumps(existing, indent=2) + "\n", encoding="utf-8")
            print("✔ vercel.json verificado")
            return
        except Exception:
            pass
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print("✔ vercel.json criado")


def is_linked(repo: Path) -> bool:
    proj = repo / ".vercel" / "project.json"
    if not proj.is_file():
        return False
    try:
        data = json.loads(proj.read_text(encoding="utf-8"))
        return bool(data.get("projectId") or data.get("projectName"))
    except Exception:
        return False


def link_project(repo: Path) -> None:
    """Associa a pasta ao projeto farma-2weh (não cria nome inválido)."""
    print(f"==> Vinculando ao projeto Vercel '{PROJECT_NAME}'...")
    # vercel link --project farma-2weh --yes
    # Em versões recentes: vercel link --yes --project <name>
    attempts = [
        ["vercel", "link", "--yes", "--project", PROJECT_NAME],
        ["vercel", "link", "--yes", f"--project={PROJECT_NAME}"],
    ]
    last_err = None
    for cmd in attempts:
        try:
            r = run(cmd, cwd=repo, check=False, capture=True)
            if r.returncode == 0:
                print(f"✔ Link OK → {PROJECT_NAME}")
                if r.stdout:
                    print(r.stdout.strip()[:500])
                return
            last_err = (r.stdout or "") + (r.stderr or "")
            if last_err.strip():
                print(last_err.strip()[:800])
        except Exception as e:
            last_err = str(e)

    print("! Link automático falhou. Faça manualmente:", file=sys.stderr)
    print("    vercel login", file=sys.stderr)
    print(f"    vercel link --yes --project {PROJECT_NAME}", file=sys.stderr)
    print("  Escolha o time ubj-farma se pedir.", file=sys.stderr)
    if last_err:
        print(last_err[:500], file=sys.stderr)
    sys.exit(1)


def deploy(repo: Path, prod: bool) -> None:
    """Deploy explícito no projeto linkado."""
    cmd = ["vercel", "deploy", "--yes"]
    if prod:
        cmd.append("--prod")
    # Força o nome do projeto se a CLI aceitar (algumas versões)
    # Preferimos depender do .vercel/project.json após link

    print(f"==> Deploy {'PRODUÇÃO' if prod else 'PREVIEW'} → {PROD_URL}")
    r = run(cmd, cwd=repo, check=False, capture=True)
    out = (r.stdout or "") + (r.stderr or "")
    if out.strip():
        print(out.strip())

    if r.returncode != 0:
        # Mensagem clássica de nome inválido → tentar re-link
        if "Project names" in out or "400" in out or "---" in out:
            print("! Erro de nome de projeto. Re-vinculando...")
            # Remove link quebrado
            vercel_dir = repo / ".vercel"
            if vercel_dir.is_dir():
                shutil.rmtree(vercel_dir, ignore_errors=True)
            link_project(repo)
            r2 = run(cmd, cwd=repo, check=False, capture=True)
            out2 = (r2.stdout or "") + (r2.stderr or "")
            if out2.strip():
                print(out2.strip())
            if r2.returncode != 0:
                print("✖ Deploy ainda falhou após re-link.", file=sys.stderr)
                print("  Rode manualmente:", file=sys.stderr)
                print(f"    vercel link --yes --project {PROJECT_NAME}", file=sys.stderr)
                print("    vercel --prod --yes", file=sys.stderr)
                sys.exit(r2.returncode or 1)
            print("✔ Deploy concluído")
            print(f"  Produção: {PROD_URL}")
            return
        print("✖ Deploy falhou.", file=sys.stderr)
        sys.exit(r.returncode or 1)

    print("✔ Deploy concluído")
    print(f"  Produção: {PROD_URL}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Deploy FarmaCore → farma-2weh.vercel.app")
    ap.add_argument("-d", "--dir", default=".", help="Pasta do projeto")
    ap.add_argument("--prod", action="store_true", default=True)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--skip-install", action="store_true")
    ap.add_argument("--skip-build", action="store_true")
    ap.add_argument("--link-only", action="store_true", help="Só vincula ao projeto farma-2weh")
    ap.add_argument("--no-cli", action="store_true")
    ap.add_argument("--git-push", action="store_true")
    ap.add_argument("-m", "--message", default="chore: atualiza FarmaCore (deploy automático)")
    ap.add_argument("-p", "--patch", help="Ignorado se falhar (compat)")
    args = ap.parse_args()

    prod = not args.preview
    repo = Path(args.dir).expanduser().resolve()
    if not (repo / "package.json").is_file():
        print(f"✖ package.json não encontrado em {repo}", file=sys.stderr)
        sys.exit(1)

    print()
    print("╔══════════════════════════════════════════════════════╗")
    print("║   FarmaCore → Vercel  ·  farma-2weh.vercel.app       ║")
    print("╚══════════════════════════════════════════════════════╝")
    print()
    print(f"✔ Projeto local: {repo}")
    print(f"✔ Projeto Vercel: {PROJECT_NAME}")
    if IS_WIN:
        print("✔ Ambiente: Windows")

    ensure_cmd("node", "Instale Node.js 20+ e reabra o terminal.")
    ensure_cmd("npm", "O npm vem com o Node.js.")

    ensure_vercel_json(repo)

    # Garante package.json name válido (sem afetar deploy, mas evita confusão)
    try:
        pkg_path = repo / "package.json"
        pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
        if pkg.get("name") and ("---" in str(pkg["name"]) or str(pkg["name"]) != str(pkg["name"]).lower()):
            pkg["name"] = "farmacore-erp"
            pkg_path.write_text(json.dumps(pkg, indent=2) + "\n", encoding="utf-8")
            print("✔ package.json name normalizado → farmacore-erp")
    except Exception:
        pass

    if not args.skip_install and not args.link_only:
        print("==> npm install")
        run(["npm", "install", "--no-fund", "--no-audit"], cwd=repo)
        print("✔ Dependências OK")

    if not args.skip_build and not args.link_only:
        print("==> npm run build")
        r = run(["npm", "run", "build"], cwd=repo, check=False)
        if r.returncode != 0:
            print("✖ Build falhou.", file=sys.stderr)
            sys.exit(r.returncode or 1)
        print("✔ Build OK")

    if args.git_push:
        ensure_cmd("git")
        run(["git", "add", "-A"], cwd=repo)
        st = run(["git", "diff", "--cached", "--quiet"], cwd=repo, check=False)
        if st.returncode != 0:
            run(["git", "commit", "-m", args.message], cwd=repo, check=False)
        branch = run(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=repo, capture=True).stdout.strip()
        run(["git", "push", "-u", "origin", branch], cwd=repo)
        print(f"✔ Push origin/{branch}")

    if args.no_cli and not args.link_only:
        print("(--no-cli) Pulando Vercel CLI.")
        return

    if not which("vercel"):
        print("==> Instalando vercel CLI")
        run(["npm", "install", "-g", "vercel"])
    ensure_cmd("vercel", "npm install -g vercel")

    # Auth
    token = os.environ.get("VERCEL_TOKEN")
    if not token:
        who = run(["vercel", "whoami"], cwd=repo, check=False, capture=True)
        if who.returncode != 0:
            print("! Não autenticado → vercel login")
            run(["vercel", "login"], cwd=repo)
        else:
            name = (who.stdout or "").strip()
            if name:
                print(f"✔ Logado: {name}")
    else:
        print("✔ VERCEL_TOKEN no ambiente")

    # Link obrigatório ao farma-2weh
    if not is_linked(repo) or args.link_only:
        link_project(repo)
        if args.link_only:
            print("✔ Apenas link concluído.")
            return
    else:
        print("✔ Já vinculado (.vercel/project.json)")

    if not args.link_only:
        deploy(repo, prod=prod)

    print()
    print(f"Pronto. Abra {PROD_URL} (Ctrl+F5).")
    print()


if __name__ == "__main__":
    main()
