(function attachNutritionScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;
  const catalog = global.ForjaNutritionCatalog || { source: {}, recipes: [] };
  const trainingRecipes = Array.isArray(global.ForjaTrainingNutritionRecipes)
    ? global.ForjaTrainingNutritionRecipes
    : [];
  const NUTRITION_FIELDS = ["protein", "carbohydrates", "fat", "calories"];

  function normalizedNutritionGoal(recipe) {
    if (recipe.nutritionGoal === "gain-mass" || recipe.nutritionGoal === "fat-loss") {
      return recipe.nutritionGoal;
    }
    const sourceText = [recipe.title, recipe.sourceChapter, ...(recipe.notes || [])]
      .join(" ")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase();
    if (/receitas para ganho de massa|hipercalor|ganho de massa/.test(sourceText)) {
      return "gain-mass";
    }
    if (/baixa[s]? calorias|baixo em calorias|controlar a ingestao calorica/.test(sourceText)) {
      return "fat-loss";
    }
    return null;
  }

  function normalizeRecipe(recipe) {
    const nutrition = recipe.nutrition || {};
    return {
      ...recipe,
      sourceTitle: recipe.sourceTitle || catalog.source?.title || "Receita saudável",
      sourceChapter: recipe.sourceChapter || "Receitas saudáveis",
      sourcePage: recipe.sourcePage != null && Number.isFinite(Number(recipe.sourcePage))
        ? Number(recipe.sourcePage)
        : null,
      ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
      steps: Array.isArray(recipe.steps) ? recipe.steps : [],
      notes: Array.isArray(recipe.notes) ? recipe.notes : [],
      nutritionGoal: normalizedNutritionGoal(recipe),
      nutrition: Object.fromEntries(NUTRITION_FIELDS.map((field) => [field, nutrition[field] || null])),
    };
  }

  const recipes = [...(catalog.recipes || []), ...trainingRecipes].map(normalizeRecipe);
  const MEALS = [
    { id: "all", label: "Todas" },
    { id: "cafe-da-manha", label: "Café da manhã" },
    { id: "almoco", label: "Almoço" },
    { id: "jantar", label: "Jantar" },
    { id: "lanches", label: "Lanches" },
    { id: "preparos", label: "Preparos" },
  ];
  const CATEGORIES = [
    {
      id: "pre-treino",
      title: "Pré-treino",
      description: "Opções identificadas para antes do treino.",
      icon: "↗",
    },
    {
      id: "pos-treino",
      title: "Pós-treino",
      description: "Opções identificadas para depois do treino.",
      icon: "✳",
    },
    {
      id: "dia-a-dia",
      title: "Dia a dia",
      description: "Receitas para variar refeições e lanches.",
      icon: "⌁",
    },
  ];
  const MACRO_LABELS = {
    protein: "Proteína",
    carbohydrates: "Carboidratos",
    fat: "Gorduras",
    calories: "Calorias",
  };
  let activeCategory = null;
  let activeMeal = "all";
  let activeFocus = null;
  let focusWasManuallySelected = false;
  let editingFocus = false;
  let focusUserId = null;
  let focusProfileKey = null;

  function isAdmin(user) {
    return user?.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((email) =>
        String(email).trim().toLowerCase() === String(user?.email || "").trim().toLowerCase()
      );
  }

  function isPaid(user) {
    return isAdmin(user) ||
      Boolean(user?.isExempt || Forja.store.state.quotaStatus?.isExempt) ||
      ["pro", "pro_plus"].includes(String(user?.tier || "").toLowerCase());
  }

  function focusSuggestion(user) {
    const goals = Array.isArray(user?.profile?.goals) && user.profile.goals.length
      ? user.profile.goals
      : [user?.profile?.goal].filter(Boolean);
    const normalizedGoals = goals.map((goal) => String(goal).trim().toLocaleLowerCase());
    const gain = normalizedGoals.some((goal) => goal === "hipertrofia");
    const loss = normalizedGoals.some((goal) => goal === "emagrecimento");
    return {
      goals,
      focus: gain === loss ? null : gain ? "gain-mass" : "fat-loss",
    };
  }

  function recipesFor(category, focus = activeFocus) {
    return recipes.filter((recipe) =>
      recipe.category === category && (!focus || !recipe.nutritionGoal || recipe.nutritionGoal === focus)
    );
  }

  function renderFocusAssessment(user, compact = false) {
    const suggestion = focusSuggestion(user);
    if (compact) {
      const currentLabel = activeFocus === "gain-mass" ? "Ganho de massa"
        : activeFocus === "fat-loss" ? "Perda de gordura" : "Catálogo completo";
      return `
        <section class="nutrition-focus-summary card mt-4" aria-label="Foco atual da Nutrição">
          <div>
            <p class="t-eyebrow">Seu ponto de partida</p>
            <strong>${escapeHtml(currentLabel)}</strong>
          </div>
          <div class="nutrition-focus-summary-actions">
            <button class="btn ghost compact" data-nutrition-change-focus type="button">Alterar foco</button>
            <button class="btn ghost compact" data-nutrition-all type="button">Explorar tudo</button>
          </div>
        </section>
      `;
    }
    const suggestionLabel = suggestion.focus === "gain-mass" ? "ganho de massa" : "perda de gordura";
    const profileContext = suggestion.goals.length
      ? `No seu perfil, ${suggestion.goals.length === 1 ? "o objetivo informado é" : "os objetivos informados são"} ${suggestion.goals.map(escapeHtml).join(" · ")}.`
      : "Ainda não há um objetivo de treino informado no seu perfil.";
    const suggestionContext = suggestion.focus
      ? `Como ponto de partida, sugerimos explorar receitas para ${suggestionLabel}.`
      : suggestion.goals.length
        ? "Seus objetivos não apontam para um único foco alimentar; escolha o que faz mais sentido para você."
        : "Escolha o foco que faz mais sentido para você.";
    const focuses = [
      { id: "gain-mass", label: "Ganho de massa", icon: "↗" },
      { id: "fat-loss", label: "Perda de gordura", icon: "⌁" },
      { id: "", label: "Explorar todas", icon: "✳" },
    ];

    return `
      <section class="nutrition-assessment card mt-4" aria-labelledby="nutrition-assessment-title">
        <div class="nutrition-assessment-heading">
          <span class="nutrition-assessment-mark" aria-hidden="true">✳</span>
          <div>
            <p class="t-eyebrow">Um ponto de partida para você</p>
            <h2 id="nutrition-assessment-title" class="t-h2">Qual foco combina com seu momento?</h2>
          </div>
        </div>
        <p class="t-small t-muted mt-2">${profileContext} ${suggestionContext}</p>
        <div class="nutrition-focus-options mt-3" role="group" aria-label="Escolha um foco para explorar receitas">
          ${focuses.map((focus) => {
            const selected = (activeFocus || "") === focus.id;
            const recommended = suggestion.focus === focus.id;
            return `
              <button class="nutrition-focus-option ${selected ? "is-selected" : ""}" data-nutrition-focus="${focus.id}" type="button" aria-pressed="${selected}">
                <span class="nutrition-focus-icon" aria-hidden="true">${focus.icon}</span>
                <span class="nutrition-focus-label">${focus.label}</span>
                ${recommended ? `<span class="nutrition-focus-recommended">Sugestão do perfil</span>` : ""}
              </button>
            `;
          }).join("")}
        </div>
        <p class="nutrition-assessment-disclaimer t-small mt-3">A sugestão usa apenas os objetivos informados no seu perfil. É uma forma de organizar ideias, não uma avaliação clínica nem um plano alimentar.</p>
      </section>
    `;
  }

  function renderRecipe(recipe) {
    const recipeNutrition = recipe.nutrition || {};
    const nutrition = Object.entries(recipeNutrition)
      .filter(([, value]) => value)
      .map(([key, value]) => `
        <div class="nutrition-macro">
          <strong>${escapeHtml(String(value).replace(/(kcal|g)$/i, " $1"))}</strong>
          <span>${escapeHtml(MACRO_LABELS[key] || key)}</span>
        </div>
      `).join("");
    const missingNutrition = NUTRITION_FIELDS.some((field) => !recipeNutrition[field]);
    const sourceAttribution = [
      recipe.sourceTitle || catalog.source?.title || "Material de origem",
      recipe.sourceTitle === catalog.source?.title ? catalog.source?.author : null,
    ].filter(Boolean).map(escapeHtml).join(" · ");

    return `
      <details class="nutrition-recipe-row" data-recipe-card data-recipe-title="${escapeHtml(recipe.title.toLowerCase())}">
        <summary>
          <span class="nutrition-recipe-summary">
            <strong>${escapeHtml(recipe.title)}</strong>
            <span class="t-small t-muted">${escapeHtml(recipe.sourceChapter)}</span>
          </span>
          <span class="nutrition-recipe-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div class="nutrition-recipe-content">
          <div class="nutrition-recipe-columns">
            <section>
              <h3 class="t-eyebrow">Ingredientes</h3>
              <ul class="nutrition-ingredient-list">
                ${recipe.ingredients.map((ingredient) => `<li>${escapeHtml(ingredient)}</li>`).join("")}
              </ul>
            </section>
            <section>
              <h3 class="t-eyebrow">Modo de preparo</h3>
              <div class="nutrition-step-list">
                ${recipe.steps.map((step) => `<p>${escapeHtml(step.replace(/^\d{1,2}\.\s*/, ""))}</p>`).join("")}
              </div>
            </section>
          </div>
          ${recipe.notes?.length ? `
            <section class="nutrition-recipe-notes">
              <h3 class="t-eyebrow">Observações do material</h3>
              ${recipe.notes.map((note) => `<p class="t-small t-muted mt-1">${escapeHtml(note)}</p>`).join("")}
            </section>
          ` : ""}
          ${nutrition ? `<div class="nutrition-macro-grid" aria-label="Informações nutricionais">${nutrition}</div>` : ""}
          ${missingNutrition ? `<p class="nutrition-missing-data t-small mt-3">Informações nutricionais não fornecidas integralmente no material original; nenhum valor foi estimado aqui.</p>` : ""}
          <p class="t-small t-muted mt-3">${recipe.sourcePage ? `Receita · página ${recipe.sourcePage}` : "Receita"} · ${sourceAttribution}</p>
        </div>
      </details>
    `;
  }

  function viewCategory() {
    const category = CATEGORIES.find((item) => item.id === activeCategory);
    if (!category) return null;
    const categoryRecipes = recipesFor(category.id);
    const visibleRecipes = categoryRecipes.filter((recipe) => activeMeal === "all" || recipe.meal === activeMeal);

    return `
      <div class="row-between nutrition-category-heading">
        <div>
          <p class="t-eyebrow">Receitas saudáveis</p>
          <h2 class="t-h2">${escapeHtml(category.title)}</h2>
          <p class="t-small t-muted mt-1">${escapeHtml(category.description)}</p>
        </div>
        <button class="btn ghost compact" data-nutrition-back type="button">← Categorias</button>
      </div>
      ${category.id === "dia-a-dia" ? `
        <div class="nutrition-meal-filters mt-3" role="group" aria-label="Filtrar receitas por refeição">
          ${MEALS.map((meal) => `
            <button class="nutrition-meal-filter ${activeMeal === meal.id ? "is-active" : ""}" data-nutrition-meal="${meal.id}" type="button" aria-pressed="${activeMeal === meal.id}">${escapeHtml(meal.label)}</button>
          `).join("")}
        </div>
      ` : ""}
      <div class="nutrition-results-bar mt-3">
        <p class="t-small t-muted"><strong>${visibleRecipes.length}</strong> ${visibleRecipes.length === 1 ? "receita" : "receitas"}</p>
        <label class="nutrition-search">
          <span class="sr-only">Buscar receitas</span>
          <input type="search" data-recipe-search placeholder="Buscar nesta categoria" autocomplete="off">
        </label>
      </div>
      <section class="nutrition-recipe-list mt-3" aria-label="${escapeHtml(category.title)}">
        ${visibleRecipes.length
          ? visibleRecipes.map(renderRecipe).join("")
          : `<p class="nutrition-empty-results t-small t-muted">Ainda não há receitas nesta categoria.</p>`}
      </section>
      <p class="t-small t-muted mt-4">As informações e valores nutricionais foram transcritos do material de origem quando disponíveis. Eles não substituem orientação individual de um profissional de nutrição.</p>
    `;
  }

  function view(user) {
    const userId = user?.id || user?.email || null;
    const suggestion = focusSuggestion(user);
    const profileKey = JSON.stringify(suggestion.goals);
    if (focusUserId !== userId) {
      focusUserId = userId;
      focusProfileKey = profileKey;
      const savedFocus = user?.profile?.nutritionFocus;
      activeFocus = savedFocus === "gain-mass" || savedFocus === "fat-loss" ? savedFocus
        : savedFocus === "all" || user?.profile?.nutritionSetupCompleted ? null : suggestion.focus;
      focusWasManuallySelected = Boolean(user?.profile?.nutritionSetupCompleted);
      editingFocus = false;
      activeCategory = null;
      activeMeal = "all";
    } else if (focusProfileKey !== profileKey) {
      if (!focusWasManuallySelected) activeFocus = suggestion.focus;
      focusProfileKey = profileKey;
    }
    const admin = isAdmin(user);
    const paid = isPaid(user);
    const categoryPage = paid ? viewCategory() : null;
    if (categoryPage) {
      return `
        <div class="page page-nutrition">
          <p class="t-eyebrow">Bem-estar</p>
          <h1 class="t-h1">Nutrição</h1>
          ${user?.profile?.nutritionSetupCompleted && !editingFocus
            ? renderFocusAssessment(user, true)
            : renderFocusAssessment(user)}
          <section class="card nutrition-catalog-panel mt-4">${categoryPage}</section>
          <section class="nutrition-source-note mt-4">
            <p class="t-small">As calorias e os macronutrientes são estimativas do material de origem; as receitas não substituem orientação individual de um profissional de nutrição.</p>
          </section>
        </div>
      `;
    }

    return `
      <div class="page page-nutrition">
        <p class="t-eyebrow">Bem-estar</p>
        <h1 class="t-h1">Nutrição</h1>
        <p class="t-body t-muted mt-2">Ideias práticas para acompanhar sua evolução dentro e fora do treino.</p>

        <section class="nutrition-hero card mt-4">
          <span class="nutrition-orbit" aria-hidden="true">✳</span>
          <p class="t-eyebrow">${admin ? "ÁREA ADMINISTRATIVA" : paid ? "ÁREA DO ASSINANTE" : "UM PASSO ALÉM DO TREINO"}</p>
          <h2 class="t-h2">${admin ? "Acesso completo para sua conta ADMIN." : paid ? "Receitas para acompanhar sua rotina." : "Sua próxima evolução também começa à mesa."}</h2>
          <p class="t-body t-muted mt-2">${admin
            ? "A área está incluída no acesso administrativo, sem cobrança."
            : paid
              ? `${recipes.length} receitas organizadas para você explorar.`
              : "Conheça os benefícios que acompanham os planos pagos e descubra novas formas de apoiar sua rotina."}</p>
          ${admin ? `<span class="pill brand mt-3">ADMIN · acesso sem cobrança</span>` : ""}
          ${!paid ? `<button class="btn primary mt-4" data-nutrition-plans type="button">Conhecer benefícios</button>` : ""}
        </section>

        ${user?.profile?.nutritionSetupCompleted && !editingFocus
          ? renderFocusAssessment(user, true)
          : renderFocusAssessment(user)}

        <div class="row-between mt-5">
          <div>
            <p class="t-eyebrow">Inspiração para sua rotina</p>
            <h2 class="t-h2">Receitas saudáveis</h2>
          </div>
          <span class="pill ${paid ? "good" : ""}">${paid ? `${recipes.length} receitas` : "Prévia"}</span>
        </div>

        <section class="nutrition-grid mt-3" aria-label="Categorias de receitas">
          ${CATEGORIES.map((category) => {
            const count = recipesFor(category.id).length;
            return `
              <button class="card nutrition-category-card ${paid ? "" : "is-locked"}" data-nutrition-category="${category.id}" type="button" aria-label="${paid ? `Abrir ${category.title}, ${count} receitas` : `Ver planos para acessar ${category.title}`}">
                <span class="nutrition-category-art" aria-hidden="true"><span>${category.icon}</span></span>
                <span class="nutrition-category-info">
                  <span class="t-eyebrow">${escapeHtml(category.title)}</span>
                  <strong>${escapeHtml(category.description)}</strong>
                  <span class="t-small t-muted">${paid ? `${count} ${count === 1 ? "receita" : "receitas"}` : "Conteúdo dos planos elegíveis"}</span>
                </span>
                <span class="nutrition-category-arrow" aria-hidden="true">→</span>
              </button>
            `;
          }).join("")}
        </section>

        ${!paid ? `
          <div class="nutrition-lock-note mt-4" role="note">
            <span aria-hidden="true">✦</span>
            <p class="t-small">A coleção completa acompanha os planos elegíveis. Escolha um plano para conhecer os benefícios.</p>
            <button class="btn ghost compact" data-nutrition-plans type="button">Ver planos</button>
          </div>
        ` : `
          <section class="nutrition-source-note mt-4">
            <p class="t-small">A coleção reúne ${recipes.length} receitas de dois materiais. Calorias e macronutrientes são estimativas; o foco escolhido organiza sugestões e não substitui orientação individual.</p>
          </section>
        `}
      </div>
    `;
  }

  function bind(user, root = document) {
    const paid = isPaid(user);
    const render = () => {
      root.innerHTML = view(user);
      bind(user, root);
    };

    root.querySelectorAll("[data-nutrition-plans]").forEach((button) => {
      button.addEventListener("click", () => Forja.router.go("billing"));
    });
    root.querySelector("[data-nutrition-change-focus]")?.addEventListener("click", () => {
      editingFocus = true;
      render();
    });
    root.querySelector("[data-nutrition-all]")?.addEventListener("click", async (event) => {
      await saveFocus(user, null, root, render, event.currentTarget);
    });
    root.querySelectorAll("[data-nutrition-focus]").forEach((button) => {
      button.addEventListener("click", async () => {
        await saveFocus(user, button.dataset.nutritionFocus || null, root, render, button);
      });
    });
    root.querySelectorAll("[data-nutrition-category]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!paid) {
          Forja.router.go("billing");
          return;
        }
        activeCategory = button.dataset.nutritionCategory;
        activeMeal = "all";
        render();
      });
    });
    root.querySelector("[data-nutrition-back]")?.addEventListener("click", () => {
      activeCategory = null;
      activeMeal = "all";
      render();
    });
    root.querySelectorAll("[data-nutrition-meal]").forEach((button) => {
      button.addEventListener("click", () => {
        activeMeal = button.dataset.nutritionMeal;
        render();
      });
    });
    root.querySelector("[data-recipe-search]")?.addEventListener("input", (event) => {
      const query = event.currentTarget.value.trim().toLocaleLowerCase();
      root.querySelectorAll("[data-recipe-card]").forEach((card) => {
        card.hidden = !card.dataset.recipeTitle.includes(query);
      });
    });
  }

  async function saveFocus(user, focus, root, render, button) {
    const previousFocus = activeFocus;
    const wasComplete = Boolean(user?.profile?.nutritionSetupCompleted);
    const previousSavedFocus = user?.profile?.nutritionFocus;
    activeFocus = focus;
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    }
    try {
      user.profile = user.profile || {};
      user.profile.nutritionFocus = focus || "all";
      user.profile.nutritionSetupCompleted = true;
      await Forja.repository.saveUser(user);
      focusWasManuallySelected = true;
      editingFocus = false;
      render();
    } catch (error) {
      activeFocus = previousFocus;
      if (user.profile) user.profile.nutritionFocus = previousSavedFocus;
      user.profile.nutritionSetupCompleted = wasComplete;
      Forja.utils.toast(error.message || "Não foi possível salvar seu foco alimentar.", "error");
      root.querySelectorAll("[data-nutrition-focus], [data-nutrition-all]").forEach((item) => {
        item.disabled = false;
        item.removeAttribute("aria-busy");
      });
    }
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.nutrition = { view, bind };
})(window);
