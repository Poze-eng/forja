/* ============================================================
   FORJA — Conta V2 (V1.2.0)
   Redesenho completo: foto, plano, objetivos, idioma, preferências.
   Plano migrado pra Conta (também acessível em Planos).
   Upload de foto preparado para Supabase Storage (atualmente: data URL local).
   ============================================================ */
(function attachSettingsScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast, downloadJson } = Forja.utils;
  const UI = Forja.uiKit;

  function isAdmin(user) {
    if (!user) return false;
    if (user.role === "admin") return true;
    const list = (global.ForjaConfig?.admins || []).map((e) => String(e).trim().toLowerCase());
    return list.includes(String(user.email || "").trim().toLowerCase());
  }

  function initials(name, email) {
    const src = String(name || email || "?").trim();
    return src.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  }

  function localeLabel(locale) {
    return {
      "pt-BR": "Português (Brasil)",
      "en-US": "English (US)",
      "es-ES": "Español",
    }[locale] || "Português (Brasil)";
  }

  function view(user) {
    const currentLocale = Forja.i18n?.getLocale?.() || "pt-BR";
    const role = user.role || "athlete";
    const admin = isAdmin(user);
    const isExempt = Boolean(user.isExempt || Forja.store.state.quotaStatus?.isExempt);
    const tier = admin ? "ADMIN" : isExempt ? "ISENTO" : String(user.tier || "free").toUpperCase();
    const photo = user.photoUrl || null;

    return `
      <div class="page">
        <p class="t-eyebrow">Conta</p>
        <h1 class="t-h1">Minha conta</h1>

        <!-- V1.2.0 — Cabeçalho do perfil com foto -->
        <!-- V1.2.1-beta.1 — reposicionamento manual (object-position) sem alterar upload. -->
        <section class="card profile-header mt-4">
          <div class="profile-avatar-wrap">
            <div class="profile-avatar ${photo ? "has-photo" : ""}" data-avatar>
              ${photo
                ? `<img id="s-photo-img" src="${escapeHtml(photo)}" alt="Foto de perfil" style="object-position:${escapeHtml(user.photoPos || "50% 50%")}">`
                : `<span class="avatar-initials">${initials(user.name, user.email)}</span>`}
            </div>
            <button class="btn ghost compact avatar-edit" id="s-photo" type="button" aria-label="Trocar foto">
              📷 ${photo ? "Trocar foto" : "Adicionar foto"}
            </button>
            <button class="btn ghost compact" id="s-edit-profile" type="button">Editar perfil</button>
            <input type="file" id="s-photo-input" accept="image/*" hidden>
          </div>

          <div class="profile-info">
            <div class="profile-info-heading">
              <div class="profile-info-identity">
                <h2 class="t-h2">${escapeHtml(user.name || user.email.split("@")[0])}</h2>
                <p class="t-small t-muted">${escapeHtml(user.email)}</p>
              </div>
              <div class="profile-header-actions">
                <button class="btn ghost compact icon-btn" id="s-theme-toggle" type="button" aria-pressed="false" aria-label="Alternar tema" title="Alternar tema">
                  <span data-theme-icon aria-hidden="true">☀️</span>
                </button>
                <button class="btn ghost compact icon-btn" id="s-open-achievements" type="button" aria-label="Abrir conquistas" title="Conquistas">🏆</button>
                <button class="btn ghost compact icon-btn" id="s-tab-settings" data-settings-tab="settings" type="button" aria-label="Abrir configurações" title="Configurações">⚙</button>
              </div>
            </div>
            <div class="row mt-2">
              <span class="pill brand">${escapeHtml(tier)}</span>
              ${user.profile?.goal ? `<span class="pill">${escapeHtml(user.profile.goal)}</span>` : ""}
              ${user.profile?.level ? `<span class="pill info">${escapeHtml(user.profile.level)}</span>` : ""}
            </div>
          </div>
        </section>

        <div id="s-pane-profile" data-profile-pane="profile" role="region" aria-label="Perfil">
        <!-- V1.2.0 — Plano (migrado de Billing, exibição compacta) -->
        <section class="card plan-summary-card mt-4">
          <div class="row-between">
            <div>
              <p class="t-eyebrow">Plano atual</p>
              <h2 class="t-h2">${escapeHtml(tier)}</h2>
              <p class="t-small t-muted mt-1">${planSummary(user)}</p>
            </div>
            ${admin
              ? `<span class="pill good">Acesso integral · sem cobrança</span>`
              : `<button class="btn primary compact" id="s-plans">${isExempt ? "Ver benefícios" : "Ver planos"}</button>`}
          </div>
        </section>

        <section class="card mt-4 settings-entry">
          <div>
            <p class="t-eyebrow">Rotina de treino</p>
            <h2 class="t-h2">Sua personalização</h2>
            <p class="t-small t-muted mt-1">${escapeHtml(user.profile?.goal || "Defina seus objetivos e preferências de treino")}</p>
          </div>
          <button class="btn ghost compact" data-settings-tab="settings" data-settings-focus="personalization" type="button">Editar rotina</button>
        </section>

        </div>

        <div id="s-pane-settings" data-profile-pane="settings" role="tabpanel"
          aria-labelledby="s-tab-settings" hidden>
        <div class="row-between mt-4">
          <div><p class="t-eyebrow">Preferências</p><h2 class="t-h2">Configurações</h2></div>
          <button class="btn ghost compact" id="s-tab-profile" data-settings-tab="profile" type="button">Voltar ao perfil</button>
        </div>
        <!-- V1.2.0 — Idioma + Preferências -->
        <section class="card mt-4">
          <details class="language-options" id="s-language-options">
            <summary class="language-options-summary">
              <span><span class="t-eyebrow">Idioma</span><strong>${escapeHtml(localeLabel(currentLocale))}</strong></span>
              <span class="language-options-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div class="row mt-3">
              <button class="btn ${currentLocale === "pt-BR" ? "primary" : "ghost"} compact" data-locale="pt-BR" type="button">🇧🇷 Português</button>
              <button class="btn ${currentLocale === "en-US" ? "primary" : "ghost"} compact" data-locale="en-US" type="button">🇺🇸 English</button>
              <button class="btn ${currentLocale === "es-ES" ? "primary" : "ghost"} compact" data-locale="es-ES" type="button">🇪🇸 Español</button>
            </div>
          </details>
        </section>

        <section class="card mt-4">
          <details class="language-options" id="s-personalization-options">
            <summary class="language-options-summary">
              <span><span class="t-eyebrow">Objetivos & rotina</span><strong>Personalização do treino</strong></span>
              <span class="language-options-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div class="grid grid-2 mt-3">
              <fieldset class="field">
                <legend>Objetivos de treino</legend>
                <div class="choice-grid mt-2">
                  ${["Hipertrofia","Força","Emagrecimento","Condicionamento","Saúde geral","Estética"]
                    .map((goal) => {
                      const goals = Array.isArray(user.profile?.goals) ? user.profile.goals : [user.profile?.goal].filter(Boolean);
                      return `<label class="choice ${goals.includes(goal) ? "selected" : ""}"><input type="checkbox" name="s-goals" value="${goal}" ${goals.includes(goal) ? "checked" : ""}>${goal}</label>`;
                    }).join("")}
                </div>
              </fieldset>
              <label class="field">Experiência
                <select id="s-level">
                  ${["Iniciante","Intermediário","Avançado","Voltando agora"]
                    .map((l) => `<option ${(user.profile?.level || "") === l ? "selected" : ""}>${l}</option>`).join("")}
                </select>
              </label>
              <label class="field">Dias por semana
                <select id="s-days">
                  ${[2,3,4,5,6].map((d) => `<option value="${d}" ${Number(user.profile?.days || 3) === d ? "selected" : ""}>${d}</option>`).join("")}
                </select>
              </label>
              <label class="field">Tempo por sessão
                <select id="s-sessionMins">
                  ${[30,45,60,75,90,120].map((m) => `<option value="${m}" ${Number(user.profile?.sessionMins || 60) === m ? "selected" : ""}>${m} min</option>`).join("")}
                </select>
              </label>
            </div>
            <div class="row mt-3">
              <button class="btn primary" id="s-save-profile" type="button">Salvar alterações</button>
              <button class="btn ghost" id="s-redo" type="button">Refazer onboarding</button>
              <button class="btn ghost" id="s-generate" type="button">Gerar plano personalizado</button>
            </div>
          </details>
        </section>

        <!-- V1.2.1-beta.1 — Spec: usuario comum NAO pode virar personal
             pelo botao publico. Apenas ADMIN gera convite. Manter
             compatibilidade com contas ja-personal (mostrar painel). -->
        <section class="card mt-4">
          <details class="language-options">
            <summary class="language-options-summary">
              <span><span class="t-eyebrow">Tipo de conta</span><strong>${role === "personal" ? "Personal Trainer" : "Aluno"}</strong></span>
              <span class="language-options-chevron" aria-hidden="true">⌄</span>
            </summary>
            ${role === "personal" ? `
              <p class="t-body t-muted mt-3">Você atua como <strong>Personal Trainer</strong>. Voltar para Aluno a qualquer momento.</p>
              <div class="row mt-3">
                <button class="btn primary" data-role-set="athlete" type="button">🏋️ Voltar para Aluno</button>
                <button class="btn ghost" id="s-open-personal" type="button">Abrir painel do personal →</button>
              </div>
            ` : `
              <p class="t-body t-muted mt-3">Você atua como <strong>Aluno</strong>.</p>
              <div class="personal-invite-only mt-3">
                <strong>Personal Trainer requer convite.</strong> Para se tornar Personal,
                entre em contato com um administrador. O acesso é ativado por um link
                exclusivo enviado pelo admin.
              </div>
              <a class="btn ghost mt-3" href="mailto:fitforja.app@gmail.com?subject=Solicita%C3%A7%C3%A3o%20de%20perfil%20profissional">Solicitar perfil Personal ou Academia</a>
            `}
          </details>
        </section>

        ${admin ? `
          <section class="card mt-4">
            <details class="language-options">
              <summary class="language-options-summary">
                <span><span class="t-eyebrow">Administração</span><strong>Painel administrativo</strong></span>
                <span class="language-options-chevron" aria-hidden="true">⌄</span>
              </summary>
              <button class="btn primary mt-3" id="s-open-admin" type="button">Abrir painel admin →</button>
            </details>
          </section>
        ` : ""}

        <!-- Ações de conta -->
        <section class="card mt-4">
          <details class="language-options">
            <summary class="language-options-summary">
              <span><span class="t-eyebrow">Conta</span><strong>Dados e privacidade</strong></span>
              <span class="language-options-chevron" aria-hidden="true">⌄</span>
            </summary>
            <div class="stack-2 mt-3">
              <button class="btn ghost" id="s-export" type="button">Exportar meus dados (.json)</button>
              <button class="btn ghost" id="s-logout" type="button">Sair da conta</button>
              <button class="btn danger" id="s-delete" type="button">Apagar minha conta</button>
            </div>
          </details>
        </section>

        <section class="card mt-4">
          <details class="language-options">
            <summary class="language-options-summary">
              <span><span class="t-eyebrow">Sobre</span><strong>FORJA</strong></span>
              <span class="language-options-chevron" aria-hidden="true">⌄</span>
            </summary>
            <p class="t-small t-muted mt-3">Sua evolução, com foco e consistência.</p>
            <p class="t-small t-muted mt-1">FORJA em desenvolvimento da versão beta.</p>
          </details>
        </section>
        </div>
      </div>
    `;
  }

  function planSummary(user) {
    if (isAdmin(user)) return "Acesso integral a todos os recursos · Isento";
    if (user?.isExempt || Forja.store.state.quotaStatus?.isExempt) {
      return "Recursos dos planos liberados por isenção · sem cobrança";
    }
    const tier = String(user.tier || "free").toLowerCase();
    const cfg = global.ForjaConfig?.tiers?.[tier] || {};
    return cfg.label
      ? `${cfg.label} · ${cfg.price || "—"}`
      : "FREE · Grátis";
  }

  function bind(user, root = document) {
    const query = (selector) => root.querySelector(selector);
    const queryAll = (selector) => root.querySelectorAll(selector);
    syncThemeButton(root);
    query("#s-theme-toggle")?.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
      syncThemeButton(root);
      toast(next === "light" ? "Tema claro ativado." : "Tema escuro ativado.", "success");
    });

    queryAll("[data-settings-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const selected = tab.dataset.settingsTab;
        queryAll("[data-settings-tab]").forEach((item) => {
          const active = item === tab;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-selected", String(active));
        });
        queryAll("[data-profile-pane]").forEach((pane) => {
          pane.hidden = pane.dataset.profilePane !== selected;
        });
        if (tab.dataset.settingsFocus === "personalization") {
          const section = query("#s-personalization-options");
          if (section) section.open = true;
        }
      });
      tab.addEventListener("keydown", (event) => {
        const tabs = Array.from(queryAll("[data-settings-tab]"));
        const index = tabs.indexOf(tab);
        const nextIndex = event.key === "ArrowRight" ? (index + 1) % tabs.length
          : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
            : event.key === "Home" ? 0
              : event.key === "End" ? tabs.length - 1
                : -1;
        if (nextIndex < 0) return;
        event.preventDefault();
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
      });
    });
    queryAll("input[name='s-goals']").forEach((input) => {
      input.addEventListener("change", () => {
        input.closest(".choice")?.classList.toggle("selected", input.checked);
      });
    });

    // Avatar / foto
    query("#s-photo")?.addEventListener("click", () => {
      query("#s-photo-input")?.click();
    });
    query("#s-photo-input")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast("Escolha um arquivo de imagem válido.", "error");
        return;
      }
      if (file.size > 2 * 1024 * 1024) { toast("Foto muito grande (limite 2MB).", "error"); return; }
      try {
        const dataUrl = await readFileAsDataURL(file);
        openPhotoPreviewModal(user, dataUrl);
      } catch (error) {
        console.error("[FORJA profile photo read]", error);
        toast("Não foi possível abrir essa foto. Tente outro arquivo.", "error");
      } finally {
        e.target.value = "";
      }
    });

    // V1.2.2-RC2 — Feedback de salvamento elegante (Spec: objetivo/rotina).
    // Fluxo: valida -> persiste no backend real -> flash suave no card ->
    // exibe APENAS a acao opcional "Reorganizar rotina?" (sem afirmar que a
    // rotina mudou). Em FALHA: nada fecha, dados ficam, erro e informado.
    query("#s-save-profile")?.addEventListener("click", async () => {
      const btn = query("#s-save-profile");
      const card = btn?.closest(".card");
      user.profile = user.profile || {};
      const selectedGoals = Array.from(queryAll("input[name='s-goals']:checked")).map((input) => input.value);
      user.profile.goals = selectedGoals;
      user.profile.goal = selectedGoals[0] || "";
      user.profile.level = query("#s-level")?.value || user.profile.level;
      user.profile.days = Number(query("#s-days")?.value) || user.profile.days;
      user.profile.sessionMins = Number(query("#s-sessionMins")?.value) || user.profile.sessionMins;
      if (btn) { btn.disabled = true; btn.textContent = "Salvando..."; }
      try {
        await Forja.repository.saveUser(user);
        // Flash suave de confirmacao (respeita reduced-motion via CSS)
        if (card) {
          card.classList.remove("save-flash");
          void card.offsetWidth; // reinicia a animacao
          card.classList.add("save-flash");
        }
        toast("Alterações salvas.", "success");
        // Acao opcional pos-save: NAO afirma que a rotina mudou.
        const host = card?.querySelector(".row.mt-3");
        if (host && !card.querySelector(".save-followup")) {
          host.insertAdjacentHTML("afterend", `
            <div class="save-followup" role="status">
              <span class="dot-ok" aria-hidden="true"></span>
              <span>Objetivo e rotina atualizados. Quer reorganizar o plano com os novos dados?</span>
              <button class="btn ghost compact" id="s-reorganize" type="button">Reorganizar rotina?</button>
            </div>`);
          card.querySelector("#s-reorganize")?.addEventListener("click", async () => {
            const rb = card.querySelector("#s-reorganize");
            if (rb) { rb.disabled = true; rb.textContent = "Gerando..."; }
            try {
              const r = await Forja.repository.generateWorkoutPlanWithAI();
              if (r?.plan) user.activePlan = r.plan;
              toast(r?.simulated ? "Rotina reorganizada pelo motor FORJA." : "Rotina reorganizada por IA.", "success");
              Forja.ui.refreshCurrentRoute();
            } catch (e) {
              toast(e.message, "error");
              if (rb) { rb.disabled = false; rb.textContent = "Reorganizar rotina?"; }
            }
          });
        }
      } catch (err) {
        // Falha: preserva dados, informa, permite tentar de novo.
        toast(err.message || "Não foi possível salvar. Tente novamente.", "error");
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "Salvar alterações"; }
      }
    });

    query("#s-generate")?.addEventListener("click", async () => {
      const btn = query("#s-generate");
      btn.disabled = true;
      btn.textContent = "Gerando...";
      try {
        const r = await Forja.repository.generateWorkoutPlanWithAI();
        if (r?.plan) user.activePlan = r.plan;
        toast(r?.simulated ? "Plano personalizado pelo motor FORJA." : "Plano gerado por IA.", "success");
      } catch (e) {
        toast(e.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Gerar plano personalizado";
      }
    });

    query("#s-redo")?.addEventListener("click", async () => {
      if (!confirm("Refazer a configuração inicial irá gerar um novo plano. Continuar?")) return;
      const previousCompleted = user.onboardingCompleted;
      const previousStep = user.onboardingStep;
      if (Forja.profileDrawer?.isOpen?.()) Forja.profileDrawer.close();
      user.onboardingCompleted = false;
      user.onboardingStep = 0;
      try {
        await Forja.repository.saveUser(user);
      } catch (error) {
        user.onboardingCompleted = previousCompleted;
        user.onboardingStep = previousStep;
        console.error("[FORJA onboarding reset]", error);
        toast(error.message || "Não foi possível reiniciar o onboarding.", "error");
      }
    });

    query("#s-export")?.addEventListener("click", () => {
      const sessions = Forja.store.state.sessions.filter((s) => s.email === user.email);
      const feedback = Forja.store.state.feedback.filter((f) => f.email === user.email);
      const bodyMetrics = (Forja.store.state.bodyMetrics || []).filter((m) => (m.email || user.email) === user.email);
      downloadJson(`forja-${user.email.replace(/[^\w.-]/gi, "-").toLowerCase()}.json`, {
        exportedAt: new Date().toISOString(),
        user: { ...user, password: undefined },
        sessions,
        feedback,
        bodyMetrics,
      });
    });

    query("#s-logout")?.addEventListener("click", async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "Saindo...";
      try {
        await Forja.repository.signOut();
        Forja.profileDrawer?.close?.();
      } catch (error) {
        console.error("[FORJA logout]", error);
        toast(error.message || "Não foi possível sair da conta.", "error");
        button.disabled = false;
        button.textContent = "Sair da conta";
      }
    });

    query("#s-delete")?.addEventListener("click", async (event) => {
      if (!confirm("Apagar permanentemente sua conta e todos os dados? Se houver assinatura ativa, ela será cancelada imediatamente.")) return;
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "Excluindo conta…";
      try {
        await Forja.repository.clearUserData(user.email);
        Forja.profileDrawer?.close?.();
        toast("Conta e dados excluídos.", "success");
      } catch (error) {
        console.error("[FORJA account deletion]", error);
        toast(error.message || "Não foi possível excluir a conta. Tente novamente.", "error");
        button.disabled = false;
        button.textContent = "Apagar minha conta";
      }
    });

    query("#s-plans")?.addEventListener("click", () => {
      if (Forja.profileDrawer?.isOpen?.()) Forja.profileDrawer.close();
      Forja.router.go("billing");
    });

    // V1.2.1-beta.1 — Bloqueio de promoção publica para personal.
    // Permitir APENAS: voltar para athlete; manter personal->personal (no-op).
    // Nao existe mais botão publico de "virar personal". Tornar-se personal
    // só via convite do admin (ver main.js handler de ?invite).
    queryAll("[data-role-set]").forEach((b) => {
      b.addEventListener("click", async () => {
        const newRole = b.dataset.roleSet;
        if (user.role === newRole) return;
        if (newRole === "personal") {
          toast("Personal Trainer requer convite do administrador.", "error");
          return;
        }
        user.role = newRole;
        try { await Forja.repository.saveUser?.(user); } catch (_) {}
        toast("Você voltou para o modo aluno.", "success");
        Forja.ui?.refreshCurrentRoute?.();
      });
    });

    // V1.2.1-beta.1 — Galeria de conquistas
    query("#s-open-achievements")?.addEventListener("click", () => {
      try { Forja.achievementGallery?.open?.(user); }
      catch (e) { toast("Não foi possível abrir a galeria.", "error"); }
    });

    query("#s-edit-profile")?.addEventListener("click", () => openEditProfile(user, root));

    query("#s-open-personal")?.addEventListener("click", () => {
      const url = new URL(global.location.href);
      url.searchParams.set("app", "personal");
      url.hash = "";
      global.open(url.toString(), "_blank");
    });

    query("#s-open-admin")?.addEventListener("click", () => {
      if (Forja.profileDrawer?.isOpen?.()) Forja.profileDrawer.close();
      Forja.router.go("admin");
    });

    queryAll("[data-locale]").forEach((b) => {
      b.addEventListener("click", () => {
        Forja.i18n?.setLocale?.(b.dataset.locale);
        queryAll("[data-locale]").forEach((option) => {
          const active = option.dataset.locale === b.dataset.locale;
          option.classList.toggle("primary", active);
          option.classList.toggle("ghost", !active);
        });
        const summary = query("#s-language-options .language-options-summary strong");
        if (summary) summary.textContent = localeLabel(b.dataset.locale);
        toast("Idioma alterado.", "success");
      });
    });
  }

  function applyTheme(theme) {
    const normalized = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = normalized;
    try { localStorage.setItem("forja:theme", normalized); }
    catch (error) { console.warn("[FORJA] Preferência de tema não pôde ser salva.", error); }
  }

  function syncThemeButton(root = document) {
    const button = root.querySelector("#s-theme-toggle");
    if (!button) return;
    const light = document.documentElement.dataset.theme === "light";
    button.setAttribute("aria-pressed", String(light));
    const icon = button.querySelector("[data-theme-icon]");
    const label = button.querySelector("[data-theme-label]");
    if (icon) icon.textContent = light ? "🌙" : "☀️";
    const nextLabel = light ? "Ativar tema escuro" : "Ativar tema claro";
    if (label) label.textContent = nextLabel;
    button.setAttribute("aria-label", nextLabel);
    button.title = nextLabel;
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  // V1.2.2-RC1 — Modal de PREVIA da foto com ajuste de enquadramento ANTES de salvar.
  // Mantemos a logica de upload existente (data URL local) intacta;
  // este modal apenas permite que o usuario veja a previa, arraste/centralize
  // e SO entao confirme. Cancelar descarta o upload.
  function refreshSettingsView() {
    if (Forja.profileDrawer?.isOpen?.()) Forja.profileDrawer.refresh();
    else Forja.ui?.refreshCurrentRoute?.();
  }

  function openEditProfile(user, settingsRoot) {
    if (!Forja.modal?.open) {
      toast("Não foi possível abrir a edição do perfil.", "error");
      return;
    }
    let selectedPhoto = null;
    let photoRequest = 0;
    const modal = Forja.modal.open({
      title: "Editar perfil",
      maxWidth: 460,
      html: `
        <div class="profile-edit">
          <div class="profile-avatar ${user.photoUrl ? "has-photo" : ""}" data-edit-photo-preview>
            ${user.photoUrl
              ? `<img src="${escapeHtml(user.photoUrl)}" alt="Foto atual" style="object-position:${escapeHtml(user.photoPos || "50% 50%")}">`
              : `<span class="avatar-initials">${escapeHtml(initials(user.name, user.email))}</span>`}
          </div>
          <div class="row mt-3">
            <button class="btn ghost compact" type="button" data-edit-select-photo>Selecionar nova foto</button>
            ${user.photoUrl ? `<button class="btn ghost compact" type="button" data-edit-reposition>Reposicionar foto atual</button>` : ""}
          </div>
          <input type="file" accept="image/*" data-edit-photo-input hidden>
          <label class="field mt-4">Nome
            <input type="text" data-edit-name maxlength="100" value="${escapeHtml(user.name || "")}" placeholder="Digite seu nome aqui">
          </label>
          <p class="t-small t-muted mt-2">${escapeHtml(user.email)}</p>
          <div class="row mt-3">
            <button class="btn ghost compact" type="button" data-edit-preferences>Idioma e preferências</button>
          </div>
          <div class="row mt-4">
            <button class="btn primary" type="button" data-edit-save>Salvar alterações</button>
            <button class="btn ghost" type="button" data-edit-cancel>Cancelar</button>
          </div>
        </div>
      `,
    });
    const dialog = modal.root;
    const fileInput = dialog.querySelector("[data-edit-photo-input]");
    const saveButton = dialog.querySelector("[data-edit-save]");
    dialog.querySelector("[data-edit-select-photo]").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      fileInput.value = "";
      if (!file) return;
      const request = ++photoRequest;
      saveButton.disabled = false;
      if (!file.type.startsWith("image/")) {
        toast("Escolha um arquivo de imagem válido.", "error");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast("Foto muito grande (limite 2MB).", "error");
        return;
      }
      saveButton.disabled = true;
      try {
        const dataUrl = await readFileAsDataURL(file);
        const cropped = await cropProfilePhoto(dataUrl, 50, 50, 1);
        if (request !== photoRequest) return;
        selectedPhoto = cropped;
        const preview = dialog.querySelector("[data-edit-photo-preview]");
        preview.classList.add("has-photo");
        preview.innerHTML = `<img src="${escapeHtml(cropped)}" alt="Prévia da nova foto">`;
      } catch (error) {
        if (request === photoRequest) {
          console.error("[FORJA profile photo preview]", error);
          toast("Não foi possível abrir essa foto. Tente outro arquivo.", "error");
        }
      } finally {
        if (request === photoRequest) saveButton.disabled = false;
      }
    });
    dialog.querySelector("[data-edit-cancel]").addEventListener("click", () => modal.close());
    dialog.querySelector("[data-edit-preferences]").addEventListener("click", () => {
      modal.close();
      settingsRoot.querySelector("#s-tab-settings")?.click();
      const language = settingsRoot.querySelector("#s-language-options");
      if (language) language.open = true;
    });
    dialog.querySelector("[data-edit-reposition]")?.addEventListener("click", () => {
      modal.close();
      openPhotoReposition(user, settingsRoot);
    });
    saveButton.addEventListener("click", async () => {
      const name = dialog.querySelector("[data-edit-name]").value.trim();
      if (!name) {
        toast("Digite seu nome antes de salvar.", "error");
        return;
      }
      const updated = {
        ...user,
        name,
        ...(selectedPhoto ? { photoUrl: selectedPhoto, photoPos: "50% 50%" } : {}),
      };
      saveButton.disabled = true;
      saveButton.textContent = "Salvando...";
      try {
        await Forja.repository.saveUser(updated);
        modal.close();
        refreshSettingsView();
        toast("Perfil atualizado.", "success");
      } catch (error) {
        console.error("[FORJA profile save]", error);
        toast(error.message || "Não foi possível salvar o perfil.", "error");
        saveButton.disabled = false;
        saveButton.textContent = "Salvar alterações";
      }
    });
  }

  function openPhotoPreviewModal(user, dataUrl) {
    const escape = Forja.utils?.escapeHtml || ((s) => String(s ?? ""));
    let posX = 50, posY = 50;

    const html = `
      <div class="photo-preview-modal">
        <div class="preview-wrap">
          <img id="pp-img" src="${escape(dataUrl)}" alt="Previa" style="object-position:50% 50%">
        </div>
        <p class="preview-hint">Arraste os controles para ajustar o enquadramento.</p>
        <div class="profile-reposition">
          <div class="row-tight">
            <div class="field-tight"><span class="t-small">Horizontal</span>
              <input id="pp-x" type="range" min="0" max="100" step="1" value="50">
            </div>
            <div class="field-tight"><span class="t-small">Vertical</span>
              <input id="pp-y" type="range" min="0" max="100" step="1" value="50">
            </div>
          </div>
          <label class="field-tight mt-3">Zoom
            <input id="pp-zoom" type="range" min="100" max="250" step="1" value="100">
          </label>
          <p class="t-small t-muted" data-photo-zoom-label>Zoom: 100%</p>
          <div class="row mt-3">
            <button class="btn primary" id="pp-confirm" type="button">Confirmar e salvar</button>
            <button class="btn ghost" id="pp-center" type="button">Centralizar</button>
            <button class="btn ghost" id="pp-cancel" type="button">Cancelar</button>
          </div>
        </div>
      </div>
    `;

    if (!Forja.modal?.open) {
      // Fallback minimo: salvar direto (preserva comportamento legado).
      user.photoUrl = dataUrl;
      Forja.repository.saveUser(user).then(() => {
        toast("Foto atualizada.", "success");
        refreshSettingsView();
      }).catch((err) => toast(err.message, "error"));
      return;
    }
    const m = Forja.modal.open({ title: "Prévia da foto", html, maxWidth: 460 });
    const root = m.root;
    const img = root.querySelector("#pp-img");
    const xInput = root.querySelector("#pp-x");
    const yInput = root.querySelector("#pp-y");
    const zoomInput = root.querySelector("#pp-zoom");
    const apply = () => {
      posX = Number(xInput.value); posY = Number(yInput.value);
      img.style.objectPosition = `${posX}% ${posY}%`;
      const zoom = Number(zoomInput.value) / 100;
      img.style.transform = `scale(${zoom})`;
      const zoomLabel = root.querySelector("[data-photo-zoom-label]");
      if (zoomLabel) zoomLabel.textContent = `Zoom: ${Math.round(zoom * 100)}%`;
    };
    xInput.addEventListener("input", apply);
    yInput.addEventListener("input", apply);
    zoomInput.addEventListener("input", apply);
    root.querySelector("#pp-center")?.addEventListener("click", () => {
      xInput.value = "50"; yInput.value = "50"; zoomInput.value = "100"; apply();
    });
    root.querySelector("#pp-cancel")?.addEventListener("click", () => m.close());
    root.querySelector("#pp-confirm")?.addEventListener("click", async () => {
      const confirmButton = root.querySelector("#pp-confirm");
      confirmButton.disabled = true;
      confirmButton.textContent = "Salvando…";
      try {
        user.photoUrl = await cropProfilePhoto(dataUrl, posX, posY, Number(zoomInput.value) / 100);
        user.photoPos = "50% 50%";
        await Forja.repository.saveUser(user);
        toast("Foto atualizada.", "success");
        m.close();
        refreshSettingsView();
      } catch (err) {
        toast(err.message || "Erro ao salvar.", "error");
        confirmButton.disabled = false;
        confirmButton.textContent = "Confirmar e salvar";
      }
    });
  }

  function cropProfilePhoto(dataUrl, positionX, positionY, zoom) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        const side = Math.min(image.naturalWidth, image.naturalHeight) / Math.max(1, zoom);
        const sourceX = (image.naturalWidth - side) * (positionX / 100);
        const sourceY = (image.naturalHeight - side) * (positionY / 100);
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Não foi possível preparar o recorte da foto."));
          return;
        }
        context.drawImage(image, sourceX, sourceY, side, side, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      image.onerror = () => reject(new Error("Não foi possível processar a foto selecionada."));
      image.src = dataUrl;
    });
  }

  // V1.2.1-beta.1 — Reposicionamento manual da foto.
  // NAO altera o upload (data URL local mantido). Apenas grava
  // user.photoPos ("X% Y%") aplicado como object-position no <img>.
  function openPhotoReposition(user, root = document) {
    const img = root.querySelector("#s-photo-img");
    if (!img) return;
    const initial = String(user.photoPos || "50% 50%");
    const [ix, iy] = initial.split(/\s+/).map((v) => Number(String(v).replace("%", "")) || 50);

    document.querySelector(".photo-reposition-modal")?.remove();
    const modal = document.createElement("div");
    modal.className = "forja-modal photo-reposition-modal open";
    modal.setAttribute("role", "dialog");
    modal.innerHTML = `
      <div class="forja-modal-backdrop" data-close></div>
      <div class="forja-modal-card" style="max-width:420px">
        <div class="row-between">
          <h2 class="t-h2">Reposicionar foto</h2>
          <button class="btn ghost compact" data-close aria-label="Fechar">✕</button>
        </div>
        <p class="t-small t-muted mt-2">Arraste os controles ate enquadrar a foto.</p>
        <div class="profile-reposition">
          <div class="row-tight">
            <div class="field-tight">
              <span class="t-small">Horizontal</span>
              <input id="pr-x" type="range" min="0" max="100" step="1" value="${ix}">
            </div>
            <div class="field-tight">
              <span class="t-small">Vertical</span>
              <input id="pr-y" type="range" min="0" max="100" step="1" value="${iy}">
            </div>
          </div>
          <div class="row mt-3">
            <button class="btn primary" id="pr-save" type="button">Salvar</button>
            <button class="btn ghost" id="pr-reset" type="button">Centralizar</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const xInput = modal.querySelector("#pr-x");
    const yInput = modal.querySelector("#pr-y");
    const apply = () => {
      const pos = `${xInput.value}% ${yInput.value}%`;
      img.style.objectPosition = pos;
    };
    xInput.addEventListener("input", apply);
    yInput.addEventListener("input", apply);

    const close = () => modal.remove();
    modal.querySelectorAll("[data-close]").forEach((c) => c.addEventListener("click", () => {
      img.style.objectPosition = initial; // rollback se cancelar
      close();
    }));
    modal.querySelector("#pr-reset")?.addEventListener("click", () => {
      xInput.value = "50"; yInput.value = "50"; apply();
    });
    modal.querySelector("#pr-save")?.addEventListener("click", async () => {
      const pos = `${xInput.value}% ${yInput.value}%`;
      user.photoPos = pos;
      try {
        await Forja.repository.saveUser(user);
        toast("Foto reposicionada.", "success");
        refreshSettingsView();
      } catch (e) { toast(e.message || "Erro ao salvar.", "error"); }
      close();
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.settings = { view, bind };
})(window);
