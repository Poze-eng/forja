/* ============================================================
   FORJA — i18n core (V1.1.1 P9)
   Carregado ANTES dos dicionários de cada idioma.
   Expõe: Forja.i18n.setLocale(loc), Forja.i18n.getLocale(), Forja.t("path.key").
   Stub-level: dicionários cobrem apenas chaves estruturais (nav/auth/workout/common).
   Strings que não tiverem tradução continuam mostrando o texto original (fallback).
   ============================================================ */
(function attachI18n(global) {
  const Forja = global.Forja || (global.Forja = {});
  const STORAGE_KEY = "forja:locale";
  const SUPPORTED = ["pt-BR", "en-US", "es-ES"];

  Forja.i18n = Forja.i18n || {};
  Forja.i18n.dicts = Forja.i18n.dicts || {};

  function getStoredLocale() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (_) { return null; }
  }
  function setStoredLocale(loc) {
    try { localStorage.setItem(STORAGE_KEY, loc); } catch (_) {}
  }
  function normalize(loc) {
    if (!loc) return "pt-BR";
    if (SUPPORTED.includes(loc)) return loc;
    // tenta casar pelo prefixo (ex.: "pt" -> "pt-BR")
    const prefix = String(loc).slice(0, 2).toLowerCase();
    const match = SUPPORTED.find((l) => l.toLowerCase().startsWith(prefix));
    return match || "pt-BR";
  }

  // Inicialização: localStorage > navigator.language > pt-BR
  const initial = normalize(getStoredLocale() || global.navigator?.language || "pt-BR");
  Forja.i18n.locale = initial;
  if (global.document?.documentElement) global.document.documentElement.lang = initial;

  Forja.i18n.getLocale = function () { return Forja.i18n.locale; };
  Forja.i18n.supported = SUPPORTED.slice();
  Forja.i18n.setLocale = function (loc) {
    const norm = normalize(loc);
    if (Forja.i18n.locale === norm) return;
    Forja.i18n.locale = norm;
    setStoredLocale(norm);
    if (global.document?.documentElement) global.document.documentElement.lang = norm;
    // Re-renderiza o conteúdo visível sem substituir a tela que está atrás do drawer.
    try {
      if (Forja.profileDrawer?.isOpen?.()) {
        Forja.profileDrawer.refresh?.();
        Forja.ui?.refreshNavigationLabels?.();
      } else if (Forja.store?.state?.booted && Forja.ui?.forceFullRender) {
        Forja.ui.forceFullRender();
      }
    } catch (_) {}
  };

  Forja.t = function (path, fallback) {
    const parts = String(path || "").split(".");
    let cur = Forja.i18n.dicts?.[Forja.i18n.locale];
    for (const p of parts) {
      if (cur == null) break;
      cur = cur[p];
    }
    if (typeof cur === "string") return cur;
    // Fallback pra pt-BR se chave faltar no idioma atual
    if (Forja.i18n.locale !== "pt-BR") {
      let f = Forja.i18n.dicts?.["pt-BR"];
      for (const p of parts) {
        if (f == null) break;
        f = f[p];
      }
      if (typeof f === "string") return f;
    }
    return fallback != null ? fallback : path;
  };
})(window);
