# UbjFarma / FarmaCore

Sistema ERP farmacêutico completo para o mercado brasileiro.

**Módulos:** Segurança & RBAC · Cadastros · PDV · Estoque PEPS · Compras · Fiscal (SNGPC / NFC-e) · Financeiro · CRM · Serviços RDC 44 · Multiloja · Utilitários

## Stack

- React 19 + TypeScript + Vite 8
- Tailwind CSS 4 + Lucide Icons
- Persistência local (localStorage) + sincronização opcional Supabase
- Insights de BI com Gemini (fallback local)

## Pré-requisitos

- Node.js 20+ (ou Bun)
- (Opcional) Chave da API Gemini em `.env.local`
- (Opcional) Projeto Supabase para sync em nuvem

## Como rodar

```bash
# Instalar dependências
npm install
# ou: bun install

# Desenvolvimento
npm run dev

# Build de produção
npm run build

# Verificar tipos
npm run typecheck
```

Acesse: [http://localhost:3000](http://localhost:3000)

### Login de demonstração

| Perfil        | Usuário | Senha   |
|---------------|---------|---------|
| Usuários      | user    |    1234 |

## Estrutura principal

```
src/
  components/
    auth/          # Login
    common/        # ErrorBoundary, Toast, BrandLogo…
    layout/        # Header, Sidebar, SupervisorOverride
    modules/       # Mod0…Mod10 + Dashboard
    supabase/      # Modal de configuração cloud
    installer/     # Instalador Ubuntu
  context/         # Contextos de domínio (Auth, Inventory, Sales…) + fachada usePharmacy()
  services/        # storage, rbac, mockData, supabase, gemini
  types/           # pharmacy.ts, settings.ts
  utils/           # formatters, validators
  server/          # Handlers API Supabase (Vite middleware)
```

## Utilitários de domínio

- `src/utils/formatters.ts` — moeda, CPF/CNPJ, datas, vencimento de lotes
- `src/utils/validators.ts` — CPF, CNPJ, EAN-8/13, e-mail, registro MS
- `src/types/settings.ts` — configurações tipadas do sistema

## Conformidade (domínio)

O sistema modela requisitos típicos de farmácia no Brasil:

- Controlados (Portaria 344) e antimicrobianos
- SNGPC / Anvisa
- Farmácia Popular e PBMs
- Estoque por lote (PEPS/FIFO) e alertas de validade
- Serviços farmacêuticos (RDC 44)
- Multiloja e RBAC por perfil

## Licença

Projeto privado / demonstração. Todos os direitos reservados.

