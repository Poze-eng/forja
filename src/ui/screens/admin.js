/* ============================================================
   FORJA — Painel Administrativo
   Rota protegida visualmente por allowlist no cliente e, em produção,
   por validação independente da Edge Function admin-dashboard.
   Dados locais são usados apenas no simulador; produção usa o endpoint.
   ============================================================ */
(function attachAdminScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;
  const UI = Forja.uiKit;
  let adminRefreshInFlight = false;
  const USER_PAGE_SIZE = 25;
  let userList = { owner: null, query: "", plan: "all", onboarding: "all", page: 0 };

  function isConfiguredAdminEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    return (global.ForjaConfig?.admins || [])
      .some((allowed) => String(allowed).trim().toLowerCase() === normalized);
  }

  // ---------- Permissão ----------
  function isAdmin(user) {
    if (!user) return false;
    if (user.role === "admin") return true;
    // Fallback de desenvolvimento — emails listados em ForjaConfig.admins
    const list = (global.ForjaConfig?.admins || []).map((e) => String(e).trim().toLowerCase());
    return list.includes(String(user.email || "").trim().toLowerCase());
  }

  // ---------- KPIs ----------
  function computeKpis(state) {
    const users = state.users || [];
    const sessions = state.sessions || [];
    const totalUsers = users.length;
    const subscribers = users.filter((u) => u.tier && u.tier !== "free").length;
    const conversion = totalUsers ? Math.round((subscribers / totalUsers) * 1000) / 10 : 0;

    const now = Date.now();
    const dayMs = 86400000;
    const within = (iso, days) => iso && (now - new Date(iso).getTime()) <= days * dayMs;

    // Ativos nos últimos 7 e 30 dias (com base na sessão mais recente)
    const lastByUser = new Map();
    sessions.forEach((s) => {
      const t = new Date(s.finishedAt).getTime();
      const prev = lastByUser.get(s.email) || 0;
      if (t > prev) lastByUser.set(s.email, t);
    });
    const active7 = Array.from(lastByUser.values()).filter((t) => (now - t) <= 7 * dayMs).length;
    const active30 = Array.from(lastByUser.values()).filter((t) => (now - t) <= 30 * dayMs).length;
    const retention30 = totalUsers ? Math.round((active30 / totalUsers) * 1000) / 10 : 0;

    // Churn aproximado: usuários com tier pago mas sem sessão nos últimos 30 dias
    const churnRisk = users.filter((u) => u.tier && u.tier !== "free" && !within(lastByUser.get(u.email) ? new Date(lastByUser.get(u.email)).toISOString() : null, 30)).length;

    // Receita estimada (a partir de ForjaConfig.tiers; só rótulo "/mês" entra como recorrente)
    const tiers = global.ForjaConfig?.tiers || {};
    function priceFor(tier) {
      const raw = tiers[tier]?.price || "";
      const m = String(raw).match(/([0-9]+[\.,]?[0-9]*)/);
      const value = m ? Number(m[1].replace(",", ".")) : 0;
      return Number.isFinite(value) ? value : 0;
    }
    const mrr = users.reduce((acc, u) => acc + priceFor(u.tier), 0);
    const arr = mrr * 12;

    // Treinos realizados nesta semana
    const weekStart = (() => {
      const d = new Date();
      const offset = (d.getDay() + 6) % 7;
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - offset);
      return d.getTime();
    })();
    const sessionsThisWeek = sessions.filter((s) => new Date(s.finishedAt).getTime() >= weekStart).length;

    // IA: somatório de aiGenerationsUsed + aiChatsUsed (cota semanal/diária do usage)
    const aiUsage = users.reduce(
      (acc, u) => acc + Number(u.usage?.aiGenerationsUsed || 0) + Number(u.usage?.aiChatsUsed || 0),
      0
    );

    return {
      totalUsers, subscribers, conversion, active7, active30, retention30,
      churnRisk, mrr, arr, sessionsThisWeek, aiUsage,
    };
  }

  // ---------- View ----------
  function view(user) {
    if (!isAdmin(user)) {
      return `
        <div class="page">
          ${UI.emptyState({
            icon: "🔒",
            title: "Acesso restrito",
            body: "Esta área é exclusiva para administradores autorizados.",
            action: `<button class="btn primary mt-4" id="ad-back">Voltar</button>`,
          })}
        </div>
      `;
    }

    const state = Forja.store.state;
    if (userList.owner !== user.email) {
      userList = { owner: user.email, query: "", plan: "all", onboarding: "all", page: 0 };
    }
    if (global.Forja.runtimeMode === "supabase" && !state.adminRemoteData) {
      const message = state.adminRemoteError || (state.adminRemoteLoading
        ? "Carregando dados globais com autorização segura…"
        : "Os dados administrativos ainda não foram carregados.");
      return `
        <div class="page">
          <p class="t-eyebrow">Administração</p>
          <h1 class="t-h1">Painel admin</h1>
          <section class="card mt-4">
            <p class="t-body t-muted">${escapeHtml(message)}</p>
            <button class="btn primary mt-3" id="ad-refresh" type="button" ${state.adminRemoteLoading ? "disabled" : ""}>${state.adminRemoteLoading ? "Atualizando…" : "Tentar novamente"}</button>
          </section>
        </div>
      `;
    }
    const dashboardState = state.adminRemoteData
      ? { ...state, users: state.adminRemoteData.users, sessions: state.adminRemoteData.sessions }
      : state;
    const k = computeKpis(dashboardState);
    const tab = state.adminTab || "overview";

    return `
      <div class="page">
        <p class="t-eyebrow">Administração</p>
        <h1 class="t-h1">Painel admin</h1>
        <p class="t-body t-muted">${global.Forja.runtimeMode === "supabase"
          ? `Dados globais recebidos do endpoint administrativo seguro. Última atualização: ${escapeHtml(new Date(state.adminRemoteData.generatedAt).toLocaleString("pt-BR"))}.`
          : "Indicadores derivados dos dados disponíveis neste dispositivo."}</p>
        ${state.adminRemoteError ? `<p class="notice warn mt-2" role="status">A atualização mais recente falhou. Os dados exibidos são da última sincronização: ${escapeHtml(state.adminRemoteError)}</p>` : ""}
        ${global.Forja.runtimeMode === "supabase" ? `<button class="btn ghost compact mt-2" id="ad-refresh" type="button" ${state.adminRemoteLoading ? "disabled" : ""}>${state.adminRemoteLoading ? "Atualizando…" : "Atualizar dados"}</button>` : ""}

        <div class="day-tabs admin-tabs mt-4" data-admin-tabs role="tablist" aria-label="Seções do painel administrativo">
          ${tabBtn("overview", "Visão geral", tab)}
          ${tabBtn("users", "Usuários", tab)}
          ${tabBtn("funnel", "Funil", tab)}
          ${tabBtn("finance", "Financeiro", tab)}
          ${tabBtn("wallet", "Carteira", tab)}
          ${tabBtn("live", "Live View", tab)}
          ${tabBtn("ai", "IA & uso", tab)}
          ${tabBtn("invites", "Convites", tab)}
        </div>

        <div class="mt-4">${tabContent(tab, dashboardState, k)}</div>
      </div>
    `;
  }

  function tabBtn(id, label, active) {
    return `<button class="day-tab ${active === id ? "active" : ""}" data-admin-tab="${id}" role="tab" aria-selected="${active === id}" type="button">
      <span class="name">${escapeHtml(label)}</span>
    </button>`;
  }

  function revealAdminTab(tabId, restoreFocus = false) {
    const tabs = document.querySelector("[data-admin-tabs]");
    if (!tabs?.isConnected) return;
    const activeTab = Array.from(tabs.querySelectorAll("[data-admin-tab]"))
      .find((tab) => tab.dataset.adminTab === tabId);
    if (!activeTab) return;

    if (restoreFocus) activeTab.focus({ preventScroll: true });
    const tabsRect = tabs.getBoundingClientRect();
    const activeRect = activeTab.getBoundingClientRect();
    const target = Math.max(0, Math.min(
      tabs.scrollWidth - tabs.clientWidth,
      tabs.scrollLeft + activeRect.left - tabsRect.left
        - (tabs.clientWidth - activeRect.width) / 2
    ));
    const previousScrollBehavior = tabs.style.scrollBehavior;
    tabs.style.scrollBehavior = "auto";
    tabs.scrollLeft = target;
    tabs.style.scrollBehavior = previousScrollBehavior;
  }

  function activateAdminTab(tabId, restoreFocus = false) {
    Forja.store.state.adminTab = tabId;
    Forja.ui?.refreshCurrentRoute?.();
    revealAdminTab(tabId, restoreFocus);
  }

  function tabContent(tab, state, k) {
    if (tab === "users") return viewUsers(state);
    if (tab === "funnel") return viewFunnel(state, k);
    if (tab === "finance") return viewFinance(k);
    if (tab === "wallet") return viewWallet(state, k);
    if (tab === "live") return viewLive(state);
    if (tab === "ai") return viewAi(state, k);
    if (tab === "invites") return viewInvites(state);
    return viewOverview(k);
  }

  // V1.2.1-beta.1 — Convites de Personal (Spec).
  // Local-only (mock): persiste em localStorage. Em prod, gerar via edge
  // function (escopo futuro). Nao altera schema/migrations.
  const INVITES_KEY = "forja:personalInvites";
  function loadInvites() {
    try { return JSON.parse(localStorage.getItem(INVITES_KEY) || "[]"); } catch (_) { return []; }
  }
  function saveInvites(list) {
    try { localStorage.setItem(INVITES_KEY, JSON.stringify(list)); } catch (_) {}
  }
  function genCode() {
    const a = "abcdefghjkmnpqrstuvwxyz23456789";
    let s = "";
    for (let i = 0; i < 8; i += 1) s += a[Math.floor(Math.random() * a.length)];
    return s.toUpperCase();
  }
  function inviteUrl(code) {
    const url = new URL(global.location.href);
    url.searchParams.set("invite", code);
    url.hash = "";
    return url.toString();
  }
  function viewInvites(state) {
    if (global.Forja.runtimeMode === "supabase") {
      return `
        <section class="card">
          <p class="t-eyebrow">Convites</p>
          <h2 class="t-h2">Convites de Personal Trainer</h2>
          <p class="t-body t-muted mt-2">A emissão automática está desativada em produção até que os convites sejam validados e consumidos por um endpoint seguro. Solicitações de perfil devem ser aprovadas manualmente.</p>
        </section>
      `;
    }

    const invites = loadInvites();
    return `
      <section class="card">
        <p class="t-eyebrow">Convites</p>
        <h2 class="t-h2">Convites de Personal Trainer</h2>
        <p class="t-body t-muted mt-2">Simulação local: qualquer link gerado aqui só altera contas no ambiente local. A emissão e validação em produção dependem de um endpoint seguro.</p>
        <div class="row mt-3">
          <button class="btn primary" id="ad-invite-new" type="button">+ Gerar convite</button>
          <button class="btn ghost" id="ad-invite-clear" type="button">Limpar lista</button>
        </div>
        <div class="admin-invite-list">
          ${invites.length
            ? invites.map((i) => `
              <div class="admin-invite-row">
                <code>${escapeHtml(inviteUrl(i.code))}</code>
                <span class="pill ${i.consumed ? "good" : ""}">${i.consumed ? "usado" : "ativo"}</span>
                <button class="btn ghost compact" data-invite-copy="${escapeHtml(i.code)}">Copiar</button>
              </div>
            `).join("")
            : `<p class="t-small t-muted mt-3">Nenhum convite gerado ainda.</p>`}
        </div>
      </section>
    `;
  }

  function viewOverview(k) {
    return `
      <section class="grid grid-4">
        <button class="admin-stat-button" type="button" data-admin-open-users aria-label="Ver usuários cadastrados">
          ${UI.statCard({ label: "Usuários totais", value: k.totalUsers, delta: `${k.subscribers} assinantes` })}
        </button>
        ${UI.statCard({ label: "Conversão Free→Paid", value: k.conversion + "%", delta: k.conversion >= 4 ? "saudável" : "abaixo da meta (4%)", deltaDir: k.conversion >= 4 ? "up" : "down" })}
        ${UI.statCard({ label: "Ativos 7d", value: k.active7, delta: `${k.active30} em 30d` })}
        ${UI.statCard({ label: "Retenção 30d", value: k.retention30 + "%", delta: k.retention30 >= 20 ? "ok" : "atenção", deltaDir: k.retention30 >= 20 ? "up" : "down" })}
      </section>

      <section class="grid grid-3 mt-5">
        ${UI.statCard({ label: "Treinos esta semana", value: k.sessionsThisWeek })}
        ${UI.statCard({ label: "Risco de churn", value: k.churnRisk, delta: "pagantes >30d sem treinar", deltaDir: "down" })}
        ${UI.statCard({ label: "Uso de IA", value: k.aiUsage, delta: "gerações + chats" })}
      </section>

      <section class="card mt-5">
        <p class="t-eyebrow">Atalhos rápidos</p>
        <h2 class="t-h2">Próximas ações</h2>
        <ul class="t-body t-muted mt-3" style="line-height:1.8;padding-left:18px">
          <li>Validar checkout e sincronização de assinatura com o webhook Stripe em modo de teste antes de habilitar cobranças reais.</li>
          <li>Os dados globais e o uso de IA vêm do endpoint admin; validar a atualização das abas com uma sessão administrativa autorizada.</li>
          <li>O email de boas-vindas depende de domínio/DNS verificados e de uma chave Resend válida.</li>
        </ul>
      </section>
    `;
  }

  function viewUsers(state) {
    const users = (state.users || []).slice().sort((a, b) => (b.xp || 0) - (a.xp || 0));
    const productionNotice = global.Forja.runtimeMode === "supabase"
      ? `<p class="t-small t-muted mt-2">Lista global atualizada pelo endpoint administrativo com autorização no servidor.</p>`
      : "";
    const query = userList.query.trim().toLocaleLowerCase();
    const filtered = users.filter((u) => {
      const matchesQuery = !query || [u.name, u.email]
        .some((value) => String(value || "").toLocaleLowerCase().includes(query));
      const plan = u.isExempt ? "exempt" : u.tier && u.tier !== "free" ? "paid" : "free";
      const onboarding = u.onboardingCompleted ? "complete" : "incomplete";
      return matchesQuery && (userList.plan === "all" || userList.plan === plan)
        && (userList.onboarding === "all" || userList.onboarding === onboarding);
    });
    const pageCount = Math.max(1, Math.ceil(filtered.length / USER_PAGE_SIZE));
    userList.page = Math.min(userList.page, pageCount - 1);
    const pageUsers = filtered.slice(userList.page * USER_PAGE_SIZE, (userList.page + 1) * USER_PAGE_SIZE);
    const sessionsByEmail = new Map();
    (state.sessions || []).forEach((s) => sessionsByEmail.set(s.email, (sessionsByEmail.get(s.email) || 0) + 1));
    return `
      <section class="card">
        <h2 class="t-h2">Usuários (${filtered.length} de ${users.length})</h2>
        ${productionNotice}
        <form id="ad-user-filters" class="row mt-3">
          <label class="field">Nome ou email
            <input name="query" type="search" value="${escapeHtml(userList.query)}" placeholder="Buscar usuário">
          </label>
          <label class="field">Plano
            <select name="plan">
              <option value="all" ${userList.plan === "all" ? "selected" : ""}>Todos</option>
              <option value="free" ${userList.plan === "free" ? "selected" : ""}>Gratuito</option>
              <option value="paid" ${userList.plan === "paid" ? "selected" : ""}>Pago</option>
              <option value="exempt" ${userList.plan === "exempt" ? "selected" : ""}>Isento</option>
            </select>
          </label>
          <label class="field">Onboarding
            <select name="onboarding">
              <option value="all" ${userList.onboarding === "all" ? "selected" : ""}>Todos</option>
              <option value="complete" ${userList.onboarding === "complete" ? "selected" : ""}>Concluído</option>
              <option value="incomplete" ${userList.onboarding === "incomplete" ? "selected" : ""}>Pendente</option>
            </select>
          </label>
          <button class="btn ghost compact" type="submit">Filtrar</button>
        </form>
        ${filtered.length ? `
        <div class="scroll-x mt-3">
          <table style="width:100%;border-collapse:collapse;min-width:640px">
            <thead>
              <tr style="text-align:left;color:var(--text-secondary);font-size:12px;text-transform:uppercase;letter-spacing:0.06em">
                <th style="padding:8px 6px">Email</th>
                <th style="padding:8px 6px">Tier</th>
                <th style="padding:8px 6px">Role</th>
                <th style="padding:8px 6px">XP</th>
                <th style="padding:8px 6px">Treinos</th>
                <th style="padding:8px 6px">Onboarding</th>
                ${global.Forja.runtimeMode === "supabase" ? `<th style="padding:8px 6px">Ações</th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${pageUsers.map((u) => `
                <tr style="border-top:1px solid var(--border)">
                  <td style="padding:8px 6px">${escapeHtml(u.email)}</td>
                  <td style="padding:8px 6px"><span class="pill ${u.isExempt || (u.tier && u.tier !== "free") ? "brand" : ""}">${escapeHtml(u.isExempt ? "ISENTO" : String(u.tier || "free").toUpperCase())}</span></td>
                  <td style="padding:8px 6px">${escapeHtml(u.role || "athlete")}</td>
                  <td style="padding:8px 6px">${Number(u.xp || 0)}</td>
                  <td style="padding:8px 6px">${sessionsByEmail.get(u.email) || 0}</td>
                  <td style="padding:8px 6px">${u.onboardingCompleted ? "✓" : "—"}</td>
                  ${global.Forja.runtimeMode === "supabase" ? `
                    <td style="padding:8px 6px">
                      ${u.role === "admin" || isConfiguredAdminEmail(u.email) ? `<span class="t-small t-muted">Conta protegida</span>` : `
                        <div class="admin-user-actions">
                          <button class="btn ghost compact" data-admin-user-action="exemption" data-user-id="${escapeHtml(u.id)}" data-enabled="${u.isExempt ? "false" : "true"}" type="button">${u.isExempt ? "Remover isenção" : "Conceder isenção"}</button>
                          <button class="btn ghost compact danger" data-admin-user-action="delete" data-user-id="${escapeHtml(u.id)}" type="button">Excluir</button>
                        </div>
                      `}
                    </td>
                  ` : ""}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="row mt-3">
          <button class="btn ghost compact" data-admin-user-page="prev" type="button" ${userList.page === 0 ? "disabled" : ""}>Anterior</button>
          <span>Página ${userList.page + 1} de ${pageCount}</span>
          <button class="btn ghost compact" data-admin-user-page="next" type="button" ${userList.page + 1 >= pageCount ? "disabled" : ""}>Próxima</button>
        </div>` : `<p class="t-body t-muted mt-3">Nenhum usuário encontrado.</p>`}
      </section>
    `;
  }

  function viewFinance(k) {
    const formatBRL = (v) => "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `
      <section class="grid grid-2">
        ${UI.statCard({ label: "MRR estimado", value: formatBRL(k.mrr) })}
        ${UI.statCard({ label: "ARR projetado", value: formatBRL(k.arr) })}
        ${UI.statCard({ label: "Assinantes", value: k.subscribers, delta: `${k.conversion}% do total` })}
      </section>

      <section class="card mt-5">
        <p class="t-eyebrow">Stripe</p>
        <h2 class="t-h2">Status da integração</h2>
        <p class="t-body t-muted mt-2">
          Esta visão é uma <strong>estimativa local</strong> calculada a partir dos tiers atribuídos aos usuários. Quando você ativar o Stripe em produção, esta tela receberá os números reais via webhook (sem mudança no front).
        </p>
        <ul class="t-small t-muted mt-3" style="line-height:1.8;padding-left:18px">
          <li>Webhook configurado em <code>supabase/functions/stripe-webhook</code></li>
          <li>Eventos rastreados: <code>customer.subscription.created/updated/deleted</code></li>
          <li>Tier do usuário é atualizado automaticamente na tabela <code>profiles</code></li>
        </ul>
      </section>
    `;
  }

  // V1.2.0 — Funil de aquisição
  function viewFunnel(state, k) {
    const users = state.users || [];
    const signed = users.length;
    const activated = users.filter((u) => u.onboardingCompleted).length;
    const trained = users.filter((u) => (state.sessions || []).some((s) => s.email === u.email)).length;
    const converted = users.filter((u) => u.tier && u.tier !== "free").length;
    const retained = (() => {
      const now = Date.now();
      const dayMs = 86400000;
      const map = new Map();
      (state.sessions || []).forEach((s) => {
        const t = new Date(s.finishedAt).getTime();
        if ((map.get(s.email) || 0) < t) map.set(s.email, t);
      });
      return users.filter((u) => (now - (map.get(u.email) || 0)) <= 30 * dayMs).length;
    })();
    const pct = (n) => signed ? Math.round((n / signed) * 100) : 0;

    return `
      <section class="funnel-card card">
        <h2 class="t-h2">Funil de aquisição</h2>
        <p class="t-body t-muted">Da inscrição à retenção em 30 dias. Etapas derivadas de perfis e treinos registrados; origem de tráfego e campanhas ainda não são atribuídas.</p>
        <div class="funnel mt-4">
          ${funnelStep("Cadastro", signed, 100)}
          ${funnelStep("Ativação (onboarding)", activated, pct(activated))}
          ${funnelStep("Treinou ao menos 1x", trained, pct(trained))}
          ${funnelStep("Conversão (pagante)", converted, pct(converted))}
          ${funnelStep("Retenção 30d", retained, pct(retained))}
        </div>
      </section>
    `;
  }
  function funnelStep(label, value, percent) {
    return `
      <div class="funnel-step">
        <div class="funnel-bar" style="width:${Math.max(8, percent)}%">
          <span class="funnel-label">${escapeHtml(label)}</span>
          <span class="funnel-val">${value} <small>(${percent}%)</small></span>
        </div>
      </div>
    `;
  }

  // V1.2.0 — Carteira: visão financeira (entradas/saídas/líquido)
  function viewWallet(state, k) {
    const subscribers = (state.users || []).filter((u) => u.tier && u.tier !== "free");
    const formatBRL = (v) => "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const inflows = k.mrr;
    const stripeRate = 0.0399; // 3.99% estimativa Stripe Brasil
    const fees = inflows * stripeRate;
    const netRecurring = inflows - fees;
    return `
      <section class="grid grid-3">
        ${UI.statCard({ label: "Entradas (MRR)", value: formatBRL(inflows) })}
        ${UI.statCard({ label: "Saídas (taxas est.)", value: formatBRL(fees), delta: `~${(stripeRate*100).toFixed(2)}% Stripe`, deltaDir: "down" })}
        ${UI.statCard({ label: "Receita líquida recorrente", value: formatBRL(netRecurring), delta: `${subscribers.length} assinantes`, deltaDir: "up" })}
      </section>
      <section class="card mt-5">
        <h2 class="t-h2">Detalhamento por tier</h2>
        <div class="scroll-x mt-3">
          <table class="admin-table">
            <thead><tr><th>Tier</th><th>Assinantes</th><th>Preço</th><th>MRR tier</th></tr></thead>
            <tbody>
              ${["pro", "pro_plus"].map((tier) => {
                const count = subscribers.filter((u) => u.tier === tier).length;
                const price = (() => {
                  const raw = global.ForjaConfig?.tiers?.[tier]?.price || "";
                  const m = String(raw).match(/([0-9]+[\.,]?[0-9]*)/);
                  return m ? Number(m[1].replace(",", ".")) : 0;
                })();
                const sub = count * price;
                return `<tr><td><span class="pill brand">${tier.toUpperCase().replace("_","+")}</span></td><td>${count}</td><td>${formatBRL(price)}</td><td><strong>${formatBRL(sub)}</strong></td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
        <p class="t-small t-muted mt-3">Em produção, valores reais vêm do webhook Stripe. Esta tela já está pronta para consumi-los sem mudança de UI.</p>
      </section>
    `;
  }

  // V1.2.0 — Live View (sessões ativas/online + últimas ações)
  function viewLive(state) {
    const now = Date.now();
    const users = state.users || [];
    const sessions = state.sessions || [];
    // Em modo local: online = atividade nos últimos 5 min via timestamps de sessões ou activeWorkoutStartedAt
    const last5min = sessions.filter((s) => now - new Date(s.finishedAt).getTime() <= 5 * 60 * 1000).length;
    const lastActions = sessions.slice(0, 10);

    return `
      <section class="grid grid-3">
        ${UI.statCard({ label: "Treinos registrados nos últimos 5 min", value: last5min })}
        ${UI.statCard({ label: "Perfis visíveis", value: users.length })}
      </section>
      <section class="card mt-5">
        <h2 class="t-h2">Últimas ações</h2>
        ${lastActions.length ? `
          <div class="stack-2 mt-3">
            ${lastActions.map((s) => `
              <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--border)">
                <div>
                  <strong>${escapeHtml(s.email)}</strong>
                  <p class="t-small t-muted">${escapeHtml(s.dayName)} · ${(s.sets || []).length} séries</p>
                </div>
                <span class="t-small t-muted">${new Date(s.finishedAt).toLocaleString("pt-BR")}</span>
              </div>`).join("")}
          </div>` : `<p class="t-body t-muted mt-3">Nenhuma atividade recente.</p>`}
        <p class="t-small t-muted mt-3">${global.Forja.runtimeMode === "supabase"
          ? "Exibe treinos concluídos recentemente no banco de dados; não representa usuários online nem treinos em andamento."
          : "Exibe as sessões registradas nesta instalação. Usuários online não são monitorados neste modo."}</p>
      </section>
    `;
  }

  function viewAi(state, k) {
    const users = state.users || [];
    const top = users
      .map((u) => ({
        email: u.email,
        used: Number(u.usage?.aiGenerationsUsed || 0) + Number(u.usage?.aiChatsUsed || 0),
        gen: Number(u.usage?.aiGenerationsUsed || 0),
        chat: Number(u.usage?.aiChatsUsed || 0),
        tier: u.tier || "free",
      }))
      .filter((x) => x.used > 0)
      .sort((a, b) => b.used - a.used)
      .slice(0, 10);

    return `
      <section class="grid grid-3">
        ${UI.statCard({ label: "Uso total de IA", value: k.aiUsage, delta: "gerações + chats" })}
        ${UI.statCard({ label: "Usuários que usaram IA", value: top.length })}
        ${UI.statCard({ label: "Média por usuário ativo", value: top.length ? Math.round(k.aiUsage / top.length) : 0 })}
      </section>

      <section class="card mt-5">
        <h2 class="t-h2">Top 10 usuários por IA</h2>
        ${top.length ? `
          <div class="scroll-x mt-3">
            <table style="width:100%;border-collapse:collapse;min-width:520px">
              <thead>
                <tr style="text-align:left;color:var(--text-secondary);font-size:12px;text-transform:uppercase;letter-spacing:0.06em">
                  <th style="padding:8px 6px">Email</th>
                  <th style="padding:8px 6px">Tier</th>
                  <th style="padding:8px 6px">Gerações</th>
                  <th style="padding:8px 6px">Chats</th>
                  <th style="padding:8px 6px">Total</th>
                </tr>
              </thead>
              <tbody>
                ${top.map((t) => `
                  <tr style="border-top:1px solid var(--border)">
                    <td style="padding:8px 6px">${escapeHtml(t.email)}</td>
                    <td style="padding:8px 6px"><span class="pill ${t.tier !== "free" ? "brand" : ""}">${escapeHtml(String(t.tier).toUpperCase())}</span></td>
                    <td style="padding:8px 6px">${t.gen}</td>
                    <td style="padding:8px 6px">${t.chat}</td>
                    <td style="padding:8px 6px"><strong>${t.used}</strong></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<p class="t-body t-muted mt-3">Ninguém usou IA esta semana ainda.</p>`}
      </section>
    `;
  }

  // ---------- Bind ----------
  function bind(user) {
    if (global.Forja.runtimeMode === "supabase" && isAdmin(user) && !Forja.store.state.adminRemoteData && !Forja.store.state.adminRemoteLoading) {
      refreshAdminData();
    }
    document.querySelector("#ad-refresh")?.addEventListener("click", refreshAdminData);
    const adminTabs = document.querySelector("[data-admin-tabs]");
    adminTabs?.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        activateAdminTab(b.dataset.adminTab);
      });
      b.addEventListener("keydown", (event) => {
        const tabs = Array.from(adminTabs.querySelectorAll("[data-admin-tab]"));
        const index = tabs.indexOf(b);
        const nextIndex = event.key === "ArrowRight" ? (index + 1) % tabs.length
          : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
            : event.key === "Home" ? 0
              : event.key === "End" ? tabs.length - 1
                : -1;
        if (nextIndex < 0) return;
        event.preventDefault();
        activateAdminTab(tabs[nextIndex].dataset.adminTab, true);
      });
    });
    if (adminTabs) revealAdminTab(adminTabs.querySelector('[aria-selected="true"]')?.dataset.adminTab);
    document.querySelector("#ad-back")?.addEventListener("click", () => Forja.router.go("dashboard"));
    document.querySelector("[data-admin-open-users]")?.addEventListener("click", () => activateAdminTab("users"));
    document.querySelector("#ad-user-filters")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      userList.query = form.elements.namedItem("query").value;
      userList.plan = form.elements.namedItem("plan").value;
      userList.onboarding = form.elements.namedItem("onboarding").value;
      userList.page = 0;
      Forja.ui?.refreshCurrentRoute?.();
    });
    document.querySelectorAll("[data-admin-user-page]").forEach((button) => {
      button.addEventListener("click", () => {
        userList.page = Math.max(0, userList.page + (button.dataset.adminUserPage === "next" ? 1 : -1));
        Forja.ui?.refreshCurrentRoute?.();
      });
    });
    document.querySelectorAll("[data-admin-user-action]").forEach((button) => {
      button.addEventListener("click", async () => {
        const action = button.dataset.adminUserAction;
        const userId = button.dataset.userId;
        const enabled = button.dataset.enabled === "true";
        const account = Forja.store.state.adminRemoteData?.users?.find((item) => item.id === userId);
        if (!account || !userId) {
          Forja.utils.toast("A conta selecionada não está mais disponível. Atualize a lista.", "error");
          return;
        }
        if (action === "delete") {
          const confirmed = confirm(`Excluir permanentemente a conta de ${account.email} e seus dados? A assinatura Stripe será cancelada imediatamente, se houver.`);
          if (!confirmed) return;
        } else {
          const actionText = enabled ? "conceder acesso isento aos recursos pagos e cancelar qualquer assinatura Stripe imediatamente" : "remover o acesso isento";
          if (!confirm(`Deseja ${actionText} para ${account.email}?`)) return;
        }

        button.disabled = true;
        try {
          await Forja.repository.manageAdminUser({
            action: action === "delete" ? "delete" : "set_exemption",
            userId,
            enabled,
          });
          Forja.utils.toast(action === "delete" ? "Conta e dados excluídos." : enabled ? "Isenção concedida." : "Isenção removida.", "success");
          await refreshAdminData();
        } catch (error) {
          Forja.utils.toast(error.message || "Não foi possível concluir a ação administrativa.", "error");
          button.disabled = false;
        }
      });
    });

    // V1.2.1-beta.1 — binds da aba Convites
    document.querySelector("#ad-invite-new")?.addEventListener("click", () => {
      const list = loadInvites();
      list.unshift({ code: genCode(), createdAt: new Date().toISOString(), consumed: false });
      saveInvites(list);
      Forja.utils?.toast?.("Convite gerado.", "success");
      Forja.ui?.refreshCurrentRoute?.();
    });
    document.querySelector("#ad-invite-clear")?.addEventListener("click", () => {
      if (!confirm("Apagar todos os convites?")) return;
      saveInvites([]);
      Forja.ui?.refreshCurrentRoute?.();
    });
    document.querySelectorAll("[data-invite-copy]").forEach((b) => {
      b.addEventListener("click", async () => {
        const code = b.dataset.inviteCopy;
        try {
          await navigator.clipboard.writeText(inviteUrl(code));
          Forja.utils?.toast?.("Link copiado.", "success");
        } catch (_) {
          Forja.utils?.toast?.("Falha ao copiar. Selecione manualmente.", "error");
        }

      });
    });
  }

  async function refreshAdminData() {
    if (adminRefreshInFlight) return;
    adminRefreshInFlight = true;
    Forja.store.set({ adminRemoteLoading: true, adminRemoteError: null });
    try {
      const data = await Forja.repository.getAdminDashboard();
      if (!Array.isArray(data.users) || !Array.isArray(data.sessions)) {
        throw new Error("A resposta do endpoint administrativo está incompleta.");
      }

      Forja.store.set({
        adminRemoteData: { ...data, generatedAt: data.generatedAt || new Date().toISOString() },
        adminRemoteLoading: false,
      });
    } catch (error) {
      const message = error.message || "Falha ao atualizar o painel administrativo.";
      Forja.store.set({ adminRemoteLoading: false, adminRemoteError: message });
      Forja.utils.toast(message, "error");
    } finally {
      adminRefreshInFlight = false;
    }
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.admin = { view, bind };
})(window);
