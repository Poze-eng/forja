/* FORJA — i18n (P9) — es-ES
   V1.2.1-beta.1: chaves expandidas. Aditivo. */
(function (g) {
  const Forja = g.Forja || (g.Forja = {});
  Forja.i18n = Forja.i18n || { dicts: {} };
  Forja.i18n.dicts = Forja.i18n.dicts || {};
  Forja.i18n.dicts["es-ES"] = {
    app: { name: "FORJA", tagline: "Ve tu evolución suceder." },
    nav: { home: "Inicio", workout: "Entreno", calendar: "Calendario", progress: "Progreso", history: "Historial", library: "Ejercicios", nutrition: "Nutrición", billing: "Planes", settings: "Cuenta" },
    auth: { signin: "Entrar", signup: "Crear cuenta", email: "Correo", password: "Contraseña", name: "Nombre" },
    workout: {
      start: "▶ Iniciar entreno",
      startSimple: "Iniciar entreno",
      finish: "Finalizar entreno",
      notStarted: "No iniciado",
      duration: "Duración",
      exercises: "Ejercicios",
      done: "Completado",
      rest: "Descanso",
      skip: "Saltar",
      add30: "+30s",
    },
    common: { save: "Guardar", cancel: "Cancelar", confirm: "Confirmar", back: "Volver", continue: "Continuar", loading: "Cargando..." },
    settings: { language: "Idioma", role: "Tipo de cuenta", athlete: "Alumno", personal: "Entrenador personal" },
    dashboard: {
      welcomeBack: "Bienvenido de nuevo",
      goodMorning: "Buenos días",
      goodAfternoon: "Buenas tardes",
      goodEvening: "Buenas noches",
      evolution: "Tu evolución",
      lastWorkout: "Último entreno",
      consistency: "Constancia",
      next: "Próximo entreno",
      plan: "Plan activo",
      badges: "Logros",
      calendar: "Calendario",
      last7days: "Últimos 7 días",
      seeMore: "Ver más",
    },
  };
})(window);
