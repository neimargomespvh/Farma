#!/usr/bin/env python3
"""
UbjFarma ERP - Gerador Automático de APK Android
Compatível com Windows, Linux e macOS
"""

import os
import sys
import shutil
import subprocess
import json

GREEN = "\033[92m"
YELLOW = "\033[93m"
CYAN = "\033[96m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"

def print_header():
    print(f"{CYAN}{'='*65}{RESET}")
    print(f"{GREEN}{BOLD}    UbjFarma ERP - Gerador de Aplicativo Android (APK Native){RESET}")
    print(f"{CYAN}{'='*65}{RESET}\n")

def run(cmd, desc=None, check=True):
    if desc:
        print(f"{CYAN}>>> {desc}...{RESET}")
    try:
        res = subprocess.run(cmd, shell=True, check=check, text=True, capture_output=False)
        return res.returncode == 0
    except subprocess.CalledProcessError as e:
        print(f"{RED}Erro na execução do comando: {cmd}{RESET}")
        if check:
            sys.exit(1)
        return False

def main():
    print_header()

    # 1. Checar se node e npm existem
    if shutil.which("node") is None or shutil.which("npm") is None:
        print(f"{RED}Erro: Node.js e NPM precisam estar instalados no seu computador.{RESET}")
        print("Baixe em: https://nodejs.org/")
        sys.exit(1)

    print(f"{GREEN}✓ Node.js e NPM detectados com sucesso.{RESET}")

    # 2. Instalar dependências se necessário
    print(f"\n{CYAN}[1/6] Verificando dependências do projeto (npm install)...{RESET}")
    run("npm install --legacy-peer-deps", "Garantindo pacotes atualizados")

    # 3. Compilar Web
    print(f"\n{CYAN}[2/6] Compilando frontend web otimizado (npm run build)...{RESET}")
    run("npm run build", "Executando build do Vite")

    if not os.path.isdir("dist"):
        print(f"{RED}Erro: Pasta dist/ não encontrada após o build.{RESET}")
        sys.exit(1)
    print(f"{GREEN}✓ Build Web pronto em ./dist{RESET}")

    # 3. Configurar capacitor.config.json
    print(f"\n{CYAN}[2/5] Gerando configuração do Capacitor para Android...{RESET}")
    cap_config = {
        "appId": "br.com.ubjfarma.erp",
        "appName": "UbjFarma ERP",
        "webDir": "dist",
        "bundledWebRuntime": False,
        "server": {
            "cleartext": True,
            "androidScheme": "https",
            "allowNavigation": ["*"]
        },
        "android": {
            "allowMixedContent": True,
            "captureInput": True,
            "webContentsDebuggingEnabled": False
        }
    }
    with open("capacitor.config.json", "w", encoding="utf-8") as f:
        json.dump(cap_config, f, indent=2)
    print(f"{GREEN}✓ capacitor.config.json gerado.{RESET}")

    # 4. Instalar Capacitor se necessário
    print(f"\n{CYAN}[3/5] Verificando dependências nativas Capacitor...{RESET}")
    run("npm install @capacitor/core @capacitor/cli @capacitor/android --save-dev --legacy-peer-deps", "Instalando Capacitor Android")

    # 5. Adicionar e sincronizar Android
    print(f"\n{CYAN}[4/5] Sincronizando arquivos Web com o projeto Android...{RESET}")
    if not os.path.isdir("android"):
        run("npx cap add android", "Criando plataforma Android nativa")
    run("npx cap sync android", "Sincronizando assets e plugins")

    # 6. Injetar permissões no AndroidManifest.xml
    manifest_path = os.path.join("android", "app", "src", "main", "AndroidManifest.xml")
    if os.path.isfile(manifest_path):
        with open(manifest_path, "r", encoding="utf-8") as f:
            manifest_content = f.read()
        
        permissions = [
            '<uses-permission android:name="android.permission.INTERNET" />',
            '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
            '<uses-permission android:name="android.permission.CAMERA" />',
            '<uses-permission android:name="android.permission.BLUETOOTH" />',
            '<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />',
            '<uses-feature android:name="android.hardware.camera" android:required="false" />'
        ]
        
        needed = [p for p in permissions if p not in manifest_content]
        if needed:
            idx = manifest_content.find("<manifest")
            if idx != -1:
                close_tag_idx = manifest_content.find(">", idx)
                if close_tag_idx != -1:
                    insert_text = "\n    " + "\n    ".join(needed)
                    manifest_content = manifest_content[:close_tag_idx+1] + insert_text + manifest_content[close_tag_idx+1:]
                    with open(manifest_path, "w", encoding="utf-8") as f:
                        f.write(manifest_content)
                    print(f"{GREEN}✓ Permissões de Câmera (Código de Barras), Bluetooth e Rede injetadas.{RESET}")

    # 7. Compilar APK se Gradle / Java estiverem disponíveis
    print(f"\n{CYAN}[5/5] Verificando ambiente de compilação Gradle/Java...{RESET}")
    has_java = shutil.which("javac") is not None or shutil.which("java") is not None
    gradlew_path = os.path.join("android", "gradlew" if os.name != "nt" else "gradlew.bat")
    
    apk_built = False
    if has_java and os.path.isfile(gradlew_path):
        print(f"{CYAN}Compilando APK nativo com Gradle...{RESET}")
        cmd = f"cd android && {'./gradlew assembleDebug' if os.name != 'nt' else 'gradlew.bat assembleDebug'}"
        if run(cmd, check=False):
            apk_path = os.path.join("android", "app", "build", "outputs", "apk", "debug", "app-debug.apk")
            if os.path.isfile(apk_path):
                dest_apk = "UbjFarma-ERP-Android.apk"
                shutil.copy(apk_path, dest_apk)
                os.makedirs("public", exist_ok=True)
                shutil.copy(apk_path, os.path.join("public", "UbjFarma-ERP-Android.apk"))
                print(f"\n{GREEN}{BOLD}{'='*65}{RESET}")
                print(f"{GREEN}{BOLD}✓ SUCESSO! APK GERADO COM SUCESSO!{RESET}")
                print(f"{GREEN}Arquivo gerado: {BOLD}{os.path.abspath(dest_apk)}{RESET}")
                print(f"{GREEN}{BOLD}{'='*65}{RESET}")
                apk_built = True

    if not apk_built:
        print(f"\n{YELLOW}{'='*65}{RESET}")
        print(f"{GREEN}{BOLD}✓ PROJETO ANDROID CONFIGURADO COM SUCESSO na pasta ./android{RESET}")
        print(f"{YELLOW}{'='*65}{RESET}")
        print("\nPara compilar o arquivo .apk no seu computador:")
        print(f"  {BOLD}Opção A (Mais fácil - Android Studio):{RESET}")
        print(f"    1. Abra o {CYAN}Android Studio{RESET}")
        print(f"    2. Clique em {CYAN}'Open'{RESET} e selecione a pasta: {BOLD}{os.path.abspath('android')}{RESET}")
        print(f"    3. No menu superior clique em: {CYAN}Build -> Build Bundle(s) / APK(s) -> Build APK(s){RESET}")
        print(f"    4. Pronto! O arquivo {GREEN}app-debug.apk{RESET} será gerado na hora!")
        print(f"\n  {BOLD}Opção B (Pelo GitHub Actions em Nuvem - SEM INSTALAR NADA):{RESET}")
        print(f"    1. Acesse: {CYAN}https://github.com/neimargomespvh/Farma/actions{RESET}")
        print(f"    2. Clique em {CYAN}'Gerar APK Android UbjFarma'{RESET} -> {CYAN}'Run workflow'{RESET}")
        print(f"    3. O GitHub compila o APK em 2 minutos e libera o download direto!")

if __name__ == "__main__":
    main()
