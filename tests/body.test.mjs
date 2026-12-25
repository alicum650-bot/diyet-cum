import test from "node:test";
import assert from "node:assert/strict";
import { parseEntry, applyEntry, removeEntry, removeMeasures, removeWeight, hasMeasureData, entryOn, history, series, inRange, summarize, bmi, stat, reminderDue, cleanMeasures, mergeMeasures } from "../body.js";

const fresh = () => ({ days: {}, measures: {}, measureReminder: "off" });
const NOW = "2026-12-25T10:00:00.000Z";
const add = (st, date, raw, now = NOW) => { const p = parseEntry({ date, ...raw }); assert.deepEqual(p.errors, []); return applyEntry(st, date, p.values, p.note, now); };

test("1) yalnızca kilo kaydı: çevre kaydı oluşmaz sayılır, kilo günün kaydına yazılır", () => {
  const st = fresh(); add(st, "2026-12-01", { weight: "84,5" });
  assert.equal(st.days["2026-12-01"].weight, 84.5); assert.equal(entryOn(st, "2026-12-01").waist, undefined);
  assert.deepEqual(series(st, "weight"), [{ k: "2026-12-01", v: 84.5 }]); assert.deepEqual(series(st, "waist"), []);
});
test("2) yalnızca bel çevresi: kilo değişmez", () => {
  const st = fresh(); st.days["2026-12-01"] = { weight: 80 }; add(st, "2026-12-01", { waist: "90" });
  assert.equal(st.days["2026-12-01"].weight, 80); assert.equal(entryOn(st, "2026-12-01").waist, 90);
});
test("3) tüm ölçümler; geçersiz ve boş değerler", () => {
  const all = { weight: "84", waist: "90", belly: "95", chest: "100", hip: "102", armR: "33", armL: "32,5", legR: "58", legL: "57.5", note: "sabah, aç karnına" };
  const st = fresh(); add(st, "2026-12-02", all);
  const e = entryOn(st, "2026-12-02"); assert.equal(e.armL, 32.5); assert.equal(e.legL, 57.5); assert.equal(e.note, "sabah, aç karnına");
  assert.ok(parseEntry({ date: "2026-12-02", waist: "5" }).errors.length); // aralık dışı
  assert.ok(parseEntry({ date: "2026-12-02", waist: "abc" }).errors.length);
  assert.ok(parseEntry({ date: "2026-12-02" }).errors.some(x => x.includes("En az bir")));
  assert.ok(parseEntry({ date: "yarın", waist: "90" }).errors.length);
});
test("4) düzenleme: createdAt korunur, updatedAt güncellenir", () => {
  const st = fresh(); add(st, "2026-12-03", { waist: "90" }, "2026-12-03T08:00:00.000Z");
  add(st, "2026-12-03", { waist: "89" }, "2026-12-10T08:00:00.000Z");
  const m = st.measures["2026-12-03"]; assert.equal(m.waist, 89); assert.equal(m.createdAt, "2026-12-03T08:00:00.000Z"); assert.equal(m.updatedAt, "2026-12-10T08:00:00.000Z");
});
test("5) ölçüm silme: yalnızca çevreler ve not gider, günlük kilo ve gün nesnesi korunur", () => {
  const st = fresh(); add(st, "2026-12-03", { weight: "84", waist: "90", belly: "96" }, "2026-12-03T08:00:00.000Z"); st.measures["2026-12-03"].note = "sabah";
  st.days["2026-12-03"].meals.ogle.push({ name: "x", kcal: 1 }); add(st, "2026-12-04", { weight: "83.5" });
  removeMeasures(st, "2026-12-03");
  assert.equal(st.measures["2026-12-03"], undefined);
  assert.equal(st.days["2026-12-03"].weight, 84); assert.equal(st.days["2026-12-03"].meals.ogle.length, 1);
  const e = entryOn(st, "2026-12-03"); assert.equal(e.weight, 84); assert.equal(e.waist, undefined); assert.equal(e.note, "");
  assert.deepEqual(series(st, "weight").map(p => p.v), [84, 83.5]);
  assert.equal(series(st, "waist").length, 0);
  assert.equal(history(st).length, 2); assert.equal(history(st)[1].weight, 84);
  removeEntry(st, "2026-12-04"); assert.equal(st.days["2026-12-04"].weight, 83.5); // eski ad de kiloyu silmez
});
test("5b) kilo ayrı silinir: çevre ölçüleri korunur; boş kalıntı kayıt temizlenir", () => {
  const st = fresh(); add(st, "2026-12-03", { weight: "84", waist: "90" }); add(st, "2026-12-04", { weight: "83.5" });
  removeWeight(st, "2026-12-03"); assert.equal(st.days["2026-12-03"].weight, null); assert.equal(st.measures["2026-12-03"].waist, 90);
  removeWeight(st, "2026-12-04"); assert.equal(entryOn(st, "2026-12-04"), null); assert.equal(st.measures["2026-12-04"], undefined);
  assert.equal(hasMeasureData(entryOn(st, "2026-12-03")), true);
});
test("6) aynı tarihe ikinci kayıt çakışma yaratmaz: tek kayıt kalır", () => {
  const st = fresh(); const r1 = add(st, "2026-12-05", { waist: "90" }); const r2 = add(st, "2026-12-05", { belly: "96" });
  assert.equal(r1.replaced, false); assert.equal(r2.replaced, true);
  assert.equal(Object.keys(st.measures).length, 1);
});
test("7) eksik veriyle seri: sahte nokta ve sıfır üretilmez; özet yalnızca gerçek ölçümlerden", () => {
  const st = fresh(); add(st, "2026-12-01", { waist: "92" }); add(st, "2026-12-08", { weight: "80" }); add(st, "2026-12-15", { waist: "90" });
  const w = series(st, "waist"); assert.deepEqual(w.map(p => p.v), [92, 90]);
  assert.deepEqual(summarize(w), { count: 2, first: { k: "2026-12-01", v: 92 }, last: { k: "2026-12-15", v: 90 }, change: -2, pct: -2.2 });
  assert.equal(summarize(series(st, "weight")).change, null); // tek nokta → değişim yok
  assert.equal(summarize([]).count, 0); assert.deepEqual(series(st, "hip"), []);
  assert.equal(stat(st).days, 3); assert.equal(stat(st).last, "2026-12-15");
});
test("aralık filtresi: 1 ay / 3 ay / 6 ay / tümü", () => {
  const pts = [{ k: "2026-06-01", v: 1 }, { k: "2026-10-20", v: 2 }, { k: "2026-12-10", v: 3 }, { k: "2026-12-25", v: 4 }];
  assert.equal(inRange(pts, "1m", "2026-12-25").length, 2); assert.equal(inRange(pts, "3m", "2026-12-25").length, 3);
  assert.equal(inRange(pts, "6m", "2026-12-25").length, 3); assert.equal(inRange(pts, "all", "2026-12-25").length, 4);
});
test("8) BMI: formül, eksik veri ve yetişkin kontrolü", () => {
  assert.deepEqual(bmi(80, 180, 30), { ok: true, value: 24.7, weight: 80, height: 180 });
  assert.equal(bmi(null, 180, 30).ok, false); assert.equal(bmi(80, 0, 30).reason, "missing"); assert.equal(bmi(80, 180, 15).reason, "adult");
  assert.equal(bmi(70, 175, 40).value, 22.9);
});
test("hatırlatma: aralıklar ve kapalı durum", () => {
  const st = fresh(); assert.equal(reminderDue(st, "2026-12-25"), null);
  st.measureReminder = "weekly"; assert.deepEqual(reminderDue(st, "2026-12-25"), { overdue: true, daysSince: null });
  add(st, "2026-12-20", { weight: "80" }); assert.equal(reminderDue(st, "2026-12-25"), null);
  assert.equal(reminderDue(st, "2026-12-27").daysSince, 7);
  st.measureReminder = "monthly"; assert.equal(reminderDue(st, "2026-12-27"), null); assert.ok(reminderDue(st, "2027-01-20"));
  st.measureReminder = "biweekly"; assert.ok(reminderDue(st, "2027-01-04")); assert.equal(reminderDue(st, "2027-01-03"), null);
});
test("12) içe aktarma: eski yedek (measures yok) boş kabul edilir; bozuk alanlar atılır; tarih bazında birleşir", () => {
  assert.deepEqual(cleanMeasures(undefined), {});
  const c = cleanMeasures({ "2026-12-01": { waist: 90, belly: 9999, hip: "abc", note: "x".repeat(500), updatedAt: "2026-12-01T00:00:00Z" }, "bozuk": { waist: 1 }, "2026-12-02": "x" });
  assert.deepEqual(Object.keys(c), ["2026-12-01"]); assert.equal(c["2026-12-01"].waist, 90); assert.equal(c["2026-12-01"].belly, undefined); assert.equal(c["2026-12-01"].note.length, 200);
  const a = { "2026-12-01": { waist: 90, updatedAt: "2026-12-05T00:00:00.000Z" }, "2026-12-02": { waist: 80, updatedAt: "2026-12-02T00:00:00.000Z" } };
  const b = { "2026-12-01": { waist: 88, updatedAt: "2026-12-03T00:00:00.000Z" }, "2026-12-03": { waist: 70, updatedAt: "2026-12-03T00:00:00.000Z" } };
  const m = mergeMeasures(a, b); assert.equal(m["2026-12-01"].waist, 90); assert.equal(Object.keys(m).length, 3); // yerel yeni kayıt korunur, hiçbiri silinmez
});
