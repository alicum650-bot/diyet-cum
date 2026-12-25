import test from "node:test";
import assert from "node:assert/strict";
import { buildReport, periodRange, addDays, fmtCmp } from "../report.js";

process.env.TZ = "Europe/Istanbul";
const plan = { kcal: 2000, protein: 150, water: 2.5 };
const it = (kcal, p, c = 50, f = 20) => ({ name: "x", desc: "", kcal, p, c, f });
const day = (kcal, p, extra = {}) => ({ meals: { kahvalti: [it(kcal / 2, p / 2)], ogle: [it(kcal / 2, p / 2)], aksam: [], ara: [] }, water: 0, weight: null, steps: 0, ...extra });
const TODAY = "2026-12-24"; // Perşembe

test("hafta Pazartesi'den başlar; ay sınırı doğru (yıl geçişi dahil)", () => {
  const w = periodRange("week", 0, TODAY);
  assert.equal(w.start, "2026-12-21"); assert.equal(w.end, "2026-12-27"); assert.equal(w.keys.length, 4); assert.ok(w.partial);
  assert.equal(periodRange("week", -1, TODAY).end, "2026-12-20");
  const m = periodRange("month", 0, TODAY); assert.equal(m.start, "2026-12-01"); assert.equal(m.end, "2026-12-31"); assert.equal(m.label, "Aralık 2026");
  const p = periodRange("month", -1, TODAY); assert.equal(p.start, "2026-11-01"); assert.equal(p.end, "2026-11-30");
  const j = periodRange("month", 0, "2027-01-02"); assert.equal(j.start, "2027-01-01"); assert.equal(periodRange("month", -1, "2027-01-02").end, "2026-12-31");
  assert.equal(addDays("2026-02-28", 1), "2026-03-01"); assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("verisi olan kullanıcı: ortalamalar yalnızca kayıtlı günlerden", () => {
  const days = { "2026-12-21": day(2000, 150), "2026-12-22": day(1800, 120), "2026-12-24": day(2400, 100) };
  const r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.logged, 3); assert.equal(r.cur.elapsed, 4); // 23'ü kayıt yok → sıfır sayılmaz
  assert.equal(Math.round(r.cur.avg.kcal), 2067); assert.equal(Math.round(r.cur.avg.p), 123);
  assert.equal(r.cur.hit.days, 2); // 2400 > %110
  assert.ok(r.notes.some(n => n.includes("4 günün 3 gününde")));
});

test("kilo kaydı yok / tek kayıt: değişim üretilmez, açıkça belirtilir", () => {
  const days = { "2026-12-21": day(2000, 150), "2026-12-22": day(2000, 150), "2026-12-23": day(2000, 150) };
  let r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.weight.change, null); assert.ok(r.notes.includes("Bu dönemde kilo kaydı yok."));
  days["2026-12-22"].weight = 84;
  r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.weight.change, null); assert.ok(r.notes.some(n => n.includes("yalnızca 1 kilo")));
  days["2026-12-24"] = day(1000, 50, { weight: 83.2 });
  r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.weight.change, -0.8);
  assert.ok(r.comments.some(c => c.includes("fark var") && !/iyi|kötü|başar/i.test(c)));
});

test("su: eksik kayıt sıfır sayılmaz; hedef günü yalnızca kayıtlı günlerden", () => {
  const days = { "2026-12-21": day(2000, 150, { water: 12 }), "2026-12-22": day(2000, 150, { water: 4 }), "2026-12-23": day(2000, 150), "2026-12-24": day(2000, 150, { water: 11 }) };
  const r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.water.recorded, 3); assert.equal(r.cur.water.goalDays, 2);
  assert.equal(+r.cur.water.avg.toFixed(2), 2.25);
  assert.ok(r.comments.some(c => c.includes("3 günün 2 gününde")));
});

test("egzersiz kaydı yok: süre ve sıklık üretilmez, süre eksikse belirtilir", () => {
  const days = { "2026-12-21": day(2000, 150) };
  let r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.workout.days, 0); assert.equal(r.cur.workout.minutes, 0);
  days["2026-12-21"].workout = true;
  r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.ok(r.notes.some(n => n.includes("süresi girilmediği")));
  days["2026-12-21"].workoutMin = 45;
  r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cur.workout.minutes, 45);
});

test("önceki dönem verisi yok / yetersiz: karşılaştırma ve karşılaştırmalı yorum yok", () => {
  const days = { "2026-12-21": day(2000, 150), "2026-12-22": day(2000, 150), "2026-12-23": day(2000, 150) };
  const r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cmp, null); assert.ok(r.notes.some(n => n.includes("karşılaştırma için")));
  assert.ok(r.comments.every(c => !c.includes("geçen")));
});

test("iki dönem yeterliyse mutlak ve yüzde değişim, yön; protein yorumu", () => {
  const days = {};
  for (const k of ["2026-12-14", "2026-12-15", "2026-12-16"]) days[k] = day(2000, 100);
  for (const k of ["2026-12-21", "2026-12-22", "2026-12-23"]) days[k] = day(2000, 150);
  const r = buildReport({ days, plan }, "week", 0, TODAY);
  assert.equal(r.cmp.p.abs, 50); assert.equal(Math.round(r.cmp.p.pct), 50); assert.equal(r.cmp.p.dir, "up");
  assert.equal(r.cmp.kcal.dir, "same"); assert.equal(fmtCmp(r.cmp.kcal), "değişmedi");
  assert.equal(fmtCmp(r.cmp.p), "▲ +50 (+50%)");
  assert.ok(r.comments.some(c => c.includes("protein ortalaman geçen haftaya göre yükseldi")));
});

test("aylık: birden fazla ay, ay sınırında yanlış güne veri girmez, hafta kovaları", () => {
  const days = {};
  for (let i = 0; i < 30; i++) days[addDays("2026-11-01", i)] = day(1900, 130, { water: 10, workout: i % 3 === 0 });
  days["2026-12-01"] = day(2100, 140);
  const dec = buildReport({ days, plan }, "month", 0, TODAY), nov = buildReport({ days, plan }, "month", -1, TODAY);
  assert.equal(nov.cur.logged, 30); assert.equal(dec.cur.logged, 1); assert.ok(!dec.cur.loggedKeys.includes("2026-11-30"));
  assert.equal(nov.cur.workout.days, 10);
  assert.equal(nov.cur.weeks.reduce((a, w) => a + w.days, 0), 30);
  assert.equal(dec.cmp, null); // Aralık'ta yeterli kayıt yok
});

test("en sık hareketler yalnızca dönem içindeki kayıtlardan", () => {
  const lifts = { "leg press": [{ d: "2026-12-21", kg: 40, r: 10 }, { d: "2026-12-23", kg: 42, r: 10 }, { d: "2026-11-30", kg: 30, r: 10 }], "plank": [{ d: "2026-12-22", kg: 0, r: 30 }] };
  const r = buildReport({ days: {}, plan, lifts }, "week", 0, TODAY);
  assert.deepEqual(r.cur.topEx, [{ name: "leg press", count: 2 }, { name: "plank", count: 1 }]);
});

test("hiç veri yok: çökmez, yorum üretmez", () => {
  const r = buildReport({ days: {}, plan }, "month", 0, TODAY);
  assert.equal(r.cur.logged, 0); assert.equal(r.cur.avg.kcal, null); assert.deepEqual(r.comments, []);
});

test("vücut ölçüleri: dönemdeki gerçek kayıtlar rapora girer, yoksa mesaj çıkar", () => {
  const none = buildReport({ days: {}, plan, measures: {} }, "week", 0, TODAY);
  assert.equal(none.body.any, false);
  assert.ok(none.notes.includes("Bu dönemde ölçüm kaydı bulunmuyor."));
  const w = r => r.range;
  const rg = w(none);
  const k1 = rg.start, k2 = TODAY;
  const d2 = { [k1]: { meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: 80, steps: 0 }, [k2]: { meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: 79.2, steps: 0 } };
  const m = { [k1]: { waist: 90, belly: 95 }, [k2]: { waist: 88.5 }, "2000-01-01": { waist: 120 } };
  const r = buildReport({ days: d2, plan, measures: m }, "week", 0, TODAY);
  assert.equal(r.body.any, true);
  assert.equal(r.body.fields.weight.change, -0.8);
  assert.equal(r.body.fields.waist.change, -1.5);
  assert.equal(r.body.fields.waist.count, 2);
  assert.equal(r.body.fields.belly.change, null);
  assert.ok(!r.notes.includes("Bu dönemde ölçüm kaydı bulunmuyor."));
});

test("ölçüm silinince rapordaki kilo verisi korunur (PDF girdisi aynı)", async () => {
  const { removeMeasures } = await import("../body.js");
  const k1 = "2026-12-21", k2 = "2026-12-24";
  const d = w => ({ meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: w, steps: 0 });
  const st = { days: { [k1]: d(80), [k2]: d(79.2) }, measures: { [k1]: { waist: 90, belly: 95 }, [k2]: { waist: 88 } } };
  const a = buildReport({ days: st.days, plan, measures: st.measures }, "week", 0, TODAY);
  removeMeasures(st, k1);
  const b = buildReport({ days: st.days, plan, measures: st.measures }, "week", 0, TODAY);
  assert.deepEqual(b.body.fields.weight, a.body.fields.weight);
  assert.deepEqual(b.cur.weight, a.cur.weight);
  assert.equal(b.body.fields.waist.change, null); // bel için yalnızca 1 ölçüm kaldı
  assert.equal(b.body.fields.weight.change, -0.8);
});
