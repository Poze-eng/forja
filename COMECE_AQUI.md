# 🏋️ FORJA - LANÇAMENTO 2027 — Comece aqui

> **Este é o único documento que você precisa ler primeiro.** Ele organiza toda a documentação do projeto e te diz, em ordem, o que fazer para colocar o FORJA no ar e rodar os primeiros testes.
>
> **Versão de trabalho:** FORJA - LANÇAMENTO 2027, baseada na 1.2.2-RC2.14. A correção de onboarding `cdb45e0` foi confirmada nos arquivos públicos em 27/12/2026. A organização e o nome novo ainda exigem deploy; o nome não indica aprovação comercial.

---

## 🗺️ Onde você está e para onde vai

O FORJA tem modo local e uma instalação pública em `https://fitforja.netlify.app`, conectada ao Supabase. Recursos e integrações devem ser validados antes do lançamento:

1. **Hospedagem** (Netlify/Vercel — gratuito) → app no ar com link público
2. **Supabase** (gratuito) → contas, login e dados na nuvem
3. **Stripe** → cobrança dos planos PRO/PRO+
4. **OpenAI** (opcional) → geração de treino por IA real (sem ela, o simulador local funciona)

---

## 🪜 As 7 fases, em ordem (siga de cima para baixo)

### Fase 1 — Testar local (15 min)
```bash
npm run serve
# abrir http://127.0.0.1:8080/?mode=local
```
Mantenha o terminal aberto enquanto testa e use `Ctrl+C` para encerrar o servidor. Para testar sem backend, use `?mode=local`; crie uma conta, complete o onboarding, gere um plano e finalize um treino usando dados locais. A recuperação por email só funciona no serviço Supabase, não no simulador local.

### Fase 2 — Atualizar o app público
Siga **`docs/OPERACAO/DEPLOY_E_PUBLICACAO.md`**. O site público já existe; gere um novo pacote e publique no projeto Netlify `fitforja` apenas após conferir o QA.

### Fase 3 — Conferir o backend (Supabase)
O projeto já está vinculado e usa `mode: "supabase"`. Não recrie o banco nem reaplique migrations indiscriminadamente: consulte o guia de deploy e confira o histórico remoto. As colunas da 012 foram aplicadas manualmente, mas essa migration ainda não consta no histórico remoto.

### Fase 4 — Ativar pagamentos (Stripe, 1h)
Guia: **`docs/TECNICO/STRIPE_SETUP.md`**. Criar os 4 produtos, colar os `priceId` em `config/app-config.js` e apontar o webhook. Pode começar em modo teste.

### Fase 5 — Painel admin e convites (15 min)
Guia: **`docs/OPERACAO/PAINEL_ADMIN.md`**. Acesse `#/admin` com conta autorizada e confirmada. O acesso global depende das funções administrativas protegidas no servidor; valide com uma conta de QA e nunca desative RLS.

### Recuperação de senha
Na tela **Entrar**, selecione **Esqueci minha senha** e informe o email. Por segurança, a confirmação é igual exista ou não uma conta com esse endereço. Se houver conta, o Supabase envia o link; depois de abrir, defina e confirme a nova senha. O domínio de `appUrl` precisa estar em *Authentication → URL Configuration → Redirect URLs*, e o projeto Supabase precisa ter o envio de email configurado. Mensagens de limite de tentativas vêm do Auth/serviço de email; aguarde o período indicado e evite reenviar várias vezes.

### Fase 6 — Beta fechado (2 semanas, 20–30 pessoas)
Roteiro pronto: **`docs/CRESCIMENTO/PLANO_30_DIAS_BETA.md`** + mensagem pronta em **`docs/CRESCIMENTO/BETA_RELEASE_TEMPLATE.md`**. Estratégia completa em **`docs/CRESCIMENTO/GTM.md`**.

### Fase 7 — Programa de afiliados e mídias dos exercícios
- **Afiliados:** **`docs/CRESCIMENTO/AFILIADOS.md`** — programa e pagamentos dependem de implementação e validação; não divulgar como ativo sem confirmação.
- **Mídias dos exercícios:** **`docs/TECNICO/EXERCISE_MEDIA.md`** — a estrutura já está pronta e vazia de propósito. Quando você enviar o ZIP de mídias por treino, os arquivos vão para `public/exercises/` e o mapa `src/data/exercise-media-map.json` é preenchido. **Nenhuma mudança de código será necessária.**

---

## 📚 Mapa da documentação (enxuta)

| Pasta | Conteúdo | Documentos |
|---|---|---|
| **raiz** | Este manual + visão do produto | `COMECE_AQUI.md`, `README.md`, `CHANGELOG.md` |
| `docs/OPERACAO/` | Como rodar e operar o app | `DEPLOY_E_PUBLICACAO.md`, `PAINEL_ADMIN.md`, `MANUAL_DO_DONO.md`, `QA_CHECKLIST.md` |
| `docs/CRESCIMENTO/` | Dinheiro, usuários e parcerias | `GTM.md`, `LAUNCH_PLAN.md`, `AFILIADOS.md`, `PLANO_30_DIAS_BETA.md`, `BETA_RELEASE_TEMPLATE.md`, `NEGOCIACAO_PERSONAIS.md`, `NEGOCIACAO_INFLUENCERS.md`, `PARTNERSHIP_PROPOSAL.md`, `WHATSAPP_PARTNERSHIP_TEMPLATE.md`, `ROADMAP.md` |
| `docs/TECNICO/` | Como o app funciona por dentro | `RELATORIO_RC2.6.md`, `RELATORIO_RC2.5.2.md`, `RELATORIO_RC2.5.1.md`, `RELATORIO_RC2.5.md`, `STRIPE_SETUP.md`, `AI_ARCHITECTURE.md`, `EXERCISES.md`, `EXERCISE_MEDIA.md`, `NOTIFICATIONS.md`, `PERSONAL_TRAINER_ARCHITECTURE.md`, `ROADMAP_COACH_MODE.md`, `BACKLOG_PRIORIZADO.md` |
| `docs/_arquivo/` | Histórico de versões (consulta opcional) | Release notes, relatórios de QA e análises de patches antigos |

> Regra simples: **dia a dia = OPERACAO · crescimento = CRESCIMENTO · código = TECNICO**. Relatórios RC antigos e `_arquivo` são históricos, não descrevem necessariamente o estado atual.

---

## ⛔ O que NÃO mexer (para não quebrar nada)

| Sistema | Regra |
|---|---|
| `supabase/migrations/**` e `supabase/functions/**` | Não editar — só rodar como estão |
| `src/domain/` (engines de treino, progressão e gamificação) | Só com testes |
| `src/data/` (repositórios e catálogo wger) | Só adicionar, nunca remover |
| `service-worker.js` | Só mexer ao trocar versão |
| `config/app-config.js` | **É o único arquivo de configuração que você edita** (chaves, planos, admin) |

---

## ⚙️ As 5 coisas que dependem de você (ninguém mais pode fazer)

1. Confirmar acesso aos projetos Netlify, Supabase e Stripe existentes; OpenAI é opcional
2. Configurar a chave pública e os IDs de preço em `config/app-config.js`; configurar segredos exclusivamente no painel Supabase (`.env.example` lista os nomes; nunca cole segredos no código ou nesta conversa)
3. Definir seu e-mail como admin (ver `docs/OPERACAO/PAINEL_ADMIN.md`)
4. Recrutar os 20–30 beta testers (template pronto)
5. Enviar o ZIP de mídias dos exercícios na próxima etapa

---

*Atualizado em 27/12/2026. Antes de excluir outras pastas ou backups, confira se contêm arquivos, mídias, credenciais locais ou alterações que não estejam neste projeto e faça backup.*
