const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

let now = Date.parse("2026-01-01T00:00:10Z");
class FakeDate extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}

const state = {
  currentUserEmail: "qa@example.test",
  activeWorkoutStartedAt: "2026-01-01T00:00:00.000Z",
  activeWorkoutPausedAt: null,
  activeWorkoutPausedMs: 0,
  activeWorkoutNextAutoPauseSec: 10800,
  route: "workout",
  selectedWorkoutDay: 0,
  sessions: [],
};
const user = {
  email: state.currentUserEmail,
  role: "admin",
  activePlan: { days: [{ name: "Treino A", exercises: [], focus: [] }] },
};
const handlers = {};
const toasts = [];
const timer = { textContent: "" };
let tick;
let storeListener;
let intervalCancelled = false;
const page = {
  addEventListener(event, callback) { if (event === "click") handlers.page = callback; },
  setAttribute() {},
};
const context = {
  Date: FakeDate,
  setInterval: (callback) => { tick = callback; return 1; },
  clearInterval() { intervalCancelled = true; },
  document: {
    querySelector(selector) {
      if (selector === "#wo-pause") return { addEventListener: (event, fn) => { handlers.pause = fn; } };
      if (selector === "#wo-timer") return timer;
      if (selector === ".page" || selector === ".page[data-workout-locked]") return page;
      return null;
    },
    querySelectorAll: () => [],
  },
  window: {
    addEventListener() {},
    Forja: {
      utils: {
        escapeHtml: String,
        toast(message, type) { toasts.push({ message, type }); },
        formatTime: (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
      },
      uiKit: {},
      store: {
        state,
        set(values) { Object.assign(state, values); storeListener?.(state); },
        subscribe(listener) { storeListener = listener; },
      },
      workoutEngine: {},
      ui: { refreshCurrentRoute() {} },
      repository: {},
    },
  },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "src", "ui", "screens", "workout.js"), "utf8"), context);
const screen = context.window.Forja.screens.workout;
screen.bind(user);
assert.equal(timer.textContent, "0:10");
handlers.pause();
now += 30000;
tick();
assert.equal(timer.textContent, "0:10", "paused time must not accumulate");
handlers.pause();
now += 5000;
tick();
assert.equal(timer.textContent, "0:15", "resuming continues from active time");
assert.equal(state.activeWorkoutPausedMs, 30000);

now += 10800 * 1000;
tick();
assert.ok(state.activeWorkoutPausedAt, "inactive workout must auto-pause");
assert.equal(state.activeWorkoutStartedAt, "2026-01-01T00:00:00.000Z", "auto-pause must preserve the session");
handlers.pause();
tick();
assert.equal(state.activeWorkoutPausedAt, null, "resuming after auto-pause must not immediately pause again");

state.route = "dashboard";
now += 5000;
tick();
assert.equal(timer.textContent, "180:15", "active time continues when navigating away from the workout");
context.window.Forja.store.set({ currentUserEmail: null, activeWorkoutStartedAt: null });
assert.equal(intervalCancelled, true, "signing out stops the workout timer");

async function testFailedSetSave() {
  const logged = [{ weight: 10, reps: 8 }];
  const exercise = { id: "ex1", name: "Exercise", sets: 2, logged, lastWeight: 10, lastReps: 8 };
  user.activePlan.days[0].exercises = [exercise];
  state.currentUserEmail = user.email;
  state.activeWorkoutStartedAt = new Date(now).toISOString();
  const baseQuery = context.document.querySelector;
  context.document.querySelector = (selector) => {
    if (selector.startsWith('[data-set-input="weight"]')) return { value: "25" };
    if (selector.startsWith('[data-set-input="reps"]')) return { value: "12" };
    if (selector.startsWith('[data-set-input="rpe"]')) return { value: "" };
    return baseQuery(selector);
  };
  context.window.Forja.repository.saveUser = async () => { throw new Error("offline"); };
  screen.bind(user);
  const button = { dataset: { log: "ex1", idx: "1" }, disabled: false };
  await handlers.page({ target: { closest: (selector) => selector === "[data-log]" ? button : null } });
  assert.equal(exercise.logged, logged, "failed save restores the original sets");
  assert.equal(exercise.lastWeight, 10);
  assert.equal(exercise.lastReps, 8);
  assert.equal(button.disabled, false);
  assert.ok(toasts.some((item) => item.type === "error" && item.message.includes("salvar a série")));
}

testFailedSetSave().then(() => console.log("workout-timer: PASS")).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
