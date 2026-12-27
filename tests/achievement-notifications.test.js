const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const storage = new Map();
const opened = [];
const firstUser = { email: "first@example.test" };
const otherUser = { email: "other@example.test" };
const context = {
  document: {
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({
      setAttribute() {},
      querySelector: () => null,
      classList: { add() {} },
    }),
    body: { appendChild() {}, contains: () => false },
  },
  requestAnimationFrame() {},
  setTimeout() {},
  console,
  window: {
    localStorage: {
      getItem: (key) => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, value),
    },
    Forja: {
      utils: { escapeHtml: String, toast() {} },
      store: { currentUser: () => firstUser },
      achievementGallery: { openBadge: (code, date) => { opened.push({ code, date }); return true; } },
    },
  },
};
for (const file of ["src/ui/components/notification-center.js", "src/ui/components/achievement-popup.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context);
}
const { notifications, achievementPopup } = context.window.Forja;
achievementPopup.celebrateMany([
  { code: "first_blood", title: "Primeiro treino" },
  { code: "week_3", title: "Semana de aço" },
]);
assert.deepEqual(Array.from(notifications.list(firstUser), (item) => item.achievementCode).sort(), ["first_blood", "week_3"]);
assert.equal(notifications.openAchievement(otherUser, "week_3"), false);
assert.equal(opened.length, 0);
assert.equal(notifications.openAchievement(firstUser, "week_3"), true);
assert.equal(opened[0].code, "week_3");
assert.equal(opened[0].date, notifications.list(firstUser).find((item) => item.achievementCode === "week_3").createdAt);

console.log("achievement-notifications: PASS");
