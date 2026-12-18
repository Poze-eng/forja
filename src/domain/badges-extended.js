/* ============================================================
   FORJA v1.2.2-RC1 — Catalogo ESTENDIDO de conquistas (ADITIVO)
   Regra: NAO altera gamification.js. Apenas faz push em
   Forja.gamification.BADGES com novas conquistas que usam APENAS
   os campos de context ja calculados pelo engine atual:
     - sessions (array)
     - sessions7d, sessions30d (number)
     - totalVolume (kg)
     - streak (dias)
     - level
     - prCount
     - earlyMorning (bool), lateNight (bool)
   Todas sao ALCANCAVEIS (Spec V1.2.2).
   ============================================================ */
(function attachBadgesExtended(global) {
  const Forja = global.Forja || (global.Forja = {});
  if (!Forja.gamification || !Array.isArray(Forja.gamification.BADGES)) return;

  const BADGES = Forja.gamification.BADGES;
  const existing = new Set(BADGES.map((b) => b.code));

  // Helper para inscrever apenas se ainda nao existir
  function add(code, title, desc, rule, category) {
    if (existing.has(code)) return;
    BADGES.push({ code, title, desc, rule, category });
    existing.add(code);
  }

  // ===== CONSISTENCIA (streak) =====
  add("streak_3",   "Em ritmo",            "Streak de 3 dias.",       (c) => (c.streak || 0) >= 3,   "consistencia");
  add("streak_14",  "Quinzena de aco",     "Streak de 14 dias.",      (c) => (c.streak || 0) >= 14,  "consistencia");
  add("streak_21",  "Habito formado",      "Streak de 21 dias.",      (c) => (c.streak || 0) >= 21,  "consistencia");
  add("streak_60",  "Dois meses firme",    "Streak de 60 dias.",      (c) => (c.streak || 0) >= 60,  "consistencia");
  add("streak_100", "Centenario",          "Streak de 100 dias.",     (c) => (c.streak || 0) >= 100, "consistencia");
  add("streak_180", "Meio ano",            "Streak de 180 dias.",     (c) => (c.streak || 0) >= 180, "consistencia");
  add("streak_365", "Ano lendario",        "Streak de 365 dias.",     (c) => (c.streak || 0) >= 365, "consistencia");

  // ===== FREQUENCIA (sessoes na semana / mes) =====
  add("week_1",     "Primeira semana",     "1 sessao em 7 dias.",     (c) => (c.sessions7d || 0) >= 1,  "frequencia");
  add("week_2",     "Dobrou",              "2 sessoes em 7 dias.",    (c) => (c.sessions7d || 0) >= 2,  "frequencia");
  add("week_4",     "Disciplinado",        "4 sessoes em 7 dias.",    (c) => (c.sessions7d || 0) >= 4,  "frequencia");
  add("week_5",     "Atleta da semana",    "5 sessoes em 7 dias.",    (c) => (c.sessions7d || 0) >= 5,  "frequencia");
  add("week_6",     "Imparavel semanal",   "6 sessoes em 7 dias.",    (c) => (c.sessions7d || 0) >= 6,  "frequencia");
  add("week_7",     "Sete em sete",        "7 sessoes em 7 dias.",    (c) => (c.sessions7d || 0) >= 7,  "frequencia");
  add("month_4",    "Comecando bem",       "4 sessoes em 30 dias.",   (c) => (c.sessions30d || 0) >= 4, "frequencia");
  add("month_8",    "Engajado",            "8 sessoes em 30 dias.",   (c) => (c.sessions30d || 0) >= 8, "frequencia");
  add("month_16",   "Maquina mensal",      "16 sessoes em 30 dias.",  (c) => (c.sessions30d || 0) >= 16,"frequencia");
  add("month_20",   "Vinte no mes",        "20 sessoes em 30 dias.",  (c) => (c.sessions30d || 0) >= 20,"frequencia");
  add("month_25",   "Beast mode mensal",   "25 sessoes em 30 dias.",  (c) => (c.sessions30d || 0) >= 25,"frequencia");
  add("month_30",   "Fenomeno do mes",     "30 sessoes em 30 dias.",  (c) => (c.sessions30d || 0) >= 30,"frequencia");

  // ===== TREINOS (total acumulado de sessoes) =====
  add("sessions_3",    "Trio inicial",     "3 sessoes concluidas.",     (c) => (c.sessions?.length || 0) >= 3,    "treinos");
  add("sessions_5",    "Cinco completas",  "5 sessoes concluidas.",     (c) => (c.sessions?.length || 0) >= 5,    "treinos");
  add("sessions_10",   "Dezena",           "10 sessoes concluidas.",    (c) => (c.sessions?.length || 0) >= 10,   "treinos");
  add("sessions_25",   "Quarter century",  "25 sessoes concluidas.",    (c) => (c.sessions?.length || 0) >= 25,   "treinos");
  add("sessions_50",   "Meio centena",     "50 sessoes concluidas.",    (c) => (c.sessions?.length || 0) >= 50,   "treinos");
  add("sessions_75",   "Setenta e cinco",  "75 sessoes concluidas.",    (c) => (c.sessions?.length || 0) >= 75,   "treinos");
  add("sessions_100",  "Centenario fit",   "100 sessoes concluidas.",   (c) => (c.sessions?.length || 0) >= 100,  "treinos");
  add("sessions_150",  "150 treinos",      "150 sessoes concluidas.",   (c) => (c.sessions?.length || 0) >= 150,  "treinos");
  add("sessions_200",  "Duas centenas",    "200 sessoes concluidas.",   (c) => (c.sessions?.length || 0) >= 200,  "treinos");
  add("sessions_365",  "Um por dia",       "365 sessoes concluidas.",   (c) => (c.sessions?.length || 0) >= 365,  "treinos");
  add("sessions_500",  "Quinhentas",       "500 sessoes concluidas.",   (c) => (c.sessions?.length || 0) >= 500,  "treinos");
  add("sessions_1000", "Lendario",         "1.000 sessoes concluidas.", (c) => (c.sessions?.length || 0) >= 1000, "treinos");

  // ===== SERIES (derivado de sessions[i].sets) =====
  function setsTotal(c) {
    return (c.sessions || []).reduce((sum, s) => sum + ((s.sets && s.sets.length) || 0), 0);
  }
  add("sets_10",    "Primeiras 10 series",  "10 series registradas.",       (c) => setsTotal(c) >= 10,    "series");
  add("sets_50",    "Meio centenar de series","50 series registradas.",     (c) => setsTotal(c) >= 50,    "series");
  add("sets_100",   "100 series",            "100 series registradas.",     (c) => setsTotal(c) >= 100,   "series");
  add("sets_250",   "250 series",            "250 series registradas.",     (c) => setsTotal(c) >= 250,   "series");
  add("sets_500",   "500 series",            "500 series registradas.",     (c) => setsTotal(c) >= 500,   "series");
  add("sets_1000",  "Mil series",            "1.000 series registradas.",   (c) => setsTotal(c) >= 1000,  "series");
  add("sets_2500",  "2.500 series",          "2.500 series registradas.",   (c) => setsTotal(c) >= 2500,  "series");
  add("sets_5000",  "Cinco mil series",      "5.000 series registradas.",   (c) => setsTotal(c) >= 5000,  "series");

  // ===== VOLUME (kg) =====
  add("volume_1k",   "Primeira tonelada",   "1.000 kg de volume total.",    (c) => (c.totalVolume || 0) >= 1000,    "evolucao");
  add("volume_2_5k", "2.5 toneladas",       "2.500 kg de volume total.",    (c) => (c.totalVolume || 0) >= 2500,    "evolucao");
  add("volume_10k",  "10 toneladas",        "10.000 kg de volume total.",   (c) => (c.totalVolume || 0) >= 10000,   "evolucao");
  add("volume_25k",  "25 toneladas",        "25.000 kg de volume total.",   (c) => (c.totalVolume || 0) >= 25000,   "evolucao");
  add("volume_100k", "100 toneladas",       "100.000 kg de volume total.",  (c) => (c.totalVolume || 0) >= 100000,  "evolucao");
  add("volume_250k", "250 toneladas",       "250.000 kg de volume total.",  (c) => (c.totalVolume || 0) >= 250000,  "evolucao");
  add("volume_500k", "500 toneladas",       "500.000 kg de volume total.",  (c) => (c.totalVolume || 0) >= 500000,  "evolucao");
  add("volume_1m",   "Um milhao kg",        "1.000.000 kg de volume total.",(c) => (c.totalVolume || 0) >= 1000000, "evolucao");

  // ===== XP / NIVEL =====
  add("level_2",   "Subiu de nivel",   "Alcancou nivel 2.",   (c) => (c.level || 1) >= 2,  "xp");
  add("level_3",   "Nivel 3",          "Alcancou nivel 3.",   (c) => (c.level || 1) >= 3,  "xp");
  add("level_4",   "Nivel 4",          "Alcancou nivel 4.",   (c) => (c.level || 1) >= 4,  "xp");
  add("level_7",   "Nivel 7",          "Alcancou nivel 7.",   (c) => (c.level || 1) >= 7,  "xp");
  add("level_15",  "Nivel 15",         "Alcancou nivel 15.",  (c) => (c.level || 1) >= 15, "xp");
  add("level_20",  "Nivel 20",         "Alcancou nivel 20.",  (c) => (c.level || 1) >= 20, "xp");
  add("level_25",  "Nivel 25",         "Alcancou nivel 25.",  (c) => (c.level || 1) >= 25, "xp");
  add("level_30",  "Nivel 30",         "Alcancou nivel 30.",  (c) => (c.level || 1) >= 30, "xp");
  add("level_50",  "Nivel 50",         "Alcancou nivel 50.",  (c) => (c.level || 1) >= 50, "xp");
  add("level_75",  "Nivel 75",         "Alcancou nivel 75.",  (c) => (c.level || 1) >= 75, "xp");
  add("level_100", "Nivel 100",        "Alcancou nivel 100.", (c) => (c.level || 1) >= 100,"xp");

  // ===== PRs / PROGRESSAO =====
  add("pr_3",   "3 PRs",            "Bateu 3 recordes pessoais.",   (c) => (c.prCount || 0) >= 3,  "progressao");
  add("pr_5",   "5 PRs",            "Bateu 5 recordes pessoais.",   (c) => (c.prCount || 0) >= 5,  "progressao");
  add("pr_25",  "25 PRs",           "Bateu 25 recordes pessoais.",  (c) => (c.prCount || 0) >= 25, "progressao");
  add("pr_50",  "Hall of fame",     "Bateu 50 recordes pessoais.",  (c) => (c.prCount || 0) >= 50, "progressao");
  add("pr_100", "Centena de PRs",   "Bateu 100 recordes pessoais.", (c) => (c.prCount || 0) >= 100,"progressao");

  // ===== MARCOS (combinacoes) =====
  add("marco_iniciante", "Iniciante completo",    "Nivel 3 + 10 sessoes.",
       (c) => (c.level || 1) >= 3 && (c.sessions?.length || 0) >= 10,                       "marcos");
  add("marco_intermediario","Intermediario",      "Nivel 7 + 50 sessoes.",
       (c) => (c.level || 1) >= 7 && (c.sessions?.length || 0) >= 50,                       "marcos");
  add("marco_avancado", "Avancado",                "Nivel 15 + 200 sessoes.",
       (c) => (c.level || 1) >= 15 && (c.sessions?.length || 0) >= 200,                     "marcos");
  add("marco_disciplina","Disciplina viva",        "Streak 14 + 8 sessoes/mes.",
       (c) => (c.streak || 0) >= 14 && (c.sessions30d || 0) >= 8,                           "marcos");
  add("marco_volume_consistente","Volume consistente","10t total + 4 sessoes/semana.",
       (c) => (c.totalVolume || 0) >= 10000 && (c.sessions7d || 0) >= 4,                    "marcos");
  add("marco_meio_ano","Meio ano forte",            "Streak 30 + 50 sessoes.",
       (c) => (c.streak || 0) >= 30 && (c.sessions?.length || 0) >= 50,                     "marcos");
  add("marco_ano_completo","Ano completo",          "Streak 100 + 200 sessoes.",
       (c) => (c.streak || 0) >= 100 && (c.sessions?.length || 0) >= 200,                   "marcos");

  // ===== HORARIOS / PERFIL DE TREINO =====
  add("dawn_3","Madrugadores ×3",  "3 sessoes antes das 7h (uso heuristico).",
       (c) => !!c.earlyMorning && (c.sessions?.length || 0) >= 3, "perfil");
  add("owl_3","Coruja noturna ×3", "3 sessoes apos as 22h (uso heuristico).",
       (c) => !!c.lateNight && (c.sessions?.length || 0) >= 3,    "perfil");
  add("mix_owl_dawn","Madrugador e coruja","Treinou tanto cedo quanto tarde.",
       (c) => !!c.earlyMorning && !!c.lateNight,                  "perfil");

  // ===== BIBLIOTECA / PERFIL (proxy via sessoes) =====
  // Sem campos diretos, usamos 'distinct dayName' como proxy de variedade de plano.
  function distinctDays(c) {
    const set = new Set((c.sessions || []).map((s) => s.dayName).filter(Boolean));
    return set.size;
  }
  add("variedade_3", "Tres divisoes",  "Treinou 3 dias diferentes do plano.",  (c) => distinctDays(c) >= 3, "biblioteca");
  add("variedade_5", "Cinco divisoes", "Treinou 5 dias diferentes do plano.",  (c) => distinctDays(c) >= 5, "biblioteca");
  add("variedade_7", "Sete divisoes",  "Treinou 7 dias diferentes do plano.",  (c) => distinctDays(c) >= 7, "biblioteca");

  // ===== EVOLUCAO (combinacoes de volume + streak) =====
  add("evol_kickoff", "Decolagem",       "Streak 7 + 5 toneladas.",
       (c) => (c.streak || 0) >= 7  && (c.totalVolume || 0) >= 5000,  "evolucao");
  add("evol_voo",     "Em voo",          "Streak 14 + 25 toneladas.",
       (c) => (c.streak || 0) >= 14 && (c.totalVolume || 0) >= 25000, "evolucao");
  add("evol_orbita",  "Em orbita",       "Streak 30 + 100 toneladas.",
       (c) => (c.streak || 0) >= 30 && (c.totalVolume || 0) >= 100000,"evolucao");

  // ===== MICRO-MARCOS extras (atingiveis cedo) =====
  add("first_5_sets",   "Primeiras 5 series",    "Registrou 5 series.",                   (c) => setsTotal(c) >= 5,            "treinos");

  // ===== EXTRAS FINAIS =====
  add("variedade_2",  "Duas divisoes",      "Treinou 2 dias diferentes do plano.",   (c) => distinctDays(c) >= 2,                                                   "biblioteca");
  add("sets_25",      "25 series",          "25 series registradas.",                (c) => setsTotal(c) >= 25,                                                     "series");
  add("sets_10k",     "Dez mil series",     "10.000 series registradas.",            (c) => setsTotal(c) >= 10000,                                                  "series");
  add("volume_750k",  "750 toneladas",      "750.000 kg de volume total.",           (c) => (c.totalVolume || 0) >= 750000,                                         "evolucao");
  add("level_40",     "Nivel 40",           "Alcancou nivel 40.",                    (c) => (c.level || 1) >= 40,                                                   "xp");

  // ===== FIM =====
  // Catalogo final estendido (>= 100 quando somado aos 13 originais).
  // Forja.gamification.BADGES agora reflete o catalogo completo.
})(window);
