/* ============================================================
   FORJA — Onboarding V2 (V1.2.0)
   8 etapas curtas, sensação de "estou sendo estudado":
     1. Identidade (nome + sexo)
     2. Objetivo principal
     3. Experiência (nível)
     4. Dias disponíveis + tempo médio
     5. Equipamentos
     6. Corpo (peso, altura, idade)
     7. Histórico esportivo + preferências
     8. Restrições / lesões + confirmação personalização IA
   Mantém compatibilidade total: campos não preenchidos ficam vazios,
   o motor existente continua funcionando.
   ============================================================ */
(function attachOnboardingScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast } = Forja.utils;

  function choiceButton(value, selected, label = value) {
    return `
      <button type="button" class="choice ${selected ? "selected" : ""}" data-value="${escapeHtml(value)}" aria-pressed="${selected}">
        <span class="choice-label">${escapeHtml(label)}</span>
        <span class="choice-check" aria-hidden="true"></span>
      </button>
    `;
  }

  function steps(user) {
    const p = user.profile || {};
    return [
      {
        title: "Quem vai treinar?",
        subtitle: "Vamos calibrar o tom e o estilo do app.",
        body: `
          <label class="field">Nome
            <input id="onb-name" type="text" autocomplete="name" value="${escapeHtml(user.name || "")}" placeholder="Digite seu nome aqui" required>
          </label>
          <div class="field mt-4">
            <span class="field-label">Sexo</span>
            <div class="choice-grid onb-choice-grid onb-choice-grid--identity mt-2" data-field="sex">
              ${[
                ["Masculino", "Masculino"],
                ["Feminino", "Feminino"],
                ["Outro", "Prefiro não informar"],
              ].map(([value, label]) => choiceButton(value, p.sex === value, label)).join("")}
            </div>
          </div>
        `,
        validate: () => !!String(user.name || "").trim() && ["Masculino", "Feminino", "Outro"].includes(user.profile.sex),
        validationMessage: "Informe seu nome e selecione uma opção de sexo.",
      },
      {
        title: "Quais são seus objetivos?",
        subtitle: "Selecione um ou mais. O primeiro selecionado será usado como objetivo principal do plano.",
        body: `
          <div class="choice-grid onb-choice-grid" data-multi-field="goals">
            ${["Hipertrofia", "Força", "Emagrecimento", "Condicionamento", "Saúde geral", "Estética"]
              .map((v) => choiceButton(v, (Array.isArray(p.goals) ? p.goals : (p.goal ? [p.goal] : [])).includes(v)))
              .join("")}
          </div>
        `,
        validate: () => Array.isArray(user.profile.goals) && user.profile.goals.length > 0,
        validationMessage: "Selecione ao menos um objetivo.",
      },
      {
        title: "Qual sua experiência?",
        subtitle: "Sem julgamento. Define a curva de progressão.",
        body: `
          <div class="choice-grid onb-choice-grid" data-field="level">
            ${["Iniciante", "Intermediário", "Avançado", "Voltando agora"]
              .map((v) => choiceButton(v, p.level === v))
              .join("")}
          </div>
          <label class="field mt-4">Há quanto tempo treina (opcional)
            <select id="onb-experienceTime">
              ${["", "Menos de 6 meses", "6 a 12 meses", "1 a 3 anos", "3 a 5 anos", "5+ anos"]
                .map((v) => `<option ${(p.experienceTime || "") === v ? "selected" : ""} value="${escapeHtml(v)}">${v || "—"}</option>`).join("")}
            </select>
          </label>
        `,
        validate: () => !!user.profile.level,
        validationMessage: "Selecione seu nível de experiência.",
      },
      {
        title: "Sua rotina",
        subtitle: "Vamos montar uma divisão que cabe na sua semana.",
        body: `
          <label class="field">Dias por semana
            <select id="onb-days">
              ${[2, 3, 4, 5, 6].map((d) => `<option value="${d}" ${Number(p.days || 3) === d ? "selected" : ""}>${d} dias</option>`).join("")}
            </select>
          </label>
          <label class="field mt-3">Tempo disponível por sessão
            <select id="onb-sessionMins">
              ${[30, 45, 60, 75, 90, 120].map((m) => `<option value="${m}" ${Number(p.sessionMins || 60) === m ? "selected" : ""}>${m} min</option>`).join("")}
            </select>
          </label>
          <label class="field mt-3">Horário preferido (opcional)
            <select id="onb-preferredTime">
              ${["", "Manhã", "Almoço", "Tarde", "Noite", "Madrugada"]
                .map((v) => `<option ${(p.preferredTime || "") === v ? "selected" : ""} value="${escapeHtml(v)}">${v || "—"}</option>`).join("")}
            </select>
          </label>
        `,
        validate: () => true,
      },
      {
        title: "Equipamentos",
        subtitle: "Vamos sugerir só o que você consegue executar.",
        body: `
          <label class="field">Equipamentos disponíveis
            <input id="onb-equipment" value="${escapeHtml(p.equipment || "academia completa")}" placeholder="academia completa / halteres / peso corporal">
          </label>
          <p class="t-small t-muted mt-2">Ex.: "academia completa", "halteres em casa", "peso corporal apenas", "academia + bandas".</p>
        `,
        validate: () => true,
      },
      {
        title: "Sobre o seu corpo",
        subtitle: "Personalizamos sugestões de carga e recuperação.",
        body: `
          <div class="grid grid-2">
            <label class="field">Peso atual (kg)
              <input id="onb-weightKg" type="number" min="30" max="250" step="0.1" value="${p.weightKg || ""}" placeholder="ex.: 75">
            </label>
            <label class="field">Altura (cm)
              <input id="onb-heightCm" type="number" min="120" max="230" step="1" value="${p.heightCm || ""}" placeholder="ex.: 178">
            </label>
          </div>
          <label class="field mt-3">Idade
            <input id="onb-age" type="number" min="14" max="100" step="1" value="${p.age || ""}" placeholder="ex.: 28">
          </label>
        `,
        validate: () => true,
      },
      {
        title: "Histórico esportivo",
        subtitle: "Ajuda a calibrar volume e tipo de estímulo.",
        body: `
          <p class="t-small t-muted">Selecione tudo que se aplica (opcional):</p>
          <div class="choice-grid onb-choice-grid mt-2" data-multi-field="sports">
            ${["Musculação", "Crossfit", "Calistenia", "Corrida", "Ciclismo", "Natação", "Lutas", "Futebol", "Vôlei", "Nenhum"]
              .map((s) => {
                const selected = Array.isArray(p.sports) && p.sports.includes(s);
                return choiceButton(s, selected);
              }).join("")}
          </div>
          <label class="field mt-3">Preferências (opcional)
            <textarea id="onb-preferences" rows="2" placeholder="Gosto de treinos curtos e intensos / Prefiro evitar barra / Quero focar em glúteo...">${escapeHtml(p.preferences || "")}</textarea>
          </label>
        `,
        validate: () => true,
      },
      {
        title: "Restrições e lesões",
        subtitle: "Importante para evitar exercícios que te machuquem.",
        body: `
          <label class="field">Lesões ou dores (opcional)
            <textarea id="onb-injuries" placeholder="Ex.: dor no joelho direito, ombro estalando, lombar sensível...">${escapeHtml(p.injuries || "")}</textarea>
          </label>
          <label class="field mt-3">Limitações específicas (opcional)
            <textarea id="onb-limitations" placeholder="Ex.: não posso fazer impacto, evitar agachamento profundo...">${escapeHtml(p.limitations || "")}</textarea>
          </label>

          <aside class="onb-privacy-note mt-4">
            <p class="t-eyebrow">Sobre suas respostas</p>
            <p class="t-body t-muted mt-1">
              Tudo que você respondeu ajuda a personalizar seu plano:
              objetivo, experiência, equipamentos, restrições, histórico e tempo disponível.
              Quando a geração por IA estiver ativa, objetivo, nível, dias disponíveis, equipamentos e restrições poderão ser enviados à OpenAI para criar seu plano. Sua senha e dados de contato não são enviados. Você pode editar essas informações em Conta.
            </p>
          </aside>
        `,
        validate: () => true,
      },
    ];
  }

  function view(user) {
    const s = steps(user);
    const idx = Number(user.onboardingStep || 0);
    const cur = s[idx] || s[0];
    const pct = Math.round(((idx + 1) / s.length) * 100);
    const isLast = idx === s.length - 1;
    return `
      <main class="onb-page">
        <header class="onb-header">
          <div class="onb-progress">
            <div class="onb-progress-label">
              <span>Seu plano</span>
              <span>Etapa ${idx + 1} de ${s.length}</span>
            </div>
            <div class="onb-progress-track" role="progressbar" aria-label="Progresso do onboarding" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
              <div class="onb-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <h1 class="t-h1">${escapeHtml(cur.title)}</h1>
          <p class="t-body t-muted mt-2">${escapeHtml(cur.subtitle)}</p>
        </header>

        <section class="onb-content stack" aria-label="${escapeHtml(cur.title)}">
          ${cur.body}
        </section>

        <nav class="onb-actions mt-5" aria-label="Navegação do onboarding">
          <button class="btn ghost" id="onb-back" type="button" aria-label="Voltar para a etapa anterior" ${idx === 0 ? "disabled" : ""}>← Voltar</button>
          <button class="btn primary" id="onb-next" type="button">${isLast ? "Gerar meu plano personalizado" : "Continuar"}</button>
        </nav>
      </main>
    `;
  }

  function persistInputs(user, root) {
    user.profile = user.profile || {};
    const name = root.querySelector("#onb-name");
    const days = root.querySelector("#onb-days");
    const equipment = root.querySelector("#onb-equipment");
    const injuries = root.querySelector("#onb-injuries");
    const limitations = root.querySelector("#onb-limitations");
    const sessionMins = root.querySelector("#onb-sessionMins");
    const preferredTime = root.querySelector("#onb-preferredTime");
    const experienceTime = root.querySelector("#onb-experienceTime");
    const weightKg = root.querySelector("#onb-weightKg");
    const heightCm = root.querySelector("#onb-heightCm");
    const age = root.querySelector("#onb-age");
    const preferences = root.querySelector("#onb-preferences");
    if (name) user.name = name.value.trim();
    if (days) user.profile.days = Number(days.value);
    if (sessionMins) user.profile.sessionMins = Number(sessionMins.value);
    if (preferredTime) user.profile.preferredTime = preferredTime.value;
    if (experienceTime) user.profile.experienceTime = experienceTime.value;
    if (equipment) user.profile.equipment = equipment.value.trim();
    if (injuries) user.profile.injuries = injuries.value.trim();
    if (limitations) user.profile.limitations = limitations.value.trim();
    if (weightKg) user.profile.weightKg = Number(weightKg.value) || null;
    if (heightCm) user.profile.heightCm = Number(heightCm.value) || null;
    if (age) user.profile.age = Number(age.value) || null;
    if (preferences) user.profile.preferences = preferences.value.trim();
  }

  function bind(user, root = document) {
    user.profile = user.profile || {};
    const query = (selector) => root.querySelector(selector);
    const queryAll = (selector) => root.querySelectorAll(selector);

    // Single-select
    queryAll("[data-field]").forEach((group) => {
      group.querySelectorAll(".choice").forEach((b) => {
        b.addEventListener("click", () => {
          group.querySelectorAll(".choice").forEach((x) => x.classList.remove("selected"));
          b.classList.add("selected");
          group.querySelectorAll(".choice").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          user.profile[group.dataset.field] = b.dataset.value;
        });
      });
    });

    // Multi-select fields retain a primary value for existing plan generators.
    queryAll("[data-multi-field]").forEach((group) => {
      const field = group.dataset.multiField;
      user.profile[field] = Array.isArray(user.profile[field])
        ? user.profile[field]
        : field === "goals" && user.profile.goal ? [user.profile.goal] : [];
      group.querySelectorAll(".choice").forEach((b) => {
        b.addEventListener("click", () => {
          const val = b.dataset.value;
          const arr = user.profile[field];
          const i = arr.indexOf(val);
          if (i >= 0) arr.splice(i, 1);
          else if (field === "sports" && val === "Nenhum") {
            arr.splice(0, arr.length, val);
          } else {
            if (field === "sports") {
              const noneIndex = arr.indexOf("Nenhum");
              if (noneIndex >= 0) arr.splice(noneIndex, 1);
            }
            arr.push(val);
          }
          group.querySelectorAll(".choice").forEach((option) => {
            const selected = arr.includes(option.dataset.value);
            option.classList.toggle("selected", selected);
            option.setAttribute("aria-pressed", String(selected));
          });
          if (field === "goals") user.profile.goal = arr[0] || "";
        });
      });
    });

    query("#onb-back")?.addEventListener("click", async (event) => {
      const button = event.currentTarget;
      if (button.disabled) return;
      persistInputs(user, root);
      const previousStep = Number(user.onboardingStep || 0);
      user.onboardingStep = Math.max(0, previousStep - 1);
      button.disabled = true;
      const nextButton = query("#onb-next");
      if (nextButton) nextButton.disabled = true;
      try {
        await Forja.repository.saveUser(user);
      } catch (error) {
        user.onboardingStep = previousStep;
        toast(error.message || "Não foi possível voltar à etapa anterior.", "error");
        button.disabled = false;
        if (nextButton) nextButton.disabled = false;
      }
    });

    query("#onb-next")?.addEventListener("click", async (event) => {
      const btn = event.currentTarget;
      if (btn.disabled) return;
      persistInputs(user, root);
      const s = steps(user);
      const idx = Number(user.onboardingStep || 0);
      if (!s[idx].validate()) return toast(s[idx].validationMessage || "Preencha os campos para continuar.", "error");
      const isLast = idx >= s.length - 1;
      const previousCompleted = user.onboardingCompleted;
      btn.disabled = true;
      btn.textContent = isLast ? "Analisando suas respostas..." : "Aguarde...";
      const backButton = query("#onb-back");
      if (backButton) backButton.disabled = true;
      try {
        if (isLast) {
          const result = await Forja.repository.generateWorkoutPlanWithAI({ initial: true });
          user.activePlan = result.plan || user.activePlan;
          user.onboardingCompleted = true;
          user.onboardingStep = 0;
          await Forja.repository.saveUser(user);
          Forja.analytics?.events?.onboardingCompleted?.(user.profile);
          toast("Plano personalizado pronto. Vamos treinar!", "success");
        } else {
          user.onboardingStep = idx + 1;
          await Forja.repository.saveUser(user);
        }
      } catch (e) {
        user.onboardingStep = idx;
        user.onboardingCompleted = previousCompleted;
        toast(e.message || "Não foi possível salvar suas respostas. Tente novamente.", "error");
        btn.disabled = false;
        btn.textContent = isLast ? "Gerar meu plano personalizado" : "Continuar";
        if (backButton) backButton.disabled = idx === 0;
      }
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.onboarding = { view, bind };
})(window);
