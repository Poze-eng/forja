(function attachMuscleAvatar(global) {
  const Forja = global.Forja || (global.Forja = {});
  const escapeHtml = Forja.utils.escapeHtml;

  const TARGETS = [
    { key: "chest", label: "Peito", names: ["chest", "pectoralis", "pecs"] },
    { key: "shoulders", label: "Ombros", names: ["shoulder", "shoulders", "deltoid", "deltoids"] },
    { key: "biceps", label: "Bíceps", names: ["biceps", "brachialis"] },
    { key: "triceps", label: "Tríceps", names: ["triceps"] },
    { key: "forearms", label: "Antebraços", names: ["forearm", "forearms", "brachioradialis"] },
    { key: "traps", label: "Trapézio", names: ["trapezius", "traps"] },
    { key: "lats", label: "Dorsais", names: ["lats", "latissimus"] },
    { key: "rhomboids", label: "Romboides", names: ["rhomboid", "rhomboids"] },
    { key: "lower_back", label: "Lombar", names: ["lower back", "lumbar", "erector spinae"] },
    { key: "abs", label: "Abdômen", names: ["abs", "rectus abdominis"] },
    { key: "obliques", label: "Oblíquos", names: ["oblique", "obliques", "obliquus"] },
    { key: "serratus", label: "Serrátil anterior", names: ["serratus anterior"] },
    { key: "glutes", label: "Glúteos", names: ["glute", "glutes"] },
    { key: "quads", label: "Quadríceps", names: ["quad", "quads", "quadriceps"] },
    { key: "hamstrings", label: "Posteriores de coxa", names: ["hamstring", "hamstrings"] },
    { key: "adductors", label: "Adutores", names: ["adductor", "adductors"] },
    { key: "abductors", label: "Abdutores", names: ["abductor", "abductors"] },
    { key: "calves", label: "Panturrilhas", names: ["calf", "calves", "soleus", "gastrocnemius"] },
  ];

  const SILHOUETTE = `
    <circle cx="120" cy="22" r="15" />
    <path d="M108 39 L132 39 L137 53 C157 54 174 62 181 79 L191 130 C193 141 187 149 179 151 L169 111 L168 164 C166 177 156 185 143 188 L143 210 L153 242 L148 288 L144 340 L128 340 L126 291 L120 260 L114 291 L112 340 L96 340 L92 288 L87 242 L97 210 L97 188 C84 185 74 177 72 164 L71 111 L61 151 C53 149 47 141 49 130 L59 79 C66 62 83 54 103 53 Z" />
  `;

  const REGIONS = {
    front: {
      shoulders: [
        "M103 55 C91 50 79 54 71 64 L76 80 C85 73 95 73 105 81 Z",
        "M137 55 C149 50 161 54 169 64 L164 80 C155 73 145 73 135 81 Z",
      ],
      chest: [
        "M104 79 C94 74 82 76 76 85 C78 99 87 108 105 111 L116 93 Z",
        "M136 79 C146 74 158 76 164 85 C162 99 153 108 135 111 L124 93 Z",
      ],
      biceps: [
        "M72 82 C65 84 62 93 61 105 L64 119 C70 115 74 103 77 91 Z",
        "M168 82 C175 84 178 93 179 105 L176 119 C170 115 166 103 163 91 Z",
      ],
      triceps: [
        "M60 99 L66 101 L64 119 L59 132 L55 128 Z",
        "M180 99 L174 101 L176 119 L181 132 L185 128 Z",
      ],
      forearms: [
        "M63 120 C68 117 73 118 77 122 L68 146 C65 153 59 154 55 149 Z",
        "M177 120 C172 117 167 118 163 122 L172 146 C175 153 181 154 185 149 Z",
      ],
      abs: [
        "M105 113 L119 114 L119 128 L105 128 Z",
        "M121 114 L135 113 L135 128 L121 128 Z",
        "M105 131 L119 131 L119 145 L105 145 Z",
        "M121 131 L135 131 L135 145 L121 145 Z",
        "M105 148 L119 148 L119 163 L105 163 Z",
        "M121 148 L135 148 L135 163 L121 163 Z",
      ],
      obliques: [
        "M91 112 L102 116 L101 163 L88 158 C85 143 87 126 91 112 Z",
        "M149 112 L138 116 L139 163 L152 158 C155 143 153 126 149 112 Z",
      ],
      serratus: [
        "M82 103 L91 109 L88 126 L80 120 Z",
        "M158 103 L149 109 L152 126 L160 120 Z",
      ],
      quads: [
        "M98 185 C106 181 115 185 118 196 L114 239 L101 248 L95 219 Z",
        "M142 185 C134 181 125 185 122 196 L126 239 L139 248 L145 219 Z",
      ],
      abductors: [
        "M91 166 C96 163 102 164 107 168 L101 188 L94 195 L88 185 Z",
        "M149 166 C144 163 138 164 133 168 L139 188 L146 195 L152 185 Z",
      ],
      adductors: [
        "M117 189 L119 244 L108 253 L102 240 L108 204 Z",
        "M123 189 L121 244 L132 253 L138 240 L132 204 Z",
      ],
      calves: [
        "M96 247 L111 250 L109 287 L103 315 L94 312 L91 282 Z",
        "M144 247 L129 250 L131 287 L137 315 L146 312 L149 282 Z",
      ],
    },
    back: {
      shoulders: [
        "M103 55 C91 50 79 54 71 64 L76 80 C85 73 95 73 105 81 Z",
        "M137 55 C149 50 161 54 169 64 L164 80 C155 73 145 73 135 81 Z",
      ],
      triceps: [
        "M72 82 C65 84 62 93 61 105 L64 122 C70 117 74 103 77 91 Z",
        "M168 82 C175 84 178 93 179 105 L176 122 C170 117 166 103 163 91 Z",
      ],
      forearms: [
        "M63 120 C68 117 73 118 77 122 L68 146 C65 153 59 154 55 149 Z",
        "M177 120 C172 117 167 118 163 122 L172 146 C175 153 181 154 185 149 Z",
      ],
      traps: ["M108 49 L132 49 L151 64 L143 91 L120 104 L97 91 L89 64 Z"],
      rhomboids: [
        "M111 91 L119 103 L116 126 L102 115 L101 103 Z",
        "M129 91 L121 103 L124 126 L138 115 L139 103 Z",
      ],
      lats: [
        "M98 88 L117 101 L116 157 L101 169 L88 151 L86 111 Z",
        "M142 88 L123 101 L124 157 L139 169 L152 151 L154 111 Z",
      ],
      lower_back: ["M117 105 L123 105 L130 163 L120 174 L110 163 Z"],
      glutes: [
        "M98 169 L118 165 L118 202 C111 210 101 207 94 198 Z",
        "M142 169 L122 165 L122 202 C129 210 139 207 146 198 Z",
      ],
      abductors: [
        "M91 166 C97 162 104 164 109 170 L103 190 L96 195 L88 183 Z",
        "M149 166 C143 162 136 164 131 170 L137 190 L144 195 L152 183 Z",
      ],
      hamstrings: [
        "M97 204 L117 207 L113 250 L101 260 L94 237 Z",
        "M143 204 L123 207 L127 250 L139 260 L146 237 Z",
      ],
      adductors: [
        "M118 207 L120 252 L113 261 L108 252 L113 222 Z",
        "M122 207 L120 252 L127 261 L132 252 L127 222 Z",
      ],
      calves: [
        "M98 263 L112 258 L109 291 L103 315 L94 312 L91 282 Z",
        "M142 263 L128 258 L131 291 L137 315 L146 312 L149 282 Z",
      ],
    },
  };

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function targetForSourceName(name) {
    const source = normalize(name);
    return TARGETS.find((target) => target.names.some((alias) => {
      const normalizedAlias = normalize(alias);
      return source === normalizedAlias || source.startsWith(`${normalizedAlias} `);
    }))?.key || null;
  }

  function uniqueRegions(names) {
    return [...new Set((Array.isArray(names) ? names : []).map(targetForSourceName).filter(Boolean))];
  }

  function musclesForExercise(exercise = {}) {
    return {
      primary: uniqueRegions(exercise.primaryMuscles || exercise.muscles),
      secondary: uniqueRegions(exercise.secondaryMuscles),
    };
  }

  function matchesTarget(exercise, key) {
    const muscles = musclesForExercise(exercise);
    return muscles.primary.includes(key) || muscles.secondary.includes(key);
  }

  function render(exercise = {}, options = {}) {
    const view = options.view === "back" ? "back" : "front";
    const interactive = !!options.interactive;
    const selected = [...new Set((options.selected || []).filter((key) => TARGETS.some((target) => target.key === key)))];
    const exerciseMuscles = musclesForExercise(exercise);
    const primary = interactive ? selected.slice(0, 1) : exerciseMuscles.primary;
    const secondary = interactive ? selected.slice(1) : exerciseMuscles.secondary;
    const viewLabel = view === "front" ? "frontal" : "posterior";
    const sourceLabel = options.label || `Mapa muscular, vista ${viewLabel}`;
    const primaryLabels = primary.map((key) => TARGETS.find((target) => target.key === key)?.label).filter(Boolean);
    const secondaryLabels = secondary.map((key) => TARGETS.find((target) => target.key === key)?.label).filter(Boolean);
    const details = primaryLabels.length || secondaryLabels.length
      ? `Principal: ${primaryLabels.join(", ") || "nenhum"}. Auxiliares: ${secondaryLabels.join(", ") || "nenhum"}.`
      : "Sem classificação muscular na fonte.";
    const ariaLabel = `${sourceLabel}. ${details}`;
    const regions = Object.entries(REGIONS[view]).map(([key, paths]) => {
      const target = TARGETS.find((item) => item.key === key);
      const isPrimary = primary.includes(key);
      const isSecondary = secondary.includes(key);
      const isSelected = isPrimary || isSecondary;
      const classes = ["muscle-avatar-region", isPrimary && "is-primary", isSecondary && "is-secondary", interactive && isSelected && "is-selected"].filter(Boolean).join(" ");
      const ariaRegion = `${target.label}${isPrimary ? ", foco principal" : isSecondary ? ", auxiliar" : ""}`;
      const attributes = interactive
        ? `role="button" tabindex="0" aria-pressed="${isSelected}" aria-label="${escapeHtml(ariaRegion)}"`
        : "aria-hidden=\"true\"";
      return `<g class="${classes}" data-muscle-region="${key}" ${attributes}>${paths.map((path) => `<path d="${path}"/>`).join("")}</g>`;
    }).join("");

    return `
      <svg class="forja-muscle-avatar ${interactive ? "is-interactive" : ""}" viewBox="0 0 240 360" preserveAspectRatio="xMidYMid meet" role="${interactive ? "group" : "img"}" aria-label="${escapeHtml(ariaLabel)}" data-muscle-view="${view}">
        <title>${escapeHtml(ariaLabel)}</title>
        <g class="muscle-avatar-silhouette" aria-hidden="true">${SILHOUETTE}</g>
        ${regions}
      </svg>
    `;
  }

  function legend(exercise = {}, options = {}) {
    const selected = options.interactive ? options.selected || [] : null;
    const muscles = musclesForExercise(exercise);
    const primary = selected ? selected.slice(0, 1) : muscles.primary;
    const secondary = selected ? selected.slice(1) : muscles.secondary;
    if (!selected && !primary.length && !secondary.length) {
      return `<div class="muscle-map-legend"><span class="is-unclassified">Sem classificação muscular na fonte</span></div>`;
    }
    return `
      <div class="muscle-map-legend" aria-label="Legenda muscular">
        <span><i class="primary"></i>${selected ? "Foco" : "Primários"}</span>
        <span><i class="secondary"></i>${selected ? "Complementares" : "Auxiliares"}</span>
        <span><i class="neutral"></i>Não envolvidos</span>
      </div>
    `;
  }

  Forja.muscleAvatar = {
    targets: TARGETS.map(({ key, label }) => ({ key, label })),
    musclesForExercise,
    matchesTarget,
    render,
    legend,
  };
})(window);