const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sourcePath = path.join(__dirname, "..", "src", "ui", "components", "muscle-avatar.js");
const source = fs.readFileSync(sourcePath, "utf8");
assert.equal(source.includes("\u0000"), false, "component source must not contain NUL bytes");

const context = {
  window: {
    Forja: {
      utils: { escapeHtml: (value) => String(value) },
    },
  },
};
vm.runInNewContext(source, context);

const avatar = context.window.Forja.muscleAvatar;
const exercise = {
  muscles: ["Chest", "Shoulders", "Glutes", "Quads", "Hamstrings", "Calves"],
  secondaryMuscles: ["Triceps", "Trapezius", "Obliquus externus abdominis"],
};
const mapped = avatar.musclesForExercise(exercise);

assert.deepEqual(Array.from(mapped.primary), ["chest", "shoulders", "glutes", "quads", "hamstrings", "calves"]);
assert.deepEqual(Array.from(mapped.secondary), ["triceps", "traps", "obliques"]);
assert.equal(avatar.matchesTarget(exercise, "triceps"), true);

const front = avatar.render(exercise);
const back = avatar.render(exercise, { view: "back" });
const picker = avatar.render({}, { interactive: true, selected: ["chest", "biceps"] });

assert.match(front, /data-muscle-view="front"/);
assert.match(front, /data-muscle-region="chest"/);
assert.match(front, /is-primary/);
assert.match(front, /is-secondary/);
assert.match(back, /data-muscle-view="back"/);
assert.match(back, /data-muscle-region="traps"/);
assert.match(picker, /data-muscle-region="chest" role="button" tabindex="0" aria-pressed="true"/);
assert.equal(
  avatar.targets.every((target) => front.includes(`data-muscle-region="${target.key}"`) || back.includes(`data-muscle-region="${target.key}"`)),
  true,
  "every selectable target must have a region in at least one view",
);
assert.match(avatar.legend(exercise), /Primários/);
assert.equal(avatar.targets.length, 18);

const engineContext = {
  window: {
    Forja: {
      utils: { id: () => "test-id" },
      exerciseMediaMap: {},
    },
  },
  structuredClone,
};
const catalogPath = path.join(__dirname, "..", "src", "data", "wger-catalog.js");
const enginePath = path.join(__dirname, "..", "src", "domain", "workout-engine.js");
vm.runInNewContext(fs.readFileSync(catalogPath, "utf8"), engineContext);
vm.runInNewContext(fs.readFileSync(enginePath, "utf8"), engineContext);

const exercises = new Map(
  engineContext.window.Forja.workoutEngine.searchExercises("").map((item) => [item.name, item]),
);
assert.deepEqual(Array.from(exercises.get("Supino reto").primaryMuscles), ["Chest"]);
assert.deepEqual(Array.from(exercises.get("Supino reto").secondaryMuscles), ["Shoulders", "Triceps"]);
assert.deepEqual(Array.from(exercises.get("Desenvolvimento").primaryMuscles), ["Shoulders"]);
assert.deepEqual(Array.from(exercises.get("Face pull").primaryMuscles), ["Trapezius"]);
assert.deepEqual(Array.from(exercises.get("Panturrilha em pé").primaryMuscles), ["Calves"]);

const plan = engineContext.window.Forja.workoutEngine.generatePlan({
  days: 3,
  goal: "Hipertrofia",
  level: "Iniciante",
  equipment: "academia completa",
});
const supino = plan.days[0].exercises[0];
assert.deepEqual(Array.from(supino.primaryMuscles), ["Chest"]);
assert.deepEqual(Array.from(supino.secondaryMuscles), ["Shoulders", "Triceps"]);
assert.deepEqual([supino.sets, supino.reps, supino.rest], [3, "8-12", 90]);
assert.deepEqual(Array.from(supino.logged), []);

console.log("muscle-avatar: PASS");