# FORJA — Roadmap: Modo Personal Trainer / Coach

> **Status: PLANEJAMENTO. Não implementado.** Não alterar banco até decisão de cronograma.

## Roles propostos
- `student` (padrão atual de todos os usuários)
- `coach` (personal/profissional, pode prescrever para alunos)
- `admin` (academias, agrupam coaches)

## Tabelas futuras (não criar agora)

```sql
-- Vínculo coach ↔ student
coach_students (
  id uuid PK,
  coach_id uuid REFERENCES profiles(id),
  student_id uuid REFERENCES profiles(id),
  status text CHECK (status IN ('pending','active','paused','revoked')),
  created_at timestamptz DEFAULT now(),
  UNIQUE (coach_id, student_id)
)

-- Convites (link único)
coach_invites (
  id uuid PK,
  coach_id uuid REFERENCES profiles(id),
  invite_code text UNIQUE,
  expires_at timestamptz,
  used_by uuid REFERENCES profiles(id),
  used_at timestamptz,
  created_at timestamptz DEFAULT now()
)

-- Comissões (ligação com afiliados — ver AFFILIATE_PROGRAM.md)
coach_commissions (
  id uuid PK,
  coach_id uuid REFERENCES profiles(id),
  student_id uuid REFERENCES profiles(id),
  subscription_id text,
  amount_cents int,
  status text CHECK (status IN ('pending','paid','reversed')),
  payout_at timestamptz,
  created_at timestamptz DEFAULT now()
)
```

## Acesso ao painel web
- URL: `?app=personal` (já existe placeholder em `src/ui/personal/personal.js`).
- Login: mesmo Supabase Auth, mas tela detecta `profiles.role = 'coach'` para mostrar painel.

## Fluxos futuros
1. **Convite**: coach gera link → aluno se cadastra usando link → vínculo `pending` → coach aprova.
2. **Prescrição de plano**: coach cria plano → vinculado a `student_id` → app do aluno carrega como `activePlan`.
3. **Acompanhamento**: coach vê sessões do aluno em tempo real (Realtime do Supabase nas tabelas existentes).
4. **Mensagens**: tabela `coach_messages` (futuro, fase 2).

## Pré-requisitos antes de implementar
- [ ] Validar 50+ assinantes pagantes do app aluno
- [ ] 5+ personais pedindo ativamente
- [ ] Definir comissão (ver `AFFILIATE_PROGRAM.md`)
- [ ] Modelagem completa de RLS para isolar dados entre coach/aluno
