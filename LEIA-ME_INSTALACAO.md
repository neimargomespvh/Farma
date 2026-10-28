# FarmaCore ERP / UbjFarma — Pacote Completo v2.0 (Supabase)

## Conteúdo deste pacote

- Frontend React 19 + TypeScript + Vite 8 + Tailwind 4
- Schema SQL completo: `supabase/migrations/FARMACORE_SCHEMA_COMPLETO.sql`
- Cliente Supabase: `src/lib/supabaseClient.ts`
- Repository Produtos/Lotes PEPS: `src/repositories/productRepository.ts`
- AuthContext Supabase: `src/context/AuthContext.supabase.tsx`
- Guia detalhado: `docs/SETUP_SUPABASE.md`

## Instalação rápida

### 1. Banco (Supabase)

1. SQL Editor → cole e execute `supabase/migrations/FARMACORE_SCHEMA_COMPLETO.sql`
2. Authentication → Users → criar usuário (Auto Confirm User)
3. Tornar admin:

```sql
UPDATE farma_profiles
SET role = 'admin', branch_ids = '{}', name = 'Administrador', username = 'admin'
WHERE email = 'seu@email.com';
```

### 2. Frontend

```bash
cd farmacore_app   # ou o nome da pasta extraída
cp .env.example .env.local
# Edite .env.local:
#   VITE_SUPABASE_URL=https://xxxx.supabase.co
#   VITE_SUPABASE_ANON_KEY=eyJ...

npm install
npm run dev
```

Acesse http://localhost:3000  
Login com **e-mail + senha** do Supabase Auth.

### 3. Ativar Auth Supabase

No arquivo que importa o AuthProvider (ex.: `src/context/PharmacyContext.tsx`):

```ts
import { AuthProvider } from './AuthContext.supabase';
```

## Documentação

| Arquivo | Conteúdo |
|---------|----------|
| `docs/SETUP_SUPABASE.md` | Passo a passo completo |
| `README.md` | Visão geral do sistema |
| `supabase/migrations/README.md` | Notas das migrações |

## Módulos

0 Segurança/RBAC · 1 Cadastros · 2 PDV · 3 Estoque PEPS · 4 Compras  
5 Fiscal/SNGPC · 6 Financeiro · 7 CRM · 8 Serviços RDC 44 · 9 Multiloja · 10 Utilitários

---
UbjFarma · FarmaCore ERP · Mais saúde para você!
EOF
