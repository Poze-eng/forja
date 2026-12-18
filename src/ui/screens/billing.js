/* ============================================================
   FORJA — Tela de Planos (V1.2.0)
   Apresentação premium mobile-first. Comparação visual lado-a-lado,
   highlight do plano atual, CTA proeminente. Lógica de checkout mantida.
   ============================================================ */
(function attachBillingScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast } = Forja.utils;
  const UI = Forja.uiKit;

  function view(user) {
    const plans = global.ForjaConfig.billing.plans;
    const admin = isAdmin(user);
    const isExempt = Boolean(user.isExempt || Forja.store.state.quotaStatus?.isExempt);
    const currentTier = admin || isExempt ? "pro_plus" : String(user.tier || "free").toLowerCase();
    // V1.2.1-beta.1 — P0-5: chave da variante (mensal/anual) ativa.
    const currentPlanKey = String(user.activePlanKey || "");

    return `
      <div class="page page-billing">
        <p class="t-eyebrow">Planos</p>
        <h1 class="t-h1">${admin || isExempt ? "Acesso completo à FORJA" : "Escolha o ritmo da sua evolução"}</h1>
        <p class="t-body t-muted mt-2">${admin
          ? "Sua conta administrativa tem acesso a todos os recursos, sem assinatura ou cobrança."
          : isExempt
            ? "Sua conta tem acesso aos recursos pagos por isenção, sem papel administrativo e sem cobrança."
          : "Compare com calma e encontre os recursos que fazem sentido para a sua rotina."}</p>

        ${admin ? `
          <section class="card billing-admin-access mt-4">
            <span class="pill brand">ADMIN · ISENTO</span>
            <h2 class="t-h2 mt-3">Todos os benefícios. Sem cobrança.</h2>
            <p class="t-body t-muted mt-2">O acesso administrativo inclui os recursos dos planos PRO e PRO+, sem checkout e sem assinatura.</p>
            <ul class="billing-perks mt-3">
              ${(global.ForjaConfig.tiers.admin.perks || []).map((perk) => `<li><span class="check">✓</span>${escapeHtml(perk)}</li>`).join("")}
            </ul>
          </section>
        ` : isExempt ? `
          <section class="card billing-admin-access mt-4">
            <span class="pill good">ISENTO · RECURSOS PAGOS</span>
            <h2 class="t-h2 mt-3">Todos os benefícios. Sem cobrança.</h2>
            <p class="t-body t-muted mt-2">A isenção libera os recursos dos planos elegíveis. Ela não concede permissões administrativas nem cria uma assinatura.</p>
            <ul class="billing-perks mt-3">
              ${(global.ForjaConfig.tiers.pro_plus.perks || []).map((perk) => `<li><span class="check">✓</span>${escapeHtml(perk)}</li>`).join("")}
            </ul>
          </section>
        ` : `
          <section class="card billing-current mt-4">
            <div class="row-between">
              <div>
                <p class="t-eyebrow">Sua assinatura</p>
                <h2 class="t-h2">Plano ${escapeHtml(String(user.tier || "free").toUpperCase())}</h2>
                <p class="t-small t-muted mt-1">${escapeHtml(activePlanLabel(user) || tierPrice(currentTier))}</p>
              </div>
              ${currentTier !== "free" ? `<button class="btn ghost compact" id="manage-sub">Gerenciar assinatura</button>` : ""}
            </div>
          </section>

          <section class="billing-intro mt-5">
            <p class="t-eyebrow">Recursos que acompanham seu ritmo</p>
            <h2 class="t-h2">Mais suporte quando você precisar</h2>
            <p class="t-body t-muted mt-2">Treinos, histórico e ferramentas de evolução organizados em opções simples. Você escolhe quando dar o próximo passo.</p>
          </section>
          <section class="billing-grid mt-4">
            ${planCard("free_current", freeAsPlan(), currentTier, currentPlanKey)}
            ${Object.entries(plans).map(([key, plan]) => planCard(key, plan, currentTier, currentPlanKey)).join("")}
          </section>
          <p class="t-small t-muted mt-3">A contratação só acontece depois da sua escolha e da confirmação no checkout seguro.</p>
        `}

        <!-- FAQ rápido -->
        <section class="card mt-5">
          <h2 class="t-h2">Perguntas frequentes</h2>
          <details class="faq-item">
            <summary>Posso cancelar a qualquer momento?</summary>
            <p class="t-body t-muted mt-2">Sim. O acesso permanece ativo até o fim do ciclo já pago.</p>
          </details>
          <details class="faq-item">
            <summary>Como os planos de treino são personalizados?</summary>
            <p class="t-body t-muted mt-2">O motor FORJA considera seu objetivo, experiência, rotina, equipamentos e restrições. A geração por provedor externo está em preparação e ainda não está ativa.</p>
          </details>
          <details class="faq-item">
            <summary>Meus dados ficam seguros?</summary>
            <p class="t-body t-muted mt-2">Tudo é criptografado em trânsito (HTTPS) e armazenado com Supabase + RLS por usuário. Você pode exportar ou apagar a conta a qualquer momento em Conta.</p>
          </details>
        </section>
      </div>
    `;
  }

  function isAdmin(user) {
    return user?.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((email) =>
        String(email).trim().toLowerCase() === String(user?.email || "").trim().toLowerCase()
      );
  }

  function freeAsPlan() {
    return {
      display: "FREE",
      amount: "Grátis para sempre",
      tier: "free",
      description: "Comece a treinar agora, sem cartão.",
    };
  }

  function tierPrice(tier) {
    const t = global.ForjaConfig?.tiers?.[tier] || {};
    return t.price || "Grátis";
  }

  // V1.2.1-beta.1 — P0-5: isolamento de variantes.
  // Regra (em ordem de prioridade):
  //   1) Se houver activePlanKey persistido E for igual a essa key -> CURRENT.
  //   2) Se houver activePlanKey E for de OUTRA variante do MESMO tier -> SAME_TIER_OTHER (desabilitado).
  //   3) Se NAO houver activePlanKey (state legado v1.2.0) E o tier bater -> CURRENT (compat).
  //   4) Caso contrario -> AVAILABLE.
  function planCard(key, plan, currentTier, currentPlanKey) {
    const tier = global.ForjaConfig.tiers[plan.tier] || {};
    const sameTier = currentTier === plan.tier;
    let state = "available";
    if (key === "free_current") {
      state = (currentTier === "free") ? "current" : "available_free";
    } else if (currentPlanKey) {
      if (currentPlanKey === key) state = "current";
      else if (sameTier)          state = "same_tier_other";
    } else if (sameTier && plan.tier !== "free") {
      state = "current"; // compat com contas v1.2.0 sem activePlanKey
    }

    const isCurrent = state === "current";
    const isSameTierOther = state === "same_tier_other";
    const isFreeRow = key === "free_current";

    const buttonLabel = isCurrent
      ? "Plano atual ✓"
      : isSameTierOther
        ? "Já incluído no seu plano"
        : isFreeRow
          ? "Já incluído"
          : "Assinar";
    const buttonClass = (isCurrent || isSameTierOther || isFreeRow) ? "ghost" : "primary";
    const buttonDisabled = (isCurrent || isSameTierOther || isFreeRow);

    // V1.2.2-RC1: classe por tier para diferenciação visual (FREE / PRO / PRO+).
    const tierClass = `is-tier-${String(plan.tier || "free").replace("_", "-")}`;
    return `
      <article class="billing-card ${tierClass} ${plan.highlight ? "highlight" : ""} ${isCurrent ? "is-current" : ""} ${isSameTierOther ? "is-locked-variant" : ""}">
        ${plan.badge ? `<span class="billing-badge">${escapeHtml(plan.badge)}</span>` : ""}
        <div class="billing-card-head">
          <h2 class="t-h2">${escapeHtml(plan.display)}</h2>
          <p class="t-h3 t-mono">${escapeHtml(plan.amount)}</p>
        </div>
        <p class="t-small t-muted">${escapeHtml(plan.description || "")}</p>

        <ul class="billing-perks mt-3">
          ${(tier.perks || []).map((p) => `<li><span class="check">✓</span>${escapeHtml(p)}</li>`).join("")}
        </ul>

        <button class="btn ${buttonClass} full mt-4" data-plan="${key}" ${buttonDisabled ? "disabled" : ""}>
          ${buttonLabel}
        </button>
      </article>
    `;
  }

  // Rotulo curto do plano ativo (mensal/anual) para o cartao "Sua assinatura".
  function activePlanLabel(user) {
    const key = user?.activePlanKey;
    if (!key) return null;
    const plan = global.ForjaConfig?.billing?.plans?.[key];
    if (!plan) return null;
    return `${plan.display} · ${plan.amount}`;
  }

  function bind() {
    Forja.analytics?.events?.paywallShown?.("plans");
    document.querySelectorAll("[data-plan]").forEach((b) => {
      b.addEventListener("click", async () => {
        if (b.disabled) return;
        b.disabled = true;
        const originalText = b.textContent;
        b.textContent = "Processando...";
        try {
          Forja.analytics?.events?.upgradeStarted?.(b.dataset.plan);
          const result = await Forja.repository.createCheckoutSession(b.dataset.plan);
          if (result?.simulated) {
            Forja.analytics?.events?.upgradeCompleted?.(b.dataset.plan);
            toast(`Plano atualizado (simulação local).`, "success");
            // V1.2.1-beta.1 — P1-2: garantir refresh da tela apos ativar o plano.
            Forja.ui?.refreshCurrentRoute?.();
          } else if (result?.url) {
            window.location.href = result.url;
            return;
          }
        } catch (e) {
          toast(e.message, "error");
        }
        b.disabled = false;
        b.textContent = originalText;
      });
    });
    document.querySelector("#manage-sub")?.addEventListener("click", async () => {
      try {
        const r = await Forja.repository.openCustomerPortal();
        if (r?.simulated) return toast("Portal simulado no modo local.", "success");
        if (r?.url) window.location.href = r.url;
      } catch (e) {
        toast(e.message, "error");
      }
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.billing = { view, bind };
})(window);
