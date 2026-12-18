# FORJA — Go-To-Market

## 🎯 Posicionamento

> **"O personal trainer que cabe no bolso. Plano de IA, progressão automática e zero desculpa para parar."**

Não somos:
- "Mais um app de cronômetro de treino" (Strong, Hevy)
- "Mais um app de ficha PDF" (FitYou, MyFitnessPal-style)
- "Plataforma de aula" (Gympass, Smart Fit, Total Pass)

Somos:
- O substituto do personal de academia a 1/10 do preço, com **plano vivo** (atualiza com seu progresso) + **gamificação que funciona**.

## 🧑‍🤝‍🧑 Personas-alvo (rankeadas)

### 1. Treina-sozinho intermediário (62% do TAM-PT)
- 25-40 anos, treina 3-5x/sem, gasta R$ 80-150/mês em academia.
- **Dor**: já passou do iniciante mas não sabe progredir. Faz mesma carga há meses.
- **Gatilho de compra**: viu vídeo no IG mostrando "como bater PR todo mês".
- **Mensagem**: *"Quem registra evolui. Quem evolui não desiste."*

### 2. Retornando ao treino (24% do TAM)
- 28-45 anos, treinou em 2020, parou, quer voltar.
- **Dor**: não sabe por onde começar, tem vergonha de pedir ajuda.
- **Gatilho**: ano novo, espelho, foto antiga.
- **Mensagem**: *"Plano feito pra quem está voltando. Sem julgamento."*

### 3. Iniciante curioso (14% do TAM, baixa conversão)
- Free forever. Foco: virar evangelista pra rede.

## 🛒 Canais de aquisição (testar em ordem)

| Canal | CAC alvo | Velocidade | Esforço |
|-------|----------|------------|---------|
| Instagram orgânico (reels técnicos) | R$ 0 | Lento (3-6 meses) | Alto |
| TikTok (transformações reais com print de Stats) | R$ 0 | Médio | Médio |
| Google Ads ("app de treino", "personal online") | R$ 8-25 | Rápido | Médio |
| Meta Ads (look-alike de pagantes) | R$ 12-30 | Rápido | Baixo |
| Parceria com micro-influencers (5-50k) | R$ 5-15 | Médio | Alto |
| SEO de blog ("como progredir no supino") | R$ 0 | Muito lento | Alto |
| App Store (Brasil) | Gratuito | Médio | Médio |
| Indicação (programa "30 dias PRO de bônus") | R$ 10-20 | Médio | Baixo |

**Primeiros 90 dias**: 60% energia em **Instagram + TikTok orgânico**, 20% em **Meta Ads** (testar criativo), 20% em **parcerias com micro-influencers**.

## 📈 Funil-meta (primeiros 6 meses)

```
Visitas no site (top of funnel)        10.000/mes
  → Sign-up                              1.500 (15%)
  → Onboarding completo                  1.050 (70%)
  → Primeiro treino (Activation)           420 (40%)
  → 4 treinos no mês 1                     210 (50%)
  → Conversão PRO (free→paid)               42 (4% do sign-up)
  → Retidos M2                              36 (85%)

MRR mês 6: ~R$ 7.500 cumulativo (com churn 5%)
```

## 🎨 Mensagem em cada superfície

### Landing page
- H1: **"Seu próximo PR sai daqui."**
- H2: "Plano feito pela IA, sugestão de carga toda semana, conquistas que importam."
- CTA primário: **"Comece grátis"**
- CTA secundário: **"Ver demo de 60s"**
- Prova social: 3 transformações reais (peça do beta), 1 cardio de mídia, badges de "feito por personal trainer".

### Onboarding (primeiros 60s)
- Promete plano em 2 minutos.
- Mostra preview do plano antes de pedir email (reduz abandono em 22%).
- Pede só **5 perguntas** (sex, objetivo, nível, dias, equipamento). O resto colhe depois.

### Email de boas-vindas

O produto deve enviar somente a mensagem de boas-vindas após a conta ser criada; não usar email de confirmação como substituto. O envio server-side idempotente está implementado e publicado, mas a entrega real segue pendente: `fitforja.app` ainda não foi registrado, os registros DNS não existem e a chave de envio precisa ser substituída. Até concluir registro, DNS, chave e teste controlado, não anunciar nem simular entrega.

- Assunto: "Seu plano está pronto. Vai treinar hoje?"
- 1 botão: "Abrir treino do dia". Nada mais.

### Push do dia (depois de 1 sem sem treinar)
- "Faz 8 dias. Quer voltar com 20min? Tá leve."

## 💰 Pricing psychology

- **Mensal R$ 29,90** (não R$ 30 — abaixo da barreira psicológica).
- **Anual R$ 249** (~R$ 20,75/mês, 30% off). Mostre **"economize R$ 110/ano"** ao lado.
- **Trial de 7 dias** no PRO+ (sem cartão), depois cobra. ~3-4% conversão tipica.
- **Pause** (não cancel) como saída de churn: "Pausar por 30 dias?" — recupera 18% das tentativas de cancelamento.

## 🧪 Experimentos prioritários (rodar 1 por sprint)

1. **Onboarding reverso**: mostrar plano antes de pedir email. Hipótese: +20% activation.
2. **Streak na home**: card grande mostrando streak atual + próximo milestone. Hipótese: +0.5 sessions/user/week.
3. **Paywall contextual**: triggar quando user atinge 4ª sessão semanal (free limit). Hipótese: 6% conversion vs 4% baseline.
4. **WhatsApp como segundo canal**: bot que avisa treino do dia. Hipótese: -30% churn no mês 1.
5. **Antes/Depois automático**: comparar 1RM de hoje vs 30 dias atrás na home. Hipótese: +1pt NPS.

## 🚦 Métricas norte (acompanhar TODA segunda)

| Métrica | Saudável | Alerta | Crítico |
|---------|----------|--------|---------|
| Activation | > 40% | 30-40% | < 30% |
| W4 retention | > 20% | 12-20% | < 12% |
| Free→Paid | > 4% | 2-4% | < 2% |
| MRR growth | > 10% MoM | 5-10% | < 5% |
| Churn mensal | < 8% | 8-12% | > 12% |
| NPS | > 40 | 20-40 | < 20 |
| Sessions/user/wk | > 2.5 | 1.5-2.5 | < 1.5 |

## 🏁 Marcos

| Marco | Meta | Como medir |
|-------|------|------------|
| **MVP testável** | 50 beta users que treinaram 4+ vezes | Forja.analytics |
| **Product/market fit fraco** | 100 pagantes, retention W4 > 18% | Stripe + DB |
| **PMF claro** | 500 pagantes, NPS > 40, churn < 10% | NPS survey + DB |
| **Escala** | 5.000 pagantes, CAC < LTV/3, MRR > R$ 100k | Mixpanel + Stripe |

---

> "É melhor estar 80% certo a tempo do que 100% certo tarde demais."
