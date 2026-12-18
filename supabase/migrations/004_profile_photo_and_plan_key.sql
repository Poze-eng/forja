-- FORJA - Migration 004 (RC2): foto de perfil + variante de plano ativa
-- Rode DEPOIS de 003_usage_billing_rpc.sql
-- 100% aditiva e idempotente: nao remove, nao renomeia, nao altera dados.
-- Reversao segura: as colunas podem ser ignoradas pelo app antigo sem erro.

-- 1) Foto de perfil persistida no perfil (hoje so vive no state/localStorage)
alter table public.profiles
  add column if not exists photo_url text,
  add column if not exists photo_pos text; -- "X% Y%" (object-position)

-- 2) Variante comercial ativa (pro_monthly | pro_yearly | pro_plus_monthly |
--    pro_plus_yearly). O frontend JA usa user.activePlanKey desde a
--    v1.2.1-beta.1, mas o campo nao era persistido no Supabase — ao trocar
--    de dispositivo a variante se perdia. Esta coluna fecha essa lacuna.
alter table public.profiles
  add column if not exists active_plan_key text;

-- Observacao: nenhum indice ou policy nova e necessario — as policies de
-- profiles (001) ja cobrem a linha inteira (auth.uid() = id).
