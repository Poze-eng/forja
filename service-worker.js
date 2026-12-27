/**
 * FORJA Service Worker - shell offline para PWA mobile-first.
 */
/**
 * V1.2.2-RC1 — bump de versão força cache-bust dos assets
 * (CSS/JS/HTML) sem alterar estrutura ou domínios isentos.
 */
// FORJA - LANÇAMENTO 2027 — identificador independente do nome do aplicativo.
const VERSION = "forja-lancamento-2027-beta-2";
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const DEV_MODE = new URL(self.location.href).searchParams.get("dev") === "1";

const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/src/ui/styles.css",
  "/src/ui/styles-v1.2.0.css",
  "/src/ui/styles-v1.2.1.css",
  "/src/ui/styles-v1.2.2.css",
  "/src/ui/styles-v1.2.2-rc2.css",
  "/src/ui/styles-v1.2.2-rc2.6.css",
  "/src/ui/styles-v1.2.2-rc2.7.css",
  "/src/ui/styles-v1.2.2-rc2.8.css",
  "/src/ui/styles-v1.2.2-rc2.11.css",
  "/src/ui/styles-v1.2.2-rc2.12.css",
  "/src/ui/styles-v1.2.2-rc2.13.css",
  "/src/ui/styles-v1.2.2-rc2.14.css",
  "/config/app-config.js",
  "/src/core/utils.js",
  "/src/core/rc1-helpers.js",
  "/src/core/store.js",
  "/src/core/analytics.js",
  "/src/data/exercise-media-loader.js",
  "/src/data/wger-catalog.js",
  "/src/data/local-repository.js",
  "/src/data/supabase-repository.js",
  "/src/data/nutrition-recipes.js",
  "/src/data/nutrition-training-recipes.js",
  "/src/ui/components/muscle-avatar.js",
  "/src/domain/workout-engine.js",
  "/src/domain/progress-engine.js",
  "/src/domain/gamification.js",
  "/src/domain/badges-extended.js",
  "/src/domain/motivational-quotes.js",
  "/src/i18n/i18n-core.js",
  "/src/i18n/pt-BR.js",
  "/src/i18n/en-US.js",
  "/src/i18n/es-ES.js",
  "/src/ui/components/ui-kit.js",
  "/src/ui/components/achievement-popup.js",
  "/src/ui/components/achievement-gallery.js",
  "/src/ui/components/profile-drawer.js",
  "/src/ui/components/notification-center.js",
  "/src/ui/router.js",
  "/src/ui/personal/personal.js",
  "/src/ui/screens/auth.js",
  "/src/ui/screens/onboarding.js",
  "/src/ui/screens/dashboard.js",
  "/src/ui/screens/workout.js",
  "/src/ui/screens/progress.js",
  "/src/ui/screens/calendar.js",
  "/src/ui/screens/history.js",
  "/src/ui/screens/library.js",
  "/src/ui/screens/notifications.js",
  "/src/ui/screens/nutrition.js",
  "/src/ui/screens/billing.js",
  "/src/ui/screens/settings.js",
  "/src/ui/screens/admin.js",
  "/src/ui/render.js",
  "/src/main.js",
  "/public/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (url.hostname.includes("supabase.co") || url.pathname.startsWith("/functions/")) return;

  if (DEV_MODE && url.origin === self.location.origin) {
    event.respondWith(fetch(req));
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/index.html")));
    return;
  }

  if (SHELL_ASSETS.some((asset) => url.pathname.endsWith(asset.replace(/^\//, "")))) {
    event.respondWith(caches.match(req).then((cached) => cached || fetch(req)));
    return;
  }

  if (/\.(?:png|jpg|jpeg|svg|webp|mov|mp4|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const cached = await cache.match(req);
        const fetchPromise = fetch(req)
          .then((response) => {
            if (response.ok) cache.put(req, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
