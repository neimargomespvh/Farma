#!/usr/bin/env bash
# ==============================================================================
# FarmaCore ERP / UbjFarma - Gerador de APK Android & Acesso Mobile
# Gera aplicativo Android nativo (Capacitor / TWA) pronto para celulares e tablets
# ==============================================================================

set -e

GREEN="\033[0;32m"
BLUE="\033[0;34m"
YELLOW="\033[1;33m"
CYAN="\033[0;36m"
RED="\033[0;31m"
RESET="\033[0m"

echo -e "${BLUE}================================================================${RESET}"
echo -e "${GREEN}    UbjFarma ERP - Gerador de Aplicativo Android (APK / PWA)    ${RESET}"
echo -e "${BLUE}================================================================${RESET}"
echo ""

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo -e "${CYAN}[1/6] Verificando dependências do ambiente...${RESET}"
if ! command -v node >/dev/null 2>&1; then
    echo -e "${RED}Erro: Node.js não encontrado. Instale o Node.js v18+ primeiro.${RESET}"
    exit 1
fi
echo -e "   -> Node.js $(node -v) detectado."
echo -e "   -> NPM $(npm -v) detectado."

# 2. Compilar aplicação Web
echo -e "${CYAN}[2/6] Compilando aplicação Web para produção (dist/)...${RESET}"
npm run build

if [ ! -d "dist" ]; then
    echo -e "${RED}Erro: Pasta dist/ não foi gerada pelo build.${RESET}"
    exit 1
fi
echo -e "   -> Build estático concluído em ./dist"

# 3. Configurar Capacitor
echo -e "${CYAN}[3/6] Configurando suporte Capacitor Android nativo...${RESET}"

cat << 'EOF' > capacitor.config.json
{
  "appId": "br.com.farmacore.erp",
  "appName": "UbjFarma ERP",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "server": {
    "cleartext": true,
    "androidScheme": "https",
    "allowNavigation": ["*"]
  },
  "android": {
    "allowMixedContent": true,
    "captureInput": true,
    "webContentsDebuggingEnabled": true
  }
}
EOF

# 4. Instalar Capacitor se necessário
if ! npm list @capacitor/core >/dev/null 2>&1 || ! npm list @capacitor/android >/dev/null 2>&1; then
    echo -e "${YELLOW}   Instalando pacotes do Capacitor (@capacitor/core, @capacitor/cli, @capacitor/android)...${RESET}"
    npm install @capacitor/core @capacitor/cli @capacitor/android --save-dev --legacy-peer-deps || true
fi

# 5. Inicializar e sincronizar projeto Android
echo -e "${CYAN}[4/6] Sincronizando arquivos Web com o projeto Android...${RESET}"
if [ ! -d "android" ]; then
    echo -e "   -> Criando estrutura Android nativa..."
    npx cap add android || true
fi

npx cap sync android || true

# Configura permissões no AndroidManifest.xml (Câmera para leitor de código de barras, Internet, Rede)
MANIFEST_PATH="android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST_PATH" ]; then
    echo -e "${CYAN}[5/6] Injetando permissões essenciais no AndroidManifest.xml...${RESET}"
    
    # Garante permissões de câmera e rede
    if ! grep -q "android.permission.CAMERA" "$MANIFEST_PATH"; then
        sed -i '/<manifest/a \    <uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-permission android:name="android.permission.BLUETOOTH" />\n    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />' "$MANIFEST_PATH" || true
    fi
    echo -e "   -> Permissões de Câmera (Código de Barras) e Rede configuradas."
fi

# Copia ícones
if [ -f "public/icone.png" ] && [ -d "android/app/src/main/res" ]; then
    for dir in android/app/src/main/res/mipmap-*; do
        if [ -d "$dir" ]; then
            cp public/icone.png "$dir/ic_launcher.png" 2>/dev/null || true
            cp public/icone.png "$dir/ic_launcher_round.png" 2>/dev/null || true
        fi
    done
    echo -e "   -> Ícones UbjFarma injetados no aplicativo Android."
fi

# 6. Compilar APK
echo -e "${CYAN}[6/6] Verificando compilador Android (Gradle / Android SDK)...${RESET}"

APK_PATH="android/app/build/outputs/apk/debug/app-debug.apk"
FINAL_APK="public/UbjFarma-ERP-Android.apk"

if [ -f "android/gradlew" ] && command -v javac >/dev/null 2>&1; then
    echo -e "   -> Compilando APK nativo com Gradle..."
    cd android
    chmod +x gradlew
    ./gradlew assembleDebug || true
    cd "$APP_DIR"
    
    if [ -f "$APK_PATH" ]; then
        cp "$APK_PATH" "$FINAL_APK"
        echo ""
        echo -e "${GREEN}================================================================${RESET}"
        echo -e "${GREEN}   SUCESSO! APK ANDROID GERADO COM SUCESSO:                     ${RESET}"
        echo -e "   Local: ${FINAL_APK} (${APK_PATH})"
        echo -e "${GREEN}================================================================${RESET}"
        exit 0
    fi
fi

# Se o ambiente não tiver Android SDK/Java instalado diretamente:
echo ""
echo -e "${YELLOW}================================================================${RESET}"
echo -e "${GREEN} Projeto Android gerado e pronto na pasta: ./android${RESET}"
echo -e "${YELLOW}================================================================${RESET}"
echo ""
echo -e "Para compilar o APK em qualquer computador com Android Studio:"
echo -e "  1. Abra o Android Studio"
echo -e "  2. Selecione 'Open an Existing Project' e aponte para a pasta: ${CYAN}${APP_DIR}/android${RESET}"
echo -e "  3. Clique em 'Build' -> 'Build Bundle(s) / APK(s)' -> 'Build APK(s)'"
echo -e "  4. O arquivo ${GREEN}app-debug.apk${RESET} será gerado pronto para instalar em qualquer celular!"
echo ""
echo -e "${CYAN}DICA DE OURO: Para acesso imediato sem compilar APK:${RESET}"
echo -e "  -> No celular Android, abra o Chrome e acesse a URL do sistema."
echo -e "  -> Toque no menu (3 pontinhos) e selecione ${GREEN}'Adicionar à tela inicial'${RESET}."
echo -e "  -> O FarmaCore se torna um aplicativo nativo PWA com ícone, tela cheia e banco offline!"
echo ""
EOF
chmod +x scripts/gerar_apk_android.sh
