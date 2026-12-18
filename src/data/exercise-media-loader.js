/* ============================================================
   FORJA — Carregador de mídia LOCAL (P6)
   Preenche window.Forja.exerciseMediaMap a partir de
   src/data/exercise-media-map.json. Falha silenciosa: se o
   fetch falhar, o engine continua usando o catálogo wger.
   ============================================================ */
(function attachMediaLoader(global) {
  const Forja = global.Forja || (global.Forja = {});
  Forja.exerciseMediaMap = {};

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  fetch("./src/data/exercise-media-map.json", { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((data) => {
      const map = {};
      Object.entries(data || {}).forEach(([name, media]) => {
        if (name.startsWith("_")) return;
        if (media && typeof media === "object") map[normalize(name)] = media;
      });
      Forja.exerciseMediaMap = map;
    })
    .catch(() => { /* mantém fallback wger */ });
})(window);
