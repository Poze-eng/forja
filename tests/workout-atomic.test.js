const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { PGlite } = require("@electric-sql/pglite");

async function testRecoveryEndToEnd(db) {
  const userId = "00000000-0000-0000-0000-000000000003";
  const sessionId = "00000000-0000-0000-0000-000000000104";
  const plan = {
    days: [{ name: "Treino A", focus: [], exercises: [{
      id: "ex1", name: "Teste", group: "Peito", sets: 1, logged: [{ weight: 20, reps: 10 }],
    }] }],
  };
  await db.exec("reset role");
  await db.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [userId, "three@example.test"]);
  await db.query("update public.profiles set active_plan = $1::jsonb, xp = 10 where id = $2", [JSON.stringify(plan), userId]);
  await db.exec(`set role authenticated; set request.jwt.claim.sub = '${userId}'`);

  class Storage {
    getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; }
    setItem(key, value) { this[key] = String(value); }
    removeItem(key) { delete this[key]; }
  }
  const storage = new Storage();
  const repoSource = fs.readFileSync(path.join(__dirname, "..", "src", "data", "supabase-repository.js"), "utf8");
  const workoutSource = fs.readFileSync(path.join(__dirname, "..", "src", "ui", "screens", "workout.js"), "utf8");
  const engineSource = fs.readFileSync(path.join(__dirname, "..", "src", "domain", "workout-engine.js"), "utf8");
  const requests = [];
  const client = {
    async rpc(name, args) {
      assert.equal(name, "complete_workout_atomic");
      requests.push(JSON.parse(JSON.stringify(args)));
      const { rows } = await db.query(
        "select public.complete_workout_atomic($1::jsonb, $2::jsonb, $3::jsonb, $4, $5) as result",
        [JSON.stringify(args.p_session), JSON.stringify(args.p_expected_plan),
          JSON.stringify(args.p_completed_plan), args.p_streak, args.p_keep_streak],
      );
      if (requests.length === 1) throw new Error("Conexão perdida após confirmação do banco");
      return { data: rows[0].result, error: null };
    },
  };

  function createApp(user, started) {
    const handlers = {};
    const buttons = {};
    for (const selector of ["#wo-finish", "#wo-pause", "#wo-retry-finish"]) {
      buttons[selector] = { disabled: false, addEventListener(event, callback) { handlers[selector] = callback; } };
    }
    const page = { addEventListener() {}, setAttribute() {} };
    const state = {
      users: [user], sessions: [], currentUserEmail: user.email, selectedWorkoutDay: 0,
      route: "workout", activeWorkoutStartedAt: started ? new Date().toISOString() : null,
      activeWorkoutPausedAt: null, activeWorkoutPausedMs: 0,
    };
    const store = {
      state, currentUser() { return state.users[0]; },
      set(values) { Object.assign(state, values); },
      patch(callback) { callback(state); },
      subscribe() {},
    };
    const context = {
      structuredClone, setInterval: () => 1, clearInterval() {},
      console: { error() {} },
      document: {
        querySelector(selector) {
          if (selector === ".page" || selector === ".page[data-workout-locked]") return page;
          return buttons[selector] || null;
        },
        querySelectorAll: () => [],
      },
      window: {
        addEventListener() {}, localStorage: storage,
        ForjaConfig: { supabase: { url: "https://example.test", anonKey: "test", atomicWorkoutCompletion: true } },
        supabase: { createClient: () => client },
        Forja: {
          runtimeMode: "supabase", store, uiKit: {},
          utils: { id: () => sessionId, escapeHtml: String, toast() {}, formatTime: String },
          ui: { refreshCurrentRoute() {} }, router: { go() {} },
          gamification: { evaluateBadges: () => ({ unlocked: [], streak: 1 }) },
          progressEngine: { suggestNextLoad: () => ({}) },
        },
      },
    };
    vm.runInNewContext(engineSource, context);
    vm.runInNewContext(repoSource, context);
    context.window.Forja.repository = context.window.Forja.supabaseRepository;
    context.window.Forja.repository.getExerciseHistory = async () => [];
    context.window.Forja.repository.getQuotaStatus = async () => null;
    vm.runInNewContext(workoutSource, context);
    return { screen: context.window.Forja.screens.workout, handlers, buttons, state };
  }

  const user = { id: userId, email: "three@example.test", xp: 10, activePlan: plan };
  const first = createApp(user, true);
  first.screen.bind(user);
  await first.handlers["#wo-finish"]();
  assert.equal(Object.keys(storage).length, 1, "an ambiguous response must retain the pending request");
  assert.equal((await db.query("select count(*)::int as n from public.workout_sessions")).rows[0].n, 1);
  assert.equal(first.state.sessions.length, 0, "a lost response must not be reported as success");

  const profile = (await db.query("select active_plan, xp from public.profiles where id = $1", [userId])).rows[0];
  assert.ok(requests[0].p_session.xp > 0);
  assert.equal(profile.xp, 10 + requests[0].p_session.xp);
  const reloadedUser = { ...user, xp: profile.xp, activePlan: profile.active_plan };
  const reloaded = createApp(reloadedUser, false);
  assert.match(reloaded.screen.view(reloadedUser), /Finalização pendente/);
  reloaded.screen.bind(reloadedUser);
  await reloaded.handlers["#wo-retry-finish"]({ currentTarget: reloaded.buttons["#wo-retry-finish"] });
  assert.deepEqual(requests[1], requests[0], "the retry must send the identical payload");
  assert.equal(Object.keys(storage).length, 0);
  assert.equal(reloaded.state.sessions.length, 1);
  assert.equal(reloaded.state.users[0].xp, profile.xp);
  assert.equal((await db.query("select count(*)::int as n from public.workout_sessions")).rows[0].n, 1);
  assert.equal((await db.query("select count(*)::int as n from public.exercise_history")).rows[0].n, 1);
  assert.equal((await db.query("select xp from public.profiles where id = $1", [userId])).rows[0].xp, profile.xp);
  const quota = (await db.query("select public.get_quota_status() as quota")).rows[0].quota;
  assert.equal(quota.workoutsUsed, 1);
}

async function run() {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema auth;
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create function auth.role() returns text language sql stable
        as $$ select current_user::text $$;
      create function public.uuid_generate_v4() returns uuid language sql volatile as $$ select gen_random_uuid() $$;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
      grant usage on schema auth, public to authenticated, anon;
      grant execute on function auth.uid(), auth.role() to authenticated, anon;
    `);
    const migrations = path.join(__dirname, "..", "supabase", "migrations");
    for (const file of fs.readdirSync(migrations).filter((name) => /^0(0[1-9]|1[0-2])_.*\.sql$/.test(name)).sort()) {
      const sql = fs.readFileSync(path.join(migrations, file), "utf8")
        .replace('create extension if not exists "uuid-ossp";', "");
      await db.exec(sql);
    }
    await db.exec(`
      grant select, update on public.profiles to authenticated;
      grant select, insert on public.workout_sessions, public.exercise_history to authenticated;
      insert into auth.users (id, email, email_confirmed_at) values
        ('00000000-0000-0000-0000-000000000001', 'one@example.test', now()),
        ('00000000-0000-0000-0000-000000000002', 'two@example.test', now());
      update public.profiles set active_plan = '{"days":[1]}', xp = 10, streak = 2
        where id = '00000000-0000-0000-0000-000000000001';
      update public.profiles set active_plan = '{"days":[2]}', xp = 20, streak = 1
        where id = '00000000-0000-0000-0000-000000000002';
    `);
    await db.exec(fs.readFileSync(path.join(__dirname, "..", "supabase", "migrations", "013_atomic_workout_completion.sql"), "utf8"));
    await db.exec("set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001'");
    const original = { days: [1] };
    const completed = { days: [] };
    const session = {
      id: "00000000-0000-0000-0000-000000000101", day_name: "A", xp: 100,
      sets: [{ exercise: "Teste", weight: 20, reps: 10, rpe: 5 }],
      total_volume: 200, duration_sec: 90, finished_at: "2026-01-01T10:00:00Z",
    };
    async function finish(data, expected = original) {
      const result = await db.query(
        "select public.complete_workout_atomic($1::jsonb, $2::jsonb, $3::jsonb, $4, $5) as result",
        [JSON.stringify(data), JSON.stringify(expected), JSON.stringify(completed), 3, false],
      );
      return result.rows[0].result;
    }

    await assert.rejects(() => finish({ ...session, sets: [{ exercise: "Teste", weight: 20, reps: 10, rpe: 99 }] }));
    await db.exec("reset role");
    let quota = await db.query("select workouts_used from public.usage_quotas where user_id = $1", ["00000000-0000-0000-0000-000000000001"]);
    assert.equal(quota.rows[0].workouts_used, 0, "a failed history insert must roll back quota");
    await db.exec("set role authenticated");
    assert.equal((await db.query("select count(*)::int as n from public.workout_sessions")).rows[0].n, 0);
    const result = await finish(session);
    assert.equal(result.duplicate, false);
    assert.equal(result.profile.xp, 110);
    assert.equal(result.profile.streak, 3);
    assert.deepEqual(result.profile.active_plan, completed);
    assert.equal((await finish(session)).duplicate, true);
    await assert.rejects(() => finish({ ...session, duration_sec: 91 }), /WORKOUT_ID_CONFLICT/);
    assert.equal((await db.query("select count(*)::int as n from public.exercise_history")).rows[0].n, 1);
    await assert.rejects(() => finish({ ...session, id: "00000000-0000-0000-0000-000000000102" }), /WORKOUT_PLAN_CHANGED/);
    await db.exec("reset role");
    quota = await db.query("select workouts_used from public.usage_quotas where user_id = $1", ["00000000-0000-0000-0000-000000000001"]);
    assert.equal(quota.rows[0].workouts_used, 1, "retry and rejected requests must not consume extra quota");
    await db.exec("set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002'");
    assert.equal((await db.query("select count(*)::int as n from public.workout_sessions")).rows[0].n, 0);
    await assert.rejects(() => finish(session, { days: [2] }), /duplicate key/i);
    await db.exec("reset role");
    quota = await db.query("select workouts_used from public.usage_quotas where user_id = $1", ["00000000-0000-0000-0000-000000000002"]);
    assert.equal(quota.rows[0].workouts_used, 0, "another user's session ID must not consume quota");
    await db.exec("update public.usage_quotas set workouts_used = 4 where user_id = '00000000-0000-0000-0000-000000000002'");
    await db.exec("set role authenticated");
    await assert.rejects(
      () => finish({ ...session, id: "00000000-0000-0000-0000-000000000103" }, { days: [2] }),
      /Limite semanal/,
    );
    assert.equal((await db.query("select count(*)::int as n from public.workout_sessions")).rows[0].n, 0);
    await db.exec("reset role; set role anon");
    await assert.rejects(() => finish(session), /permission denied/i);
    await db.exec("reset role; set role authenticated; set request.jwt.claim.sub = ''");
    await assert.rejects(() => finish(session), /UNAUTHORIZED/);
    await testRecoveryEndToEnd(db);
    console.log("workout-atomic: PASS");
  } finally {
    await db.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
