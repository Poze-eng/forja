/**
 * FORJA - Analytics
 * Wrapper agnostico. Funciona offline (buffer) e envia para:
 *   - PostHog (se ForjaConfig.analytics.posthog.token presente)
 *   - Supabase analytics_events (sempre que houver client)
 *   - console (modo dev)
 *
 * Uso:
 *   Forja.analytics.track('workout_finished', { volume: 1200, xp: 150 });
 *   Forja.analytics.identify(user.id, { tier: user.tier });
 */
(function attachAnalytics(global) {
  const Forja = global.Forja || (global.Forja = {});
  const cfg = global.ForjaConfig?.analytics || {};
  const buffer = JSON.parse(localStorage.getItem("forja_analytics_buffer") || "[]");
  let userId = null;
  let userProps = {};
  let posthogReady = false;
  let flushInProgress = false;

  function persistBuffer() {
    localStorage.setItem("forja_analytics_buffer", JSON.stringify(buffer.slice(-200)));
  }

  function loadPostHog() {
    if (!cfg.posthog?.token || posthogReady) return;
    // PostHog snippet (versao curta)
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]);t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init(cfg.posthog.token, { api_host: cfg.posthog.host || "https://us.i.posthog.com", capture_pageview: false });
    posthogReady = true;
  }

  async function flushBuffer() {
    if (!buffer.length || Forja.runtimeMode !== "supabase" || flushInProgress) return;
    const repo = Forja.supabaseRepository;
    if (!repo?.insertAnalyticsEvents) return;
    flushInProgress = true;
    const items = buffer.slice();
    try {
      const rows = items.map((it) => ({ user_id: userId, event: it.event, props: it.props, occurred_at: it.at }));
      await repo.insertAnalyticsEvents(rows);
      buffer.splice(0, items.length);
      persistBuffer();
    } catch (error) {
      console.warn("[FORJA analytics] Could not send buffered events; they will be retried.", error);
      clearTimeout(flushBuffer._retryTimer);
      flushBuffer._retryTimer = setTimeout(flushBuffer, 10000);
    } finally {
      flushInProgress = false;
    }
  }

  function track(event, props = {}) {
    const entry = { event, props: { ...props, ...userProps }, at: new Date().toISOString() };
    const isLocalRuntime = Forja.runtimeMode === "local" || Forja.runtimeMode === "mock";
    if (isLocalRuntime) {
      if (cfg.debug || isLocalRuntime) console.log("[analytics]", event, props);
      return;
    }
    buffer.push(entry);
    persistBuffer();
    if (cfg.debug) console.log("[analytics]", event, props);
    if (posthogReady && window.posthog) {
      try { window.posthog.capture(event, entry.props); } catch (_) {}
    }
    // throttled flush
    clearTimeout(track._flushTimer);
    track._flushTimer = setTimeout(flushBuffer, 1500);
  }

  function identify(id, props = {}) {
    userId = id;
    userProps = { ...userProps, ...props };
    loadPostHog();
    if (posthogReady && window.posthog) {
      try { window.posthog.identify(id, props); } catch (_) {}
    }
  }

  function reset() {
    userId = null;
    userProps = {};
    if (posthogReady && window.posthog) {
      try { window.posthog.reset(); } catch (_) {}
    }
  }

  // helpers de eventos comuns (pra padronizar)
  const events = {
    appOpened: () => track("app_opened"),
    pullToRefresh: () => track("pull_to_refresh"),
    signupCompleted: (method) => track("signup_completed", { method }),
    loginCompleted: (method) => track("login_completed", { method }),
    onboardingCompleted: (profile) => track("onboarding_completed", { goal: profile.goal, goals: profile.goals || [profile.goal].filter(Boolean), level: profile.level, days: profile.days }),
    workoutStarted: (dayName) => track("workout_started", { day: dayName }),
    setLogged: ({ exercise, weight, reps, rpe }) => track("set_logged", { exercise, weight, reps, rpe }),
    workoutFinished: ({ dayName, totalVolume, xp, setsCount, durationSec }) => track("workout_finished", { day: dayName, volume: totalVolume, xp, sets: setsCount, duration_sec: durationSec }),
    prHit: ({ exercise, type, current, previous }) => track("pr_hit", { exercise, type, current, previous }),
    badgeUnlocked: (code) => track("badge_unlocked", { code }),
    paywallShown: (context) => track("paywall_shown", { context }),
    upgradeStarted: (tier) => track("upgrade_started", { tier }),
    upgradeCompleted: (tier) => track("upgrade_completed", { tier }),
    checkoutReturned: (status, plan) => track("checkout_returned", { status, plan }),
    feedbackSubmitted: (score) => track("feedback_submitted", { score }),
  };

  // flush ao voltar online
  window.addEventListener("online", flushBuffer);
  // tentativa inicial
  setTimeout(flushBuffer, 3000);

  Forja.analytics = { track, identify, reset, events };
})(window);
