import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, parseMeal, suggestFoods } from "../foods.js";

const one = t => parseMeal(t).found[0];

test("adet ve dilim: 2 yumurta = 2 × 55 g", () => {
  const r = one("2 yumurta"); assert.equal(r.grams, 110); assert.equal(r.kcal, Math.round(143 * 1.1));
});
test("gram yazımı: 150 g tavuk göğsü", () => {
  const r = one("150 g tavuk göğsü"); assert.equal(r.grams, 150); assert.equal(Math.round(r.p), 47);
});
test("birden çok besin virgülle ayrılır", () => {
  const { found, missing } = parseMeal("2 yumurta, 1 dilim ekmek, 5 zeytin"); assert.equal(found.length, 3); assert.equal(missing.length, 0);
});
test("bilinmeyen besin missing listesine düşer", () => {
  const { found, missing } = parseMeal("uzaylı yemeği"); assert.equal(found.length, 0); assert.deepEqual(missing, ["uzaylı yemeği"]);
});
test("kaşık ölçüleri standart hacimden: yemek 15 ml, tatlı 2/3, çay 1/3", () => {
  const y = one("1 yemek kaşığı zeytinyağı").grams, t = one("1 tatlı kaşığı zeytinyağı").grams, c = one("1 çay kaşığı zeytinyağı").grams;
  assert.equal(y, 13.5); assert.equal(t, 9); assert.equal(c, 4.5);
});
test("5 yemek kaşığı yoğurt makul gram verir (750 g hatası olmaz)", () => {
  const r = one("5 yemek kaşığı yoğurt"); assert.ok(r.grams >= 60 && r.grams <= 130, `gram: ${r.grams}`); assert.ok(r.kcal < 100);
});
test("yoğurtlu lor tarifi bileşenlerden hesaplanır", () => {
  const r = one("1 porsiyon yoğurtlu lor"); assert.equal(r.grams, 85.5); assert.ok(r.kcal > 55 && r.kcal < 80); assert.ok(r.p > 5);
  assert.equal(one("lorlu yoğurt").name, "yoğurtlu lor");
});
test("tam eşleşme: 'ekmek arası tavuk' ekmek olarak yutulmaz", () => {
  const { found } = parseMeal("ekmek arası tavuk"); assert.ok(!found.some(f => f.name === "tam buğday ekmeği"));
});
test("kendi besinlerin (customFoods) önce aranır", () => {
  const custom = [{ n: "benim çorbam", a: ["benim çorbam"], k: [50, 2, 8, 1], unit: 250, unitName: "kase" }];
  const r = parseMeal("1 kase benim çorbam", custom).found[0]; assert.equal(r.name, "benim çorbam"); assert.equal(r.grams, 250);
});
test("öneri: 'yoğurt' yazınca yoğurtlar çıkar", () => { assert.ok(suggestFoods("yoğurt").length >= 2); });

test("besin verisi bütünlüğü: pozitif değerler, benzersiz isimler, mantıklı kalori", () => {
  const names = new Set();
  for (const f of FOODS) {
    assert.ok(!names.has(f.n), `yinelenen: ${f.n}`); names.add(f.n);
    assert.ok(f.unit > 0 && f.unitName, `birim eksik: ${f.n}`);
    const [k, p, c, y] = f.k; assert.ok([k, p, c, y].every(v => v >= 0), `negatif değer: ${f.n}`);
    if (k > 5 && !f.n.startsWith("kakao")) { /* kakao: karbonhidratın çoğu lif (USDA 228 kcal) */ const calc = 4 * p + 4 * c + 9 * y; assert.ok(Math.abs(calc - k) / k < 0.55, `kalori/makro tutarsız: ${f.n} (${k} vs ${calc.toFixed(0)})`); }
  }
});

test("tanımsız birim tam porsiyona düşmez", () => {
  const { found, missing } = parseMeal("1 dilim avokado, 1 dilim muz, 1 dilim ekmek");
  assert.equal(missing.length, 2); assert.equal(found.length, 1);
});
test("yağlı pilav sade pilavdan yüksek kalorili", () => {
  const a = parseMeal("1 porsiyon pilav").found[0], b = parseMeal("1 porsiyon yağlı pilav").found[0];
  assert.ok(b.kcal > a.kcal * 1.2);
});
