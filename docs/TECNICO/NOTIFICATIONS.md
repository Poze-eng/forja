# FORJA — Notificações (Roadmap e Arquitetura)

**Versão:** 1.2.2-RC2.8
**Status na release:** A central in-app está implementada. Push real e alertas com o aplicativo fechado continuam desabilitados; o app não solicita permissão do sistema.

---

## 1. Princípio fundamental

> **Não pedimos permissão de notificação ao abrir o app.**

Isso é a regra mais importante. Pedir push permission no primeiro segundo:
- Mata a confiança do usuário
- Tem taxa de aceitação ~12%
- Não dá ao usuário razão pra dizer "sim"

**Quando pedir:**
- Depois do **primeiro treino finalizado** (usuário viu valor)
- Quando o usuário **manda mostrar** (Conta → Notificações → Ativar)
- Quando uma ação **explicitamente** pede notificação (ex.: lembrar amanhã)

Esses pontos de contato só podem ser ativados quando o canal push estiver implementado de ponta a ponta; atualmente o app informa que o recurso está desativado e não pede permissão.

Na RC2.8, o sino abre uma rota própria de notificações, exibe um badge com itens não lidos e marca os itens como lidos ao abrir. O feed local registra novos treinos concluídos neste dispositivo e é guardado por conta no `localStorage`; não sincroniza entre dispositivos. O calendário permanece como fonte para consultar o plano. Push e alertas quando o app está fechado ainda exigem uma entrega confiável no servidor e opt-in.

Taxa de aceitação esperada com este timing: **40–60%**.

---

## 2. Casos de notificação previstos

| Código | Tipo | Quando dispara | Frequência | Canal |
|--------|------|---------------|------------|-------|
| `workout_today` | Lembrete | Manhã do dia previsto pelo plano | Diário (planejado) | Push + email |
| `rest_day` | Educativo | Em dias de descanso, lembra de hidratar / dormir | 1x dia | Push |
| `comeback` | Re-engajamento | Usuário não treina há 4+ dias | Máx 1x semana | Push + email |
| `streak_risk` | Anti-churn | Faltam < 4h pra perder streak ativa | Pontual | Push |
| `achievement` | Conquista | Badge desbloqueado | Imediato | In-app + push opcional |
| `plan_expiring` | Comercial | Plano PRO/PRO+ vence em ≤ 7 dias | 1x até 3 dias antes | Email + push |
| `subscription_renewed` | Transacional | Renovação Stripe ok | Imediato | Email |
| `subscription_failed` | Urgente | Cobrança falhou | Imediato + retry 24h | Email + push |
| `weekly_recap` | Engagement | Domingo 19h: resumo da semana | Semanal | Email |

---

## 3. Arquitetura técnica

### 3.0 Email de boas-vindas (RC2.7)

O cadastro autenticado chama `send-welcome-email` após obter sessão. A função obtém o destinatário da identidade autenticada, envia por Resend e registra o estado em `welcome_email_deliveries`; a chave por usuário e o `Idempotency-Key` impedem reenvios acidentais. Falha no email é informada sem desfazer a conta criada.

Antes de habilitar em produção:
- [x] Aplicar `supabase/migrations/005_welcome_email_deliveries.sql`.
- [x] Publicar a Edge Function `send-welcome-email` com validação JWT habilitada.
- [x] Configurar `WELCOME_FROM_EMAIL` e `WELCOME_APP_URL` nos secrets do Supabase; remetente configurado: `FORJA <boas-vindas@fitforja.app>`.
- [ ] Registrar `fitforja.app`, publicar os registros DNS gerados pela Resend no provedor do domínio e verificar o domínio no workspace Resend.
- [ ] Criar nova chave Resend com permissão **Sending access** e substituir `RESEND_API_KEY` nos secrets do Supabase. Não compartilhar a chave em chat.
- [ ] Repetir o teste de entrega com a conta controlada já criada. O primeiro envio foi rejeitado pela Resend com HTTP 403; o domínio ainda não foi registrado.
- `weekly-report` também usa `RESEND_API_KEY`; agora exige `CRON_SECRET` e uma requisição POST assinada antes de processar qualquer envio.

### 3.1 Camadas

```
┌────────────────────────────────────────────┐
│  CLIENT (PWA / Capacitor iOS/Android)      │
│  - registerServiceWorker()                 │
│  - requestPermission() ← timing controlado │
│  - subscribeToPush()                       │
│  - Capacitor PushNotifications plugin      │
└──────────────┬─────────────────────────────┘
               │ FCM token / APNs token
               ▼
┌────────────────────────────────────────────┐
│  SUPABASE                                  │
│  - tabela push_subscriptions               │
│  - tabela notification_preferences         │
│  - Edge Function: send-notification        │
│  - Edge Function: schedule-notifications   │
│    (cron diário/semanal)                   │
└──────────────┬─────────────────────────────┘
               │
               ▼
┌────────────────────────────────────────────┐
│  PROVIDERS                                  │
│  - FCM (Firebase Cloud Messaging) Android  │
│  - APNs (Apple Push) iOS                   │
│  - Resend / SendGrid (email)               │
└────────────────────────────────────────────┘
```

### 3.2 Schema sugerido (migration dedicada)

```sql
-- Push subscriptions
CREATE TABLE push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  device_token TEXT NOT NULL,
  platform TEXT CHECK (platform IN ('ios','android','web')),
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, device_token)
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own tokens" ON push_subscriptions
  USING (auth.uid() = user_id);

-- Preferências
CREATE TABLE notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  workout_reminders BOOLEAN DEFAULT TRUE,
  rest_day_tips BOOLEAN DEFAULT FALSE,
  comeback_messages BOOLEAN DEFAULT TRUE,
  streak_alerts BOOLEAN DEFAULT TRUE,
  achievements BOOLEAN DEFAULT TRUE,
  weekly_recap BOOLEAN DEFAULT TRUE,
  transactional BOOLEAN DEFAULT TRUE,  -- sempre forçado em UI
  quiet_hours_start INTEGER DEFAULT 22,
  quiet_hours_end INTEGER DEFAULT 7,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own prefs" ON notification_preferences
  USING (auth.uid() = user_id);

-- Histórico
CREATE TABLE notifications_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  code TEXT NOT NULL,
  channel TEXT,                 -- 'push' | 'email' | 'in_app'
  payload JSONB,
  delivered_at TIMESTAMPTZ DEFAULT NOW(),
  opened_at TIMESTAMPTZ
);
```

### 3.3 Edge Function: `send-notification`

```ts
// supabase/functions/send-notification/index.ts (esboço)
// POST { user_id, code, override_payload? }
// 1. Lê notification_preferences.
// 2. Aplica quiet hours.
// 3. Busca push_subscriptions ativos do user.
// 4. Envia via FCM/APNs.
// 5. Loga em notifications_log.
```

---

## 4. UX detalhada

### 4.1 Onde aparece o pedido

| Tela | Quando | Como |
|------|--------|------|
| **Dashboard** após 1º treino | Depois de a entrega push estar funcional | Banner sutil com explicação e escolha explícita antes de chamar a permissão do sistema |
| **Conta → Notificações** | Sempre | Estado da funcionalidade, preferências e opção explícita quando o canal estiver operacional |
| **Settings inicial** | Nunca | Não pedimos sem motivo |

### 4.2 Microcopy testado

✅ **Bom:**
> "Quer que a FORJA te lembre dos seus treinos no horário ideal?"
> [Ativar] [Agora não]

❌ **Ruim:**
> "Permitir que app.forja.app envie notificações?"
> [Permitir] [Bloquear]

### 4.3 Quiet hours

Default: 22h–07h (configurável em Conta → Notificações).
Notificações **transacionais** (billing) ignoram quiet hours.

---

## 5. Implementação faseada

### Fase 1 — In-app only (V1.2.x)
- Toast já existe (`Forja.utils.toast`).
- ✅ Central implementada em `#/notifications`, com badge e lista de não lidas na RC2.8. O feed permanece local ao dispositivo/conta.
- Sem push ou email de engajamento; o email transacional de boas-vindas é tratado separadamente.

### Fase 2 — Email transacional (V1.3.0)
- ✅ Base do email de boas-vindas por Resend adicionada e publicada na RC2.7; entrega de produção ainda depende do registro do domínio, DNS verificado e nova chave de envio.
- Integrar templates para subscription renewed/failed e weekly recap.
- Estender a camada transacional sem permitir que o cliente escolha destinatários.

### Fase 3 — Push web (V1.3.x)
- Service worker + Web Push API.
- Funciona em Android Chrome. iOS Safari 16.4+ também (PWA instalado).
- Cobre ~60% dos usuários mobile.

### Fase 4 — Push nativo via Capacitor (V1.4.0)
- Plugin `@capacitor/push-notifications`.
- Setup FCM (Android) e APNs (iOS).
- Build com Capacitor → upload Play Store / App Store.

### Fase 5 — Inteligência (V1.5+)
- Detectar melhor horário por usuário (baseado em histórico).
- A/B testing de mensagens.
- Predição de churn via streak risk.

---

## 6. Métricas a acompanhar

| Métrica | Meta inicial |
|---------|--------------|
| Permission accept rate | > 40% (timing pós-1º treino) |
| Opt-in para weekly recap | > 60% |
| CTR push workout reminder | > 18% |
| CTR push comeback | > 12% |
| Notification → in-app session | > 25% |
| Notification unsubscribe rate | < 5%/mês |

---

## 7. Compliance

- **LGPD**: opt-in explícito por canal. Histórico de consentimento em `notification_preferences.updated_at`.
- **GDPR**: idem (caso lance fora do BR).
- **CAN-SPAM**: unsubscribe em todo email + endereço físico no footer.

---

## 8. Custo estimado (mensal, 10.000 MAU)

| Canal | Custo |
|-------|-------|
| Push FCM/APNs | $0 (gratuito) |
| Email Resend | ~$20/mês (até 50k emails) |
| Edge functions Supabase | ~$5 |
| **Total** | **~$25/mês** |

---

**Última atualização:** V1.2.0 — junho/2026
