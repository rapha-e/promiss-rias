-- Migration 0008: Índices parciais e compostos de performance para produção
-- Acelera o carregamento do Dashboard, listagem de Promissórias, Renegociação e Logs de Auditoria.

-- 1. Listagem principal de promissórias em aberto ordenadas por última atualização
create index if not exists idx_promissorias_abertas_updated
  on public.promissorias (updated_at desc, id desc)
  where fundo_perdido = false and saldo_devedor > 0;

-- 2. Consultas por vencimento (Aging, vencidas, vencendo hoje e Renegociação)
create index if not exists idx_promissorias_abertas_vencimento
  on public.promissorias (vencimento asc)
  where fundo_perdido = false and saldo_devedor > 0;

-- 3. Recebimentos recentes no Dashboard (ordenados por última baixa)
create index if not exists idx_promissorias_pagas_updated
  on public.promissorias (updated_at desc)
  where valor_pago > 0;

-- 4. Buscas case-insensitive por cliente_nome (Ficha do Cliente e filtros)
create index if not exists idx_promissorias_cliente_lower
  on public.promissorias (lower(cliente_nome));

-- 5. Consulta rápida de logs de exclusão no Histórico de Compras
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'automacao_logs'
  ) then
    create index if not exists idx_automacao_logs_origem_created
      on public.automacao_logs (origem, created_at desc);
  end if;
end $$;
