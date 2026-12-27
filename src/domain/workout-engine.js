(function attachWorkoutEngine(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { id } = Forja.utils;

  const baseExercises = [
    { name: "Agachamento livre", aliases: ["Slow Squat", "Bodyweight Squat HD"], group: "Pernas", equipment: "Barra", level: "Intermediário", instructions: "Desça com controle, mantenha o tronco firme e suba empurrando o chão." },
    { name: "Supino reto", aliases: ["Chest Press", "Incline Bench Press - MP"], muscleSourceId: 73, group: "Peito", equipment: "Barra", level: "Intermediário", instructions: "Escápulas encaixadas, pés firmes e barra controlada até a linha do peito." },
    { name: "Remada curvada", aliases: ["Bent Over Rowing Reverse", "Long-Pulley (low Row)"], group: "Costas", equipment: "Barra", level: "Intermediário", instructions: "Coluna neutra, abdômen firme e puxada até a linha do umbigo." },
    { name: "Puxada alta", aliases: ["Lat Pulldown - Cross Body Single Arm", "Modified pulldown"], group: "Costas", equipment: "Máquina", level: "Iniciante", instructions: "Inicie pela escápula e puxe com os cotovelos, sem jogar o tronco para trás." },
    { name: "Desenvolvimento", aliases: ["Overhead Press", "Single-arm dumbbell shoulder press"], muscleSourceId: 567, group: "Ombros", equipment: "Halteres", level: "Intermediário", instructions: "Glúteos e abdômen ativos, cotovelos alinhados e subida sem compensar a lombar." },
    { name: "Leg press", aliases: ["Leg Press", "Hack Squats"], group: "Pernas", equipment: "Máquina", level: "Iniciante", instructions: "Pés firmes na plataforma, lombar apoiada e joelhos acompanhando a ponta dos pés." },
    { name: "Rosca direta", aliases: ["Biceps Curls With Barbell", "Straight Bar Cable Curls"], group: "Braços", equipment: "Barra", level: "Iniciante", instructions: "Cotovelos fixos próximos ao tronco e subida sem balanço do quadril." },
    { name: "Tríceps na polia", aliases: ["Tricep Pushdown on Cable", "Triceps Pushdown"], group: "Braços", equipment: "Polia", level: "Iniciante", instructions: "Mantenha os cotovelos encaixados ao lado do corpo e finalize a extensão completa." },
    { name: "Prancha", aliases: ["Front Plank", "Plank Shoulder Taps"], group: "Core", equipment: "Peso corporal", level: "Iniciante", instructions: "Alinhe costelas, quadril e ombros, respirando sem perder a rigidez do centro." },
    { name: "Levantamento romeno", aliases: ["Dumbbell Romanian Deadlift", "Dumbbell Deadlift"], group: "Pernas", equipment: "Halteres", level: "Intermediário", instructions: "Quadril vai para trás, coluna neutra e halteres próximos da perna durante toda a descida." },
    { name: "Elevação lateral", aliases: ["Cable Lateral Raises (Single Arm)", "Schoulder Raise (Dumbbell)"], group: "Ombros", equipment: "Halteres", level: "Iniciante", instructions: "Suba com cotovelos levemente flexionados e controle a volta sem jogar o tronco." },
    { name: "Face pull", aliases: ["Face Pulls"], muscleSourceId: 222, group: "Ombros", equipment: "Polia", level: "Iniciante", instructions: "Puxe na direção do rosto, abrindo os cotovelos e mantendo o peito alto." },
    { name: "Afundo", aliases: ["Dumbbell Rear Lunge", "Bodyweight lunge HD"], group: "Pernas", equipment: "Halteres", level: "Iniciante", instructions: "Dê um passo para trás, desça em linha reta e mantenha o joelho da frente estável." },
    { name: "Hip thrust", aliases: ["Barbell Hip Thrust", "Dumbbell Hip Thrust"], group: "Pernas", equipment: "Barra", level: "Intermediário", instructions: "Queixo levemente recolhido, pés firmes e contração máxima de glúteos no topo." },
    { name: "Crucifixo no cabo", aliases: ["Cable Fly", "Machine chest fly"], group: "Peito", equipment: "Polia", level: "Intermediário", instructions: "Peito aberto, ombros para baixo e trajetória em arco sem perder tensão." },
    { name: "Panturrilha em pé", aliases: ["Double Leg Calf Raise"], muscleSourceId: 622, group: "Panturrilhas", equipment: "Máquina", level: "Iniciante", instructions: "Suba no máximo da ponta do pé e desça controlando o alongamento." },
    { name: "Remada unilateral", aliases: ["Single arm row", "Unilateral Cable row"], group: "Costas", equipment: "Halteres", level: "Iniciante", instructions: "Apoie bem o tronco, estabilize a cintura escapular e puxe o cotovelo para trás." },
    { name: "Flexão de braço", aliases: ["Close-grip Press-ups"], group: "Peito", equipment: "Peso corporal", level: "Iniciante", instructions: "Corpo em linha reta, mãos firmes no chão e peito descendo em bloco." },
    { name: "Abdominal crunch", aliases: ["Crunches HD", "Weighted Crunch"], group: "Core", equipment: "Peso corporal", level: "Iniciante", instructions: "Feche as costelas em direção ao quadril sem puxar o pescoço." },
    { name: "Rosca martelo", aliases: ["Hammer Curls"], group: "Braços", equipment: "Halteres", level: "Iniciante", instructions: "Pegada neutra, cotovelos imóveis e fase excêntrica lenta." },
  ];

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function mediaForExercise(name, aliases = []) {
    // P6 — prioridade 1: mapa LOCAL (public/exercises/)
    const localMap = global.Forja?.exerciseMediaMap || {};
    const candidates = [name, ...aliases].map(normalize);
    for (const c of candidates) {
      if (localMap[c]) {
        return {
          name,
          imageUrl: localMap[c].imageUrl || null,
          videoUrl: localMap[c].videoUrl || null,
          source: "local",
          license: "propria",
        };
      }
    }
    // P6 — prioridade 2 (fallback): catálogo wger CC
    const catalog = global.Forja?.wgerCatalog || [];
    return catalog.find((item) => {
      const itemNames = [item.name, ...(item.aliases || [])].map(normalize);
      return candidates.some((candidate) => itemNames.includes(candidate));
    }) || null;
  }

  function muscleSourceForExercise(exercise) {
    const catalog = global.Forja?.wgerCatalog || [];
    if (exercise.muscleSourceId) {
      return catalog.find((item) => item.id === exercise.muscleSourceId) || null;
    }
    const candidates = [exercise.name, ...(exercise.aliases || [])].map(normalize);
    return catalog.find((item) => {
      const itemNames = [item.name, ...(item.aliases || [])].map(normalize);
      return candidates.some((candidate) => itemNames.includes(candidate));
    }) || null;
  }

  function enrichExercise(exercise) {
    const media = mediaForExercise(exercise.name, exercise.aliases);
    const muscleSource = muscleSourceForExercise(exercise);
    return {
      ...exercise,
      primaryMuscles: exercise.primaryMuscles || exercise.muscles || muscleSource?.muscles || [],
      secondaryMuscles: exercise.secondaryMuscles || muscleSource?.secondaryMuscles || [],
      media: media
        ? {
            imageUrl: media.imageUrl || null,
            videoUrl: media.videoUrl || null,
            license: media.license,
            source: media.source,
          }
        : null,
    };
  }

  function makeExercise(definition, sets, reps, rest, notes = "") {
    const exercise = typeof definition === "string"
      ? exerciseLibrary.find((item) => item.name === definition) || { name: definition, group: "Outros", equipment: "Livre", level: "Base", instructions: "Sem instruções ainda.", aliases: [] }
      : definition;

    return {
      id: id("exercise"),
      name: exercise.name,
      group: exercise.group,
      equipment: exercise.equipment,
      level: exercise.level,
      instructions: exercise.instructions,
      aliases: exercise.aliases || [],
      primaryMuscles: exercise.primaryMuscles || exercise.muscles || [],
      secondaryMuscles: exercise.secondaryMuscles || [],
      media: exercise.media || null,
      sets,
      reps,
      rest,
      notes,
      logged: [],
      lastWeight: 20,
      lastReps: Number(String(reps).split("-")[0]) || 10,
    };
  }

  const exerciseLibrary = baseExercises.map(enrichExercise);

  function searchExercises(query = "") {
    const catalog = [...exerciseLibrary, ...(global.Forja?.wgerCatalog || [])];
    const seen = new Set();
    const merged = catalog.filter((item) => {
      const key = normalize(item.name);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const term = normalize(query);
    if (!term) return merged;
    return merged.filter((item) => {
      const text = [item.name, item.group, item.equipment, item.instructions, ...(item.aliases || [])].join(" ");
      return normalize(text).includes(term);
    });
  }

  function exerciseByName(name) {
    return searchExercises(name).find((item) => normalize(item.name) === normalize(name) || (item.aliases || []).some((alias) => normalize(alias) === normalize(name))) || null;
  }

  function equipmentAllows(profileEquipment, exercise) {
    const equipment = normalize(profileEquipment || "academia completa");
    if (!equipment || equipment.includes("academia completa")) return true;
    const target = normalize(exercise.equipment);
    if (equipment.includes("peso corporal")) return target.includes("peso corporal");
    if (equipment.includes("halter") && (target.includes("halter") || target.includes("peso corporal"))) return true;
    if (equipment.includes("barra") && (target.includes("barra") || target.includes("peso corporal"))) return true;
    if (equipment.includes("polia") && (target.includes("polia") || target.includes("peso corporal"))) return true;
    if (equipment.includes("maquina") && (target.includes("maquina") || target.includes("máquina") || target.includes("peso corporal"))) return true;
    return true;
  }

  function choose(name, fallbackName) {
    return exerciseByName(name) || exerciseByName(fallbackName) || exerciseLibrary.find((item) => item.name === name) || exerciseLibrary[0];
  }

  function buildTemplates(profile) {
    const goal = normalize(profile.goal || "hipertrofia");
    const level = normalize(profile.level || "iniciante");
    const intro = level.includes("voltando") || level.includes("iniciante");
    const strengthBias = goal.includes("forca") || goal.includes("força");
    const conditioningBias = goal.includes("condicionamento") || goal.includes("emagrecimento");

    const pushReps = strengthBias ? "5-8" : conditioningBias ? "10-15" : "8-12";
    const pullReps = strengthBias ? "5-8" : conditioningBias ? "10-15" : "8-12";
    const legReps = strengthBias ? "5-8" : conditioningBias ? "10-15" : "8-12";
    const baseSets = strengthBias ? 4 : intro ? 3 : 4;

    const templates = [
      {
        name: "Treino A — Empurrar",
        focus: ["Peito", "Ombros", "Braços"],
        exercises: [
          makeExercise(choose("Supino reto", "Chest Press"), baseSets, pushReps, 90),
          makeExercise(choose("Desenvolvimento", "Overhead Press"), baseSets, pushReps, 90),
          makeExercise(choose("Crucifixo no cabo", "Cable Fly"), intro ? 2 : 3, conditioningBias ? "12-15" : "10-15", 60),
          makeExercise(choose("Tríceps na polia", "Tricep Pushdown on Cable"), 3, conditioningBias ? "12-15" : "10-12", 60),
        ],
      },
      {
        name: "Treino B — Puxar",
        focus: ["Costas", "Braços", "Postura"],
        exercises: [
          makeExercise(choose("Puxada alta", "Modified pulldown"), baseSets, pullReps, 90),
          makeExercise(choose("Remada curvada", "Bent Over Rowing Reverse"), baseSets, pullReps, 90),
          makeExercise(choose("Remada unilateral", "Single arm row"), 3, conditioningBias ? "10-15" : "8-12", 75),
          makeExercise(choose("Rosca direta", "Biceps Curls With Barbell"), 3, conditioningBias ? "12-15" : "10-12", 60),
          makeExercise(choose("Face pull", "Face Pulls"), 2, "12-15", 45),
        ],
      },
      {
        name: "Treino C — Pernas",
        focus: ["Quadríceps", "Posterior", "Core"],
        exercises: [
          makeExercise(choose("Agachamento livre", "Slow Squat"), baseSets, legReps, 120),
          makeExercise(choose("Leg press", "Hack Squats"), baseSets, conditioningBias ? "12-15" : "10-12", 90),
          makeExercise(choose("Levantamento romeno", "Dumbbell Romanian Deadlift"), 3, strengthBias ? "6-8" : "8-12", 90),
          makeExercise(choose("Afundo", "Dumbbell Rear Lunge"), 3, conditioningBias ? "10-14" : "8-10", 75),
          makeExercise(choose("Prancha", "Front Plank"), 3, "30-45s", 45),
        ],
      },
      {
        name: "Treino D — Glúteos e posterior",
        focus: ["Glúteos", "Posterior", "Panturrilhas"],
        exercises: [
          makeExercise(choose("Hip thrust", "Barbell Hip Thrust"), 4, strengthBias ? "6-8" : "8-12", 90),
          makeExercise(choose("Levantamento romeno", "Dumbbell Romanian Deadlift"), 3, "8-10", 90),
          makeExercise(choose("Afundo", "Bodyweight lunge HD"), 3, "10-12", 75),
          makeExercise(choose("Panturrilha em pé", "Double Leg Calf Raise"), 4, "12-20", 45),
          makeExercise(choose("Abdominal crunch", "Crunches HD"), 3, "12-20", 45),
        ],
      },
      {
        name: "Treino E — Full body",
        focus: ["Corpo inteiro", "Base atlética"],
        exercises: [
          makeExercise(choose("Agachamento livre", "Slow Squat"), 3, intro ? "8-10" : "6-8", 105),
          makeExercise(choose("Supino reto", "Chest Press"), 3, intro ? "8-10" : "6-8", 90),
          makeExercise(choose("Puxada alta", "Modified pulldown"), 3, "8-12", 90),
          makeExercise(choose("Hip thrust", "Barbell Hip Thrust"), 3, "8-12", 75),
          makeExercise(choose("Prancha", "Front Plank"), 3, "30-45s", 45),
        ],
      },
    ];

    return templates.map((template) => ({
      ...template,
      exercises: template.exercises.filter((exercise) => equipmentAllows(profile.equipment, exercise)).slice(0, intro ? 4 : 5),
    }));
  }

  function selectedSplit(days) {
    if (days <= 2) return [4, 4];
    if (days === 3) return [0, 1, 2];
    if (days === 4) return [0, 1, 2, 3];
    return [0, 1, 2, 3, 4, 1].slice(0, Math.min(days, 6));
  }

  function coachNotes(profile, goal) {
    const equipment = profile.equipment || "academia completa";
    const level = profile.level || "Iniciante";
    return [
      `Objetivo principal: ${goal}.`,
      `Estrutura escolhida para ${profile.days || 3} dias/semana.`,
      `Equipamentos informados: ${equipment}.`,
      `Nível atual: ${level}. Prioridade em técnica, progressão e aderência.`,
      profile.injuries ? `Observação de cuidado: ${profile.injuries}.` : "Sem restrições críticas registradas.",
    ];
  }

  function generatePlan(profile = {}, options = {}) {
    const days = Math.min(Math.max(Number(profile.days || 3), 2), 6);
    const goal = profile.goal || "Hipertrofia";
    const level = profile.level || "Base";
    const templates = buildTemplates(profile);
    const split = selectedSplit(days).map((index) => structuredClone(templates[index]));
    const source = options.strategy === "ai_simulator" ? "simulador_local_ia" : "motor_local";

    return {
      id: id("plan"),
      name: `${goal} — ${level}`,
      source,
      createdAt: new Date().toISOString(),
      summary: options.strategy === "ai_simulator"
        ? "Plano montado pelo simulador local com heurísticas de objetivo, frequência, equipamento e nível."
        : "Plano montado pelo motor local com foco em execução segura e progressão.",
      coachNotes: coachNotes(profile, goal),
      days: split,
    };
  }

  function numberFrom(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function setVolume(set) {
    return numberFrom(set.weight) * numberFrom(set.reps);
  }

  function sessionVolumeFromSets(sets = []) {
    return sets.reduce((sum, set) => sum + setVolume(set), 0);
  }

  function calculateSession(day) {
    const sets = day.exercises.flatMap((exercise) =>
      exercise.logged.map((set) => ({
        ...set,
        exercise: exercise.name,
        group: exercise.group,
      }))
    );
    const totalVolume = sessionVolumeFromSets(sets);
    const xp = 90 + Math.min(130, sets.length * 10) + Math.min(40, Math.round(totalVolume / 400));
    return { sets, totalVolume, xp };
  }

  function sessionVolume(session) {
    const raw = sessionVolumeFromSets(session.sets || []);
    return raw > 0 ? raw : numberFrom(session.totalVolume);
  }

  function weeklySessionCount(sessions, email) {
    const now = Date.now();
    const week = 7 * 24 * 60 * 60 * 1000;
    return sessions.filter((session) => session.email === email && now - new Date(session.finishedAt).getTime() <= week).length;
  }

  function includedPlanDayCount(user) {
    const days = user?.activePlan?.days?.length || 0;
    const email = String(user?.email || "").trim().toLowerCase();
    const isAdmin = user?.role === "admin" ||
      (global.ForjaConfig?.admins || []).some((allowed) => String(allowed).trim().toLowerCase() === email);
    const isExempt = Boolean(Forja.store.state.quotaStatus?.isExempt);
    const tier = global.ForjaConfig?.tiers?.[isAdmin ? "admin" : isExempt ? "pro_plus" : (user?.tier || "free")];
    const limit = Number(tier?.maxWorkoutsPerWeek ?? 4);
    return Math.min(days, Number.isFinite(limit) ? Math.max(0, limit) : days);
  }

  function isPlanDayLocked(user, dayIndex) {
    return Number(dayIndex) >= includedPlanDayCount(user);
  }

  Forja.workoutEngine = {
    exerciseLibrary,
    searchExercises,
    exerciseByName,
    mediaForExercise,
    makeExercise,
    generatePlan,
    calculateSession,
    sessionVolume,
    sessionVolumeFromSets,
    weeklySessionCount,
    includedPlanDayCount,
    isPlanDayLocked,
  };
})(window);
