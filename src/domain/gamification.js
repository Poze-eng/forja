/**
 * FORJA - Gamification Engine
 * Niveis, streak, badges. Fitness vive disso. Sem gamificacao = churn alto.
 */
(function attachGamification(global) {
  const Forja = global.Forja || (global.Forja = {});

  // Curva de XP: nivel N exige N * 250 XP (cresce linear, sensacao boa nos primeiros niveis)
  function xpForLevel(level) { return level * 250; }
  function levelFromXp(xp) {
    let level = 1, accumulated = 0;
    while (accumulated + xpForLevel(level) <= xp) {
      accumulated += xpForLevel(level);
      level++;
    }
    const xpInLevel = xp - accumulated;
    const xpToNext = xpForLevel(level);
    return { level, xpInLevel, xpToNext, progressPct: Math.round((xpInLevel / xpToNext) * 100) };
  }

  // XP por sessao = base + bonus por sets + bonus por PR + bonus por streak
  function xpForSession({ sets, totalVolume, hadPR, currentStreak }) {
    const setCount = sets?.length || 0;
    let xp = 80;                              // base
    xp += Math.min(120, setCount * 8);        // ate +120 por sets
    xp += Math.min(80, Math.floor(totalVolume / 200)); // ate +80 por volume
    if (hadPR) xp += 50;                       // PR bonus
    if (currentStreak >= 7) xp += 30;          // streak weekly
    if (currentStreak >= 30) xp += 70;         // streak mensal
    return xp;
  }

  /**
   * Atualiza streak baseado em datas de sessoes (ISO).
   * Streak = numero de DIAS distintos consecutivos com treino (com tolerancia de 1 dia off entre treinos).
   */
  function calculateStreak(sessionDatesIso) {
    if (!sessionDatesIso || sessionDatesIso.length === 0) return 0;
    const days = [...new Set(sessionDatesIso.map((d) => d.slice(0, 10)))].sort().reverse();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let streak = 0;
    let pointer = new Date(today);
    let gap = 0;
    for (const dayStr of days) {
      const day = new Date(dayStr + "T00:00:00");
      const diffDays = Math.round((pointer - day) / 86400000);
      if (diffDays === 0 || diffDays === 1) { streak++; pointer = day; gap = 0; }
      else if (diffDays === 2 && gap === 0) { streak++; pointer = day; gap = 1; }  // 1 dia de descanso permitido
      else break;
    }
    return streak;
  }

  // Catalogo de badges (codigo, titulo, descricao, regra como funcao)
  const BADGES = [
    { code: "first_blood",  title: "Primeiro treino",     desc: "Completou a primeira sessao.",        rule: ({ sessions }) => sessions.length >= 1 },
    { code: "week_3",       title: "Semana de aco",        desc: "3 sessoes em 7 dias.",                rule: ({ sessions7d }) => sessions7d >= 3 },
    { code: "month_12",     title: "Forjado",              desc: "12 sessoes no ultimo mes.",           rule: ({ sessions30d }) => sessions30d >= 12 },
    { code: "volume_5k",    title: "5 toneladas",          desc: "5.000 kg de volume total.",           rule: ({ totalVolume }) => totalVolume >= 5000 },
    { code: "volume_50k",   title: "50 toneladas",         desc: "50.000 kg de volume total.",          rule: ({ totalVolume }) => totalVolume >= 50000 },
    { code: "streak_7",     title: "Consistente",          desc: "Streak de 7 dias.",                   rule: ({ streak }) => streak >= 7 },
    { code: "streak_30",    title: "Inquebravel",          desc: "Streak de 30 dias.",                  rule: ({ streak }) => streak >= 30 },
    { code: "pr_first",     title: "Primeiro PR",          desc: "Bateu o primeiro recorde pessoal.",   rule: ({ prCount }) => prCount >= 1 },
    { code: "pr_master",    title: "Mestre dos PRs",       desc: "Bateu 10 recordes pessoais.",         rule: ({ prCount }) => prCount >= 10 },
    { code: "level_5",      title: "Nivel 5",              desc: "Alcancou nivel 5.",                   rule: ({ level }) => level >= 5 },
    { code: "level_10",     title: "Nivel 10",             desc: "Alcancou nivel 10.",                  rule: ({ level }) => level >= 10 },
    { code: "early_bird",   title: "Madrugador",           desc: "Treinou antes das 7h.",               rule: ({ earlyMorning }) => earlyMorning },
    { code: "night_owl",    title: "Coruja",               desc: "Treinou depois das 22h.",             rule: ({ lateNight }) => lateNight },
  ];

  function evaluateBadges({ user, sessions, prCount = 0 }) {
    const now = Date.now();
    const sessions7d  = sessions.filter((s) => now - new Date(s.finishedAt).getTime() <= 7 * 86400000).length;
    const sessions30d = sessions.filter((s) => now - new Date(s.finishedAt).getTime() <= 30 * 86400000).length;
    const totalVolume = sessions.reduce((sum, s) => sum + Number(s.totalVolume || 0), 0);
    const streak = calculateStreak(sessions.map((s) => s.finishedAt));
    const { level } = levelFromXp(user.xp || 0);
    const earlyMorning = sessions.some((s) => new Date(s.finishedAt).getHours() < 7);
    const lateNight    = sessions.some((s) => new Date(s.finishedAt).getHours() >= 22);

    const context = { sessions, sessions7d, sessions30d, totalVolume, streak, level, prCount, earlyMorning, lateNight };
    const unlocked = BADGES.filter((b) => b.rule(context));
    return { unlocked, context, streak, level };
  }

  function nextMilestone({ user, sessions }) {
    const totalVol = sessions.reduce((sum, s) => sum + Number(s.totalVolume || 0), 0);
    const streak = calculateStreak(sessions.map((s) => s.finishedAt));
    const { level, xpInLevel, xpToNext } = levelFromXp(user.xp || 0);
    const goals = [
      { label: `Nivel ${level + 1}`, current: xpInLevel, target: xpToNext, unit: "XP" },
      { label: "Streak 7 dias", current: streak, target: 7, unit: "dias" },
      { label: "5 toneladas", current: Math.round(totalVol), target: 5000, unit: "kg" },
    ].filter((g) => g.current < g.target);
    return goals[0] || null;
  }

  Forja.gamification = {
    xpForLevel, levelFromXp, xpForSession, calculateStreak,
    BADGES, evaluateBadges, nextMilestone,
  };
})(window);
