#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Aplica os 6 arquivos de UI + vercel.json no projeto Farma e valida o build.

Uso (Windows):
  1) Copie esta pasta inteira para junto do projeto OU deixe ui_brand_bundle
     ao lado deste script:

       C:\\projetos\\ubjfarma\\Farma\\
       C:\\projetos\\ubjfarma\\aplicar_ui_brand.py
       C:\\projetos\\ubjfarma\\ui_brand_bundle\\   (os arquivos)

  2) cd C:\\projetos\\ubjfarma\\Farma
     python ..\\aplicar_ui_brand.py
     python ..\\aplicar_ui_brand.py --dir .
     python ..\\aplicar_ui_brand.py --dir . --build
     python ..\\aplicar_ui_brand.py --dir . --build --deploy

O script:
  - Copia 6 arquivos de UI + vercel.json
  - Faz backup .bak dos arquivos substituídos
  - Valida marcadores de marca (ubj-*, verde)
  - Opcionalmente npm run build e atualizar_vercel.py --prod
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

IS_WIN = os.name == "nt"

FILES = [
    "src/index.css",
    "src/App.tsx",
    "src/components/layout/Sidebar.tsx",
    "src/components/layout/Header.tsx",
    "src/components/auth/LoginScreen.tsx",
    "src/components/modules/ModDashboard.tsx",
    "vercel.json",
]

# Marcadores mínimos que precisam existir após a cópia
MARKERS = {
    "src/index.css": ["--ubj-green-600", "ubj-app-shell", "ubj-gradient"],
    "src/App.tsx": ["ubj-app-shell"],
    "src/components/layout/Sidebar.tsx": ["ubj-sidebar", "ubj-sidebar-item-active"],
    "src/components/layout/Header.tsx": ["emerald", "backdrop-blur"],
    "src/components/auth/LoginScreen.tsx": ["ubj-gradient", "emerald"],
    "src/components/modules/ModDashboard.tsx": ["ubj-gradient", "ubj-card-hover"],
    "vercel.json": ["rewrites", "index.html"],
}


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


def run(cmd: list[str], cwd: Path) -> int:
    print(f"  $ {' '.join(cmd)}")
    if IS_WIN:
        line = " ".join(f'"{c}"' if " " in c else c for c in cmd)
        r = subprocess.run(line, cwd=str(cwd), shell=True)
    else:
        r = subprocess.run(cmd, cwd=str(cwd))
    return r.returncode


def find_bundle(script_dir: Path, explicit: Path | None) -> Path:
    candidates = []
    if explicit:
        candidates.append(explicit)
    candidates.extend(
        [
            script_dir / "ui_brand_bundle",
            script_dir / "bundle",
            Path.cwd() / "ui_brand_bundle",
            script_dir.parent / "ui_brand_bundle",
        ]
    )
    for c in candidates:
        if (c / "src" / "index.css").is_file() and (c / "vercel.json").is_file():
            return c.resolve()
    print("✖ Pasta ui_brand_bundle não encontrada.", file=sys.stderr)
    print("  Coloque ui_brand_bundle ao lado deste script, com:", file=sys.stderr)
    for f in FILES:
        print(f"    - {f}", file=sys.stderr)
    sys.exit(1)


def main() -> None:
    ap = argparse.ArgumentParser(description="Copia UI brand (6 arquivos + vercel.json) e valida build")
    ap.add_argument("-d", "--dir", default=".", help="Pasta raiz do Farma (com package.json)")
    ap.add_argument("-b", "--bundle", help="Pasta ui_brand_bundle (origem dos arquivos)")
    ap.add_argument("--no-backup", action="store_true", help="Não criar .bak")
    ap.add_argument("--build", action="store_true", help="Rodar npm run build após copiar")
    ap.add_argument("--deploy", action="store_true", help="Após build, tentar atualizar_vercel.py --prod")
    ap.add_argument("--force", action="store_true", help="Copiar mesmo se marcadores já existirem")
    args = ap.parse_args()

    script_dir = Path(__file__).resolve().parent
    repo = Path(args.dir).expanduser().resolve()
    if not (repo / "package.json").is_file():
        print(f"✖ package.json não encontrado em {repo}", file=sys.stderr)
        sys.exit(1)

    bundle = find_bundle(script_dir, Path(args.bundle).expanduser() if args.bundle else None)

    print()
    print("╔══════════════════════════════════════════════════════╗")
    print("║   FarmaCore — aplicar UI brand + vercel.json         ║")
    print("╚══════════════════════════════════════════════════════╝")
    print()
    print(f"✔ Destino : {repo}")
    print(f"✔ Origem  : {bundle}")
    print()

    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_root = repo / f".ui_brand_backup_{stamp}"
    copied = 0
    skipped = 0

    for rel in FILES:
        src = bundle / rel
        dst = repo / rel
        if not src.is_file():
            print(f"✖ Falta no bundle: {rel}", file=sys.stderr)
            sys.exit(1)

        dst.parent.mkdir(parents=True, exist_ok=True)

        # Skip if already has markers and not --force
        if dst.is_file() and not args.force:
            text = dst.read_text(encoding="utf-8", errors="replace")
            need = MARKERS.get(rel, [])
            if need and all(m in text for m in need):
                print(f"· já ok  {rel}")
                skipped += 1
                continue

        if dst.is_file() and not args.no_backup:
            backup_root.mkdir(parents=True, exist_ok=True)
            bdest = backup_root / rel
            bdest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(dst, bdest)

        shutil.copy2(src, dst)
        print(f"✔ copiado {rel}")
        copied += 1

    print()
    print(f"Copiados: {copied}  |  Já estavam ok: {skipped}")
    if backup_root.exists():
        print(f"Backup:   {backup_root}")

    # Validação de marcadores
    print()
    print("==> Validando marcadores de UI...")
    failed = False
    for rel, markers in MARKERS.items():
        path = repo / rel
        if not path.is_file():
            print(f"✖ ausente: {rel}")
            failed = True
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        missing = [m for m in markers if m not in text]
        if missing:
            print(f"✖ {rel} sem: {', '.join(missing)}")
            failed = True
        else:
            print(f"✔ {rel}")

    if failed:
        print("✖ Validação falhou.", file=sys.stderr)
        sys.exit(1)

    print()
    print("✔ UI brand garantida no projeto.")

    if args.build:
        if not which("npm"):
            print("✖ npm não encontrado no PATH. Reabra o terminal após instalar Node.", file=sys.stderr)
            sys.exit(1)
        print("==> npm install (se necessário)")
        run(["npm", "install", "--no-fund", "--no-audit"], repo)
        print("==> npm run build")
        code = run(["npm", "run", "build"], repo)
        if code != 0:
            print("✖ Build falhou.", file=sys.stderr)
            sys.exit(code)
        dist = repo / "dist" / "index.html"
        if not dist.is_file():
            print("✖ dist/index.html não gerado.", file=sys.stderr)
            sys.exit(1)
        # Confirmar que CSS de marca entrou no bundle (busca no dist)
        dist_text = ""
        for css in (repo / "dist" / "assets").glob("*.css"):
            dist_text += css.read_text(encoding="utf-8", errors="replace")
        if "16a34a" in dist_text or "ubj-" in dist_text or "--ubj-green" in dist_text:
            print("✔ Marcadores de marca encontrados no CSS de dist/")
        else:
            print("! Aviso: não achei tokens ubj no CSS gerado (pode estar sob outros nomes).")
        print("✔ Build OK → dist/")

    if args.deploy:
        deploy_script = None
        for cand in (
            repo / "atualizar_vercel.py",
            script_dir / "atualizar_vercel.py",
            repo.parent / "atualizar_vercel.py",
        ):
            if cand.is_file():
                deploy_script = cand
                break
        if not deploy_script:
            print("! atualizar_vercel.py não encontrado — rode o deploy manualmente.")
        else:
            print(f"==> Deploy via {deploy_script}")
            code = run([sys.executable, str(deploy_script), "--dir", str(repo), "--prod", "--skip-install"], repo)
            if code != 0:
                # tentar sem skip-install
                code = run([sys.executable, str(deploy_script), "--dir", str(repo), "--prod"], repo)
            if code != 0:
                print("✖ Deploy falhou.", file=sys.stderr)
                sys.exit(code)

    print()
    print("Pronto.")
    if not args.build:
        print("  Próximo:  python aplicar_ui_brand.py --dir . --build")
        print("  Deploy:   python aplicar_ui_brand.py --dir . --build --deploy")
        print("  Ou:       python atualizar_vercel.py --prod")
    print()


if __name__ == "__main__":
    main()
