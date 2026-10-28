# Setup Supabase – FarmaCore ERP

Guia completo para ligar o frontend ao backend Supabase.

---

## Passo 1 — SQL (obrigatório)

1. Abra o **SQL Editor** do seu projeto Supabase
2. Cole e execute o arquivo único:

   `supabase/migrations/FARMACORE_SCHEMA_COMPLETO.sql`

3. Confirme que terminou sem erros

Esse script limpa schema antigo, cria tabelas UUID, índices, RLS, triggers e a view de estoque.

---

## Passo 2 — Criar usuário admin

1. No Supabase: **Authentication → Users → Add user**
2. Informe e-mail e senha
3. Após criar, rode no SQL Editor:

```sql
-- Ajuste o e-mail e, se já tiver filial, o UUID dela
UPDATE farma_profiles
SET
  role = 'admin',
  branch_ids = '{}',          -- vazio = acesso a todas as filiais
  name = 'Administrador',
  username = 'admin'
WHERE email = 'seu@email.com';
```

4. (Opcional) Criar a primeira filial:

```sql
INSERT INTO farma_branches (code, name, cnpj, city, state)
VALUES ('001', 'UbjFarma Matriz', '00.000.000/0001-00', 'Fortaleza', 'CE')
RETURNING id, name;
```

5. Vincular a filial ao admin (use o `id` retornado):

```sql
UPDATE farma_profiles
SET branch_ids = ARRAY['<UUID-DA-FILIAL>']::uuid[]
WHERE email = 'seu@email.com';
```

---

## Passo 3 — Variáveis de ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local`:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Os valores estão em: **Project Settings → API**.

---

## Passo 4 — Instalar dependência

```bash
npm install @supabase/supabase-js
# ou
bun add @supabase/supabase-js
```

---

## Passo 5 — Arquivos já gerados

| Arquivo | Função |
|---------|--------|
| `src/lib/supabaseClient.ts` | Cliente singleton |
| `src/repositories/productRepository.ts` | Products + Batches (PEPS) |
| `src/context/AuthContext.supabase.tsx` | Auth com Supabase |

### Ativar o AuthContext novo

Em `src/context/PharmacyContext.tsx` (ou onde o `AuthProvider` é importado), troque:

```ts
// Antes
import { AuthProvider } from './AuthContext';

// Depois
import { AuthProvider } from './AuthContext.supabase';
```

A interface pública é a mesma — LoginScreen, Sidebar e Header continuam funcionando.

### Login

O login passa a usar **e-mail + senha** do Supabase Auth (não mais username local).  
Ajuste o placeholder da tela de login se necessário.

---

## Passo 6 — Testar

```bash
npm run dev
```

1. Abra http://localhost:3000
2. Faça login com o e-mail/senha criados no Auth
3. Verifique se o perfil e as filiais carregam
4. Teste criar um produto via repository (ou pela UI quando integrada)

---

## Checklist de validação

- [ ] SQL rodou sem erros
- [ ] Usuário existe em Authentication
- [ ] `farma_profiles.role = 'admin'`
- [ ] `.env.local` preenchido
- [ ] `@supabase/supabase-js` instalado
- [ ] AuthProvider apontando para `AuthContext.supabase`
- [ ] Login funciona e carrega perfil

---

## Troubleshooting

| Erro | Causa | Solução |
|------|-------|---------|
| `policy already exists` | Script rodado parcial | Use `FARMACORE_SCHEMA_COMPLETO.sql` (já limpa policies) |
| `uuid and text` | Tabelas antigas TEXT | O script completo já faz DROP antes de CREATE |
| `Perfil não encontrado` | Trigger de signup não rodou | Insira manualmente em `farma_profiles` com o mesmo `id` do `auth.users` |
| Login inválido | Usando username em vez de e-mail | Use o e-mail cadastrado no Auth |
| RLS bloqueando | Usuário sem `branch_ids` | Admin com `branch_ids = '{}'` vê tudo; outros precisam de UUIDs válidos |
