import test from "node:test";
import assert from "node:assert/strict";
import { MENUS, autoWeek, DAYS, SLOTS, dayKcal, dietOk } from "../menus.js";
import { buildPlan, EQUIPMENT } from "../workouts.js";

test("autoWeek 7 gün üretir ve her gün geçerli menü kimliği içerir", () => {
  const { week, scale } = autoWeek({ target: 2000, diet: "all", snacks: true });
  assert.equal(week.length, 7); assert.ok(scale >= 0.75 && scale <= 1.5);
  const ids = new Set(MENUS.map(m => m.id));
  for (const day of week) for (const s of SLOTS) if (day[s]) assert.ok(ids.has(day[s]), `bilinmeyen menü: ${day[s]}`);
});
test("autoWeek diyet filtresine uyar (vegan hafta vegan olmayan menü içermez)", () => {
  const { week } = autoWeek({ target: 1800, diet: "vegan", snacks: false });
  for (const day of week) for (const s of ["kahvalti", "ogle", "aksam"]) if (day[s]) assert.ok(dietOk(MENUS.find(m => m.id === day[s]), "vegan"));
});
test("autoWeek ara öğünsüz seçeneğinde ara öğün boş kalır", () => {
  const { week } = autoWeek({ target: 1800, diet: "all", snacks: false });
  assert.ok(week.every(d => d.ara === null));
});
test("autoWeek günlük kalori hedefe makul yakınlıkta", () => {
  const { week, scale } = autoWeek({ target: 2000, diet: "all", snacks: true });
  const avg = week.reduce((a, d) => a + dayKcal(d, scale), 0) / 7; assert.ok(Math.abs(avg - 2000) < 450, `ortalama: ${avg}`);
});
test("her menünün besin içeriği ve pozitif gramı var", () => {
  for (const m of MENUS) { assert.ok(m.ing.length > 0, m.id); assert.ok(m.ing.every(i => i.g > 0 && i.n), m.id); }
});
test("DAYS haftanın 7 günüdür", () => assert.equal(DAYS.length, 7));

test("buildPlan: istenen gün sayısı kadar antrenman günü üretir", () => {
  const plan = buildPlan({ equipment: ["dumbbell"], days: 3, level: "beginner", walkOutside: false, goal: "lose" });
  assert.equal(plan.length, 3); for (const p of plan) assert.ok(p.exercises.length > 0);
});
test("buildPlan: ekipmansız seçimde de plan çıkar", () => {
  const plan = buildPlan({ equipment: ["none"], days: 2, level: "beginner", walkOutside: true, goal: "keep" });
  assert.equal(plan.length, 2);
});
test("EQUIPMENT 'none' seçeneğini içerir", () => assert.ok(EQUIPMENT.some(e => e.id === "none")));

import { reviseDay } from "../menus.js";
test("reviseDay: kalan kaloriye göre kalan öğünlere menü önerir", () => {
  const r = reviseDay({ remaining: 900, slots: ["aksam", "ara"], diet: "all" });
  assert.ok(r && typeof r === "object");
});

import { suggestMenus } from "../menus.js";
test("öneri: kalan kaloriyi aşmaz, sevmediğini ve diyeti dışlar", () => {
  const all = suggestMenus({ slot: "aksam", remKcal: 600, remP: 40, max: 50 });
  assert.ok(all.length > 0);
  assert.ok(all.every(r => r.mc.kcal <= 630));
  const veg = suggestMenus({ slot: "aksam", remKcal: 900, diet: "vejetaryen", max: 50 });
  assert.ok(veg.every(r => r.menu.tags.includes("vejetaryen") || r.menu.tags.includes("vegan")));
  const ing = all[0].menu.ing[0].n;
  const none = suggestMenus({ slot: "aksam", remKcal: 600, dislikes: [ing], max: 50 });
  assert.ok(none.every(r => !r.menu.ing.some(i => i.n.toLowerCase().includes(ing.toLowerCase()))));
  assert.equal(suggestMenus({ slot: "aksam", remKcal: 20 }).length, 0);
});
