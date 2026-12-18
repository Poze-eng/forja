/* FORJA — i18n (P9) — pt-BR
   V1.2.1-beta.1: chaves expandidas para nav/auth/workout/dashboard/settings.
   Aditivo. Strings sem traducao caem no fallback (texto literal). */
(function (g) {
  const Forja = g.Forja || (g.Forja = {});
  Forja.i18n = Forja.i18n || { dicts: {} };
  Forja.i18n.dicts = Forja.i18n.dicts || {};
  Forja.i18n.dicts["pt-BR"] = {
    app: { name: "FORJA", tagline: "Veja sua evolução acontecer." },
    nav: { home: "Início", workout: "Treino", calendar: "Calendário", progress: "Progresso", history: "Histórico", library: "Exercícios", nutrition: "Nutrição", billing: "Planos", settings: "Conta" },
    auth: { signin: "Entrar", signup: "Criar conta", email: "Email", password: "Senha", name: "Nome" },
    workout: {
      start: "▶ Começar treino",
      startSimple: "Iniciar treino",
      finish: "Finalizar treino",
      notStarted: "Não iniciado",
      duration: "Duração",
      exercises: "Exercícios",
      done: "Concluído",
      rest: "Descanso",
      skip: "Pular",
      add30: "+30s",
    },
    common: { save: "Salvar", cancel: "Cancelar", confirm: "Confirmar", back: "Voltar", continue: "Continuar", loading: "Carregando..." },
    settings: { language: "Idioma", role: "Tipo de conta", athlete: "Aluno", personal: "Personal Trainer" },
    dashboard: {
      welcomeBack: "Bem-vindo de volta",
      goodMorning: "Bom dia",
      goodAfternoon: "Boa tarde",
      goodEvening: "Boa noite",
      evolution: "Sua evolução",
      lastWorkout: "Último treino",
      consistency: "Consistência",
      next: "Próximo treino",
      plan: "Plano ativo",
      badges: "Conquistas",
      calendar: "Calendário",
      last7days: "Últimos 7 dias",
      seeMore: "Ver mais",
    },
  };
  if (!Forja.i18n.locale) Forja.i18n.locale = "pt-BR";
})(window);
