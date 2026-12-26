import test from "node:test";
import assert from "node:assert/strict";
import { EXINFO, GYMINFO } from "../exinfo.js";
import { HOME_NEEDS, EQUIPMENT } from "../workouts.js";
import { EXIMG } from "../myprogram.js";
import * as T from "../train.js";

const lib = T.buildLibrary({ exinfo: EXINFO, gyminfo: GYMINFO, needs: HOME_NEEDS, equipLabels: Object.fromEntries(EQUIPMENT.map(e => [e.id, e.label])), eximg: EXIMG });
const NOW = "2026-12-25T10:00:00.000Z";
const fresh = () => ({ days: {}, sessions: [], programs: [] });

test("kütüphane: tekrarsız, her kategori dolu, zorunlu alanlar var", () => {
  const names = lib.map(e => T.norm(e.n)); assert.equal(new Set(names).size, names.length);
  for (const c of T.CATEGORIES) assert.ok(lib.some(e => e.cat === c), "boş kategori: " + c);
  for (const e of lib) { assert.ok(e.n && e.muscle && e.type && e.desc && e.equip && e.level, e.n); assert.ok(T.CATEGORIES.includes(e.cat), e.n + " " + e.cat); assert.ok(T.TYPES.includes(e.type)); }
  assert.ok(lib.length >= Object.keys(EXINFO).length + Object.keys(GYMINFO).length - 2);
});
test("kategori eşleme: göğüs/arka kol/ön kol/baldır doğru gruba düşer", () => {
  assert.equal(T.catOf("Arka kol (triceps)"), "Triceps"); assert.equal(T.catOf("Ön kol (biceps)"), "Biceps");
  assert.equal(T.catOf("Üst göğüs · Ön omuz"), "Göğüs"); assert.equal(T.catOf("Baldır"), "Ön bacak"); assert.equal(T.catOf("Derin karın"), "Karın"); assert.equal(T.catOf("Kalp"), "Kardiyo");
});
test("özel egzersiz: ekler, aynı adı (büyük/küçük harf fark etmez) reddeder", () => {
  const ok = T.validateCustom({ n: "Landmine press", cat: "Omuz", type: "Güç" }, lib, []); assert.ok(ok.ok); assert.equal(ok.value.level, "Başlangıç");
  assert.equal(T.validateCustom({ n: "plank", cat: "Karın" }, lib, []).ok, false);
  assert.equal(T.validateCustom({ n: "LANDMINE PRESS", cat: "Omuz" }, lib, [ok.value]).ok, false);
  assert.equal(T.validateCustom({ n: "X", cat: "Yok" }, lib, []).ok, false);
  assert.equal(T.validateCustom({ n: "", cat: "Omuz" }, lib, []).ok, false);
});
test("şablonlar: tüm hareketler kütüphanede var", () => {
  for (const k of Object.keys(T.TEMPLATES)) { const p = T.fromTemplate(k, { id: "p-" + k, now: NOW }); assert.ok(p.week.some(d => d.length)); for (const d of p.week) for (const it of d) assert.ok(T.findExercise(lib, [], it.n), `${k}: ${it.n} kütüphanede yok`); }
});
test("program: ekle, sırala, sil, kopyala, aktif/pasif", () => {
  const p = T.newProgram({ id: "a", name: "Benim", desc: "d", now: NOW });
  T.addExercise(p, 0, { n: "Plank" }, NOW); T.addExercise(p, 0, { n: "Crunch" }, NOW); T.addExercise(p, 0, { n: "Dead bug" }, NOW);
  assert.equal(T.moveExercise(p, 0, 2, -1, "2026-12-26T00:00:00Z"), true); assert.deepEqual(p.week[0].map(x => x.n), ["Plank", "Dead bug", "Crunch"]);
  assert.equal(T.moveExercise(p, 0, 0, -1, NOW), false);
  assert.equal(T.removeExercise(p, 0, 1, NOW).n, "Dead bug"); assert.equal(p.week[0].length, 2);
  const c = T.copyProgram(p, "b", NOW, [p]); assert.equal(c.name, "Benim (kopya)"); assert.equal(c.active, false); c.week[0][0].n = "X"; assert.equal(p.week[0][0].n, "Plank");
  const c2 = T.copyProgram(p, "c", NOW, [p, c]); assert.equal(c2.name, "Benim (kopya 2)");
  T.setActive(p, false, NOW); assert.equal(p.active, false);
  assert.equal(T.plannedFor([p], "2026-12-21").length, 0); T.setActive(p, true, NOW); assert.equal(T.plannedFor([p], "2026-12-21").length, 1); assert.equal(T.plannedFor([p], "2026-12-22").length, 0);
});
test("hafta günü: 2026-12-21 Pazartesi, 2026-12-27 Pazar", () => { assert.equal(T.weekdayOf("2026-12-21"), 0); assert.equal(T.weekdayOf("2026-12-27"), 6); });
test("set doğrulama", () => {
  assert.deepEqual(T.parseSet({ reps: "12", kg: "30" }).set, { reps: 12, kg: 30, rest: null });
  assert.deepEqual(T.parseSet({ reps: 10, kg: "32,5", rest: "90" }).set, { reps: 10, kg: 32.5, rest: 90 });
  assert.equal(T.parseSet({ reps: 10, kg: "" }).set.kg, 0);
  for (const bad of [{ reps: 0 }, { reps: "abc" }, { reps: 1.5 }, { reps: 10, kg: -1 }, { reps: 10, kg: 5000 }, { reps: 10, rest: -5 }]) assert.equal(T.parseSet(bad).ok, false, JSON.stringify(bad));
});
test("antrenman: set set kayıt, bitirme, süre, tamamlanan/atlanan, gün kaydı", () => {
  const st = fresh(), p = T.fromTemplate("upper", { id: "u", now: NOW });
  const s = T.startSession({ id: "s1", date: "2026-12-21", now: "2026-12-21T09:00:00.000Z", program: p, wd: 0, items: p.week[0] });
  assert.equal(s.exercises.length, 4); assert.equal(s.dayTitle, "Üst vücut · Pazartesi");
  const bench = s.exercises[0]; T.addSet(bench, T.parseSet({ reps: 12, kg: 30 }).set); T.addSet(bench, T.parseSet({ reps: 10, kg: 35, rest: 90 }).set);
  assert.deepEqual(bench.sets.map(x => [x.reps, x.kg]), [[12, 30], [10, 35]]);
  T.setStatus(s.exercises[1], "skipped"); T.addSessionExercise(s, "Plank"); T.addSessionExercise(s, "plank"); assert.equal(s.exercises.length, 5);
  const sum = T.finishSession(s, "2026-12-21T09:47:20.000Z");
  assert.equal(sum.durationMin, 47); assert.equal(sum.sets, 2); assert.equal(sum.reps, 22); assert.equal(sum.volume, 30 * 12 + 35 * 10);
  assert.equal(bench.status, "done"); assert.equal(s.exercises[1].status, "skipped"); assert.equal(s.exercises[2].status, "skipped"); assert.equal(sum.done, 1); assert.equal(sum.skipped, 4);
  st.sessions.push(s); T.syncDay(st, s.date);
  assert.equal(st.days[s.date].workout, true); assert.equal(st.days[s.date].workoutMin, 47); assert.equal(st.days[s.date].workoutPlan, "Üst vücut · Pazartesi");
  // aynı gün ikinci oturum: süre toplanır
  const s2 = T.startSession({ id: "s2", date: s.date, now: "2026-12-21T18:00:00.000Z" }); T.finishSession(s2, "2026-12-21T18:20:00.000Z"); st.sessions.push(s2); T.syncDay(st, s.date);
  assert.equal(st.days[s.date].workoutMin, 67);
  // silme
  T.deleteSession(st, "s2"); assert.equal(st.days[s.date].workoutMin, 47);
  T.deleteSession(st, "s1"); assert.equal(st.days[s.date].workout, undefined);
});
test("en az 1 dk süre; önceki set ön doldurma", () => {
  const s = T.startSession({ id: "q", date: "2026-12-20", now: "2026-12-20T09:00:00.000Z", items: [{ n: "Plank" }] }); T.addSet(s.exercises[0], { reps: 5, kg: 0, rest: null });
  assert.equal(T.finishSession(s, "2026-12-20T09:00:10.000Z").durationMin, 1);
  assert.equal(T.lastSets([s], "plank", "2026-12-25").sets[0].reps, 5); assert.equal(T.lastSets([s], "plank", "2026-12-19"), null);
});
test("içe aktarma temizliği: eski yedek (alan yok) boş, bozuk veri atılır", () => {
  assert.deepEqual(T.cleanPrograms(undefined), []); assert.deepEqual(T.cleanSessions(null), []); assert.deepEqual(T.cleanCustom("x"), []);
  const cp = T.cleanPrograms([{ id: "a", name: "<b>x</b>", week: [[{ n: "Plank", rest: "abc" }, { x: 1 }]] }, { id: "b" }, null]);
  assert.equal(cp.length, 1); assert.equal(cp[0].week.length, 7); assert.equal(cp[0].week[0].length, 1); assert.equal(cp[0].week[0][0].rest, null);
  const cs = T.cleanSessions([{ id: "s", date: "2026-12-01", startedAt: NOW, endedAt: NOW, durationMin: 30, exercises: [{ n: "A", status: "zzz", sets: [{ reps: 5, kg: 10 }, { reps: -3 }] }] }, { id: "bad", date: "x" }]);
  assert.equal(cs.length, 1); assert.equal(cs[0].exercises[0].sets.length, 1); assert.equal(cs[0].exercises[0].status, "pending");
});
test("birleştirme: id ile tekrar oluşmaz; program için yeni updatedAt kazanır; özel egzersiz ada göre", () => {
  const a = [{ id: "1", name: "eski", updatedAt: "2026-01-01T00:00:00Z", week: [] }], b = [{ id: "1", name: "yeni", updatedAt: "2026-02-01T00:00:00Z", week: [] }, { id: "2", name: "z", updatedAt: NOW, week: [] }];
  const m = T.mergePrograms(a, b); assert.equal(m.length, 2); assert.equal(m.find(x => x.id === "1").name, "yeni");
  assert.equal(T.mergeSessions([{ id: "s", startedAt: NOW }], [{ id: "s", startedAt: NOW }]).length, 1);
  assert.equal(T.mergeCustom([{ n: "Abc" }], [{ n: "abc" }, { n: "Def" }]).length, 2);
});
test("eski myProgram yeni sisteme kopyalanır, kaynağa dokunulmaz", () => {
  const mp = { name: "Arda", days: [{ title: "G1", ex: [{ n: "Chest press", s: "3 Set", rest: "45sn", note: "n" }] }] }, snap = JSON.stringify(mp);
  const p = T.fromMyProgram(mp, { id: "m", now: NOW }); assert.equal(p.week[0][0].rest, 45); assert.equal(JSON.stringify(mp), snap);
});
