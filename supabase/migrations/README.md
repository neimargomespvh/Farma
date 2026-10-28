# Migrações Supabase – FarmaCore ERP

## Arquivos

| Ordem | Arquivo | Descrição |
|-------|---------|-----------|
| 1º | `000_drop_old_schema.sql` | **Obrigatório se já rodou o schema antigo** — remove tabelas com id TEXT |
| 2º | `001_farmacore_complete_schema.sql` | Schema completo: tabelas UUID, índices, RLS, triggers e view de estoque |

## Como aplicar

### Se você já tentou rodar o schema antes (erro UUID vs TEXT):

1. Acesse o **SQL Editor** do Supabase
2. Execute **primeiro** o `000_drop_old_schema.sql`
3. Depois execute o `001_farmacore_complete_schema.sql`
4. Confirme que não houve erros

### Se for a primeira vez (banco limpo):

1. Execute apenas o `001_farmacore_complete_schema.sql`
2. Confirme que não houve erros

## O que este script cria

### Tabelas
- `farma_branches` – Filiais
- `farma_profiles` – Perfis (vinculados a `auth.users`)
- `farma_products` – Produtos/medicamentos
- `farma_batches` – Lotes (PEPS/FIFO normalizado)
- `farma_clients` – Clientes/pacientes
- `farma_prescribers` – Médicos
- `farma_suppliers` – Fornecedores
- `farma_pbms` – Planos PBM
- `farma_sales` – Vendas (PDV)
- `farma_cashier_sessions` – Sessões de caixa
- `farma_sngpc` – Transmissões SNGPC
- `farma_financial_entries` – Contas a pagar/receber
- `farma_clinical_services` – Serviços RDC 44
- `farma_transfers` – Transferências entre filiais
- `farma_purchase_orders` – Pedidos de compra
- `farma_audit_logs` – Auditoria com hash chain
- `farma_settings` – Configurações
- `farma_rbac_overrides` – Sobrescritas de permissão

### Segurança
- Row Level Security (RLS) em todas as tabelas
- Políticas por filial + role `admin`
- Auditoria imutável (sem UPDATE/DELETE)
- Trigger que cria `farma_profiles` automaticamente no signup

### Performance
- Índices em EAN, validade de lote, vendas por filial, CPF, etc.
- View `v_stock_summary` (estoque consolidado + próxima validade)

## Próximos passos após a migração

1. Criar o primeiro usuário no **Authentication → Users**
2. Atualizar o registro em `farma_profiles`:
   ```sql
   UPDATE farma_profiles
   SET role = 'admin',
       branch_ids = ARRAY['<uuid-da-filial>']::uuid[]
   WHERE email = 'seu@email.com';
   ```
3. Configurar no frontend:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. Implementar os repositories e trocar o `StorageService` gradualmente

## Observações importantes

- **Senhas** nunca são armazenadas em `farma_profiles` (usa `auth.users`)
- **Lotes** estão normalizados (não mais JSONB dentro do produto)
- A claim de “blockchain” foi substituída por **hash chain SHA-256** na tabela de auditoria
- O script `001` é **idempotente** em banco limpo (`IF NOT EXISTS` / `CREATE OR REPLACE`)
- Se o erro `uuid and text` aparecer, sempre rode o `000` antes do `001`
