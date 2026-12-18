# 🛡️ FORJA — Painel Admin: como acessar e usar

> O painel e seus atalhos de interface estão disponíveis para contas autorizadas. O acesso visual configurado no cliente não substitui uma autorização administrativa no servidor.

---

## 1. Como acessar

### Passo 1 — Crie sua conta normal no app
Abra o app e cadastre-se com o seu e-mail (ex.: `voce@email.com`).

### Passo 2 — Libere seu acesso de admin
Abra **`config/app-config.js`** e adicione seu e-mail na lista `admins`:
```js
admins: ["voce@email.com"],
```
Salve e recarregue o app (se já estiver no ar, refaça o deploy — ver `DEPLOY_E_PUBLICACAO.md`).

> **Segurança:** a lista `admins` é distribuída junto com o app e serve para mostrar/ocultar a interface, não para autorizar operações privilegiadas no backend. Um campo `role` no perfil também só é confiável se as políticas/RPCs/Edge Functions validarem essa função no servidor.

### Passo 3 — Abra o painel
Duas portas de entrada:
- **Direto pela URL:** `https://seu-app.com/#/admin`
- **Pelo app:** aba **Conta** → atalho de administração (aparece só para admins)

Se o e-mail não estiver autorizado, a tela mostra "Acesso restrito". O link direto exige login; contas admin autorizadas podem abrir o painel sem concluir o onboarding.

---

## 2. O que tem dentro (8 abas)

| Aba | O que mostra |
|---|---|
| **Visão geral** | Usuários totais, conversão Free→Paid, ativos 7d/30d, retenção, churn, treinos da semana, uso de IA |
| **Usuários** | Apenas os perfis permitidos pela sessão e pelas políticas RLS atuais; não é uma listagem global |
| **Funil** | Cadastro → Ativação → 1º treino → Pagante → Retenção 30d, com percentuais |
| **Financeiro** | MRR/ARR estimados e status da integração Stripe |
| **Carteira** | Entradas, taxas Stripe estimadas, receita líquida, detalhamento por plano |
| **Live View** | Treinos ativos agora, ações dos últimos 5 min, últimas atividades |
| **IA & uso** | Consumo total de IA e top 10 usuários (gerações + chats) |
| **Convites** | Geração de links de convite para Personal Trainer (ver abaixo) |

> ⚠️ **Limite atual:** no modo `local`, os números refletem apenas o navegador. Com Supabase, a RLS continua limitando a sessão aos dados permitidos; o painel **não** ganha acesso global automaticamente. Para um mapa global, implemente uma Edge Function/RPC com verificação de admin no servidor e retorno mínimo necessário.

---

## 3. Convites de Personal Trainer (aba Convites)

Usuários **não conseguem** virar Personal sozinhos — só através de convite gerado por você:

1. `#/admin` → aba **Convites** → **+ Gerar convite**
2. Copie o link gerado (formato: `https://seu-app.com/?invite=CODIGO`)
3. Envie ao personal. Quando ele abrir o link e fizer login/cadastro, é promovido a **Personal** automaticamente
4. O personal passa a ter acesso ao painel próprio: `https://seu-app.com/?app=personal`

Os convites gerados ficam listados com status `ativo` / `usado` (em modo local, salvos no navegador; com Supabase, a validação migra para o backend sem mudar a tela).

---

## 4. Métricas que valem olhar toda semana

| Métrica | Meta |
|---|---|
| Ativação (onboarding completo) | > 80% |
| Retenção 30d | > 20% no beta |
| Conversão Free→Paid | > 4% |
| Risco de churn (pagantes 30d sem treinar) | 0 ideal — chamar no WhatsApp quem aparecer aqui |

Metas completas em `docs/CRESCIMENTO/LAUNCH_PLAN.md`.
