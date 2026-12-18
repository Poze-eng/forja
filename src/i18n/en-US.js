/* FORJA — i18n (P9) — en-US
   V1.2.1-beta.1: chaves expandidas. Aditivo. */
(function (g) {
  const Forja = g.Forja || (g.Forja = {});
  Forja.i18n = Forja.i18n || { dicts: {} };
  Forja.i18n.dicts = Forja.i18n.dicts || {};
  Forja.i18n.dicts["en-US"] = {
    app: { name: "FORJA", tagline: "Watch your evolution happen." },
    nav: { home: "Home", workout: "Workout", calendar: "Calendar", progress: "Progress", history: "History", library: "Exercises", nutrition: "Nutrition", billing: "Plans", settings: "Account" },
    auth: { signin: "Sign in", signup: "Create account", email: "Email", password: "Password", name: "Name" },
    workout: {
      start: "▶ Start workout",
      startSimple: "Start workout",
      finish: "Finish workout",
      notStarted: "Not started",
      duration: "Duration",
      exercises: "Exercises",
      done: "Done",
      rest: "Rest",
      skip: "Skip",
      add30: "+30s",
    },
    common: { save: "Save", cancel: "Cancel", confirm: "Confirm", back: "Back", continue: "Continue", loading: "Loading..." },
    settings: { language: "Language", role: "Account type", athlete: "Athlete", personal: "Personal trainer" },
    dashboard: {
      welcomeBack: "Welcome back",
      goodMorning: "Good morning",
      goodAfternoon: "Good afternoon",
      goodEvening: "Good evening",
      evolution: "Your progress",
      lastWorkout: "Last workout",
      consistency: "Consistency",
      next: "Next workout",
      plan: "Active plan",
      badges: "Achievements",
      calendar: "Calendar",
      last7days: "Last 7 days",
      seeMore: "See more",
    },
  };
})(window);
