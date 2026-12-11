#!/bin/bash
# ==============================================================================
# UbjFarma ERP - Script de Sincronização e Push com o GitHub
# Repositório: https://github.com/neimargomespvh/Farma
# ==============================================================================

set -e

echo "🚀 Iniciando sincronização com o GitHub..."
echo "📦 Repositório alvo: https://github.com/neimargomespvh/Farma.git"

# Garantir branch main
git branch -M main

# Se um token foi passado como argumento ou variável de ambiente GITHUB_TOKEN
if [ -n "$1" ]; then
    TOKEN="$1"
elif [ -n "$GITHUB_TOKEN" ]; then
    TOKEN="$GITHUB_TOKEN"
else
    echo ""
    echo "🔑 Para autenticar com o GitHub (requisito oficial do GitHub):"
    echo "1. Crie um Personal Access Token (PAT) em: https://github.com/settings/tokens"
    echo "   (com a permissão 'repo' marcada)"
    echo ""
    read -sp "👉 Digite ou cole seu GitHub Personal Access Token (PAT): " TOKEN
    echo ""
fi

if [ -z "$TOKEN" ]; then
    echo "❌ Token não informado. Operação cancelada."
    exit 1
fi

echo "🔄 Configurando credencial remota e enviando commits..."
git remote set-url origin "https://${TOKEN}@github.com/neimargomespvh/Farma.git"

# Tentar push
if git push -u origin main --force; then
    echo "✅ Sincronização concluída com sucesso no GitHub!"
    echo "🔗 Acesse: https://github.com/neimargomespvh/Farma"
else
    echo "❌ Erro ao enviar os dados. Verifique se o repositório existe e se o token tem permissão de escrita ('repo')."
    # Restaurar remote limpo sem expor o token
    git remote set-url origin "https://github.com/neimargomespvh/Farma.git"
    exit 1
fi

# Restaurar remote limpo sem expor o token no config
git remote set-url origin "https://github.com/neimargomespvh/Farma.git"
echo "🔒 URL remota redefinida para https padrão por segurança."
