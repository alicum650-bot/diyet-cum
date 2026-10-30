// Hazır menüler. Malzemeler foods.js'deki besin adlarıyla birebir eşleşir; makrolar oradan hesaplanır.
// meal: kahvalti | ogle | aksam | ara — type: öğün tipi — tags: vegan, vejetaryen, glutensiz, laktozsuz, keto, akdeniz — time: dakika
import { FOODS } from "./foods.js";

const F = Object.fromEntries(FOODS.map(f => [f.n, f]));
const I = (n, g) => ({ n, g });

export const MENUS = [
  // ---------- Kahvaltı ----------
  { id: "k1", meal: "kahvalti", name: "Yulaf kasesi", type: "Karbonhidrat ağırlıklı", tags: ["vejetaryen"], time: 5,
    ing: [I("yulaf ezmesi", 50), I("süt", 200), I("muz", 120), I("ceviz", 10), I("bal", 10)],
    steps: ["Yulafı ve sütü bir kaseye koy, mikrodalgada 2 dk ısıt (ya da gece önceden buzdolabında beklet).", "Muzu dilimleyip üstüne ekle.", "Ceviz ve balı serpip servis et."] },
  { id: "k2", meal: "kahvalti", name: "Peynirli yumurta tabağı", type: "Protein ağırlıklı", tags: ["vejetaryen"], time: 10,
    ing: [I("yumurta", 110), I("beyaz peynir", 40), I("tam buğday ekmeği", 60), I("domates", 120), I("salatalık", 100), I("zeytin", 20)],
    steps: ["Yumurtaları 8 dk haşla veya az yağda pişir.", "Peynir, domates, salatalık ve zeytini tabağa diz.", "Ekmekle birlikte servis et."] },
  { id: "k3", meal: "kahvalti", name: "Lorlu pratik tabak", type: "Hızlı / pratik", tags: ["vejetaryen"], time: 3,
    ing: [I("lor peyniri", 100), I("tam buğday ekmeği", 60), I("domates", 120), I("salatalık", 100), I("ceviz", 10)],
    steps: ["Lor peynirini tabağa al.", "Doğranmış domates ve salatalığı ekle.", "Ekmek ve cevizle servis et."] },
  { id: "k4", meal: "kahvalti", name: "Tofu scramble", type: "Protein ağırlıklı (vegan)", tags: ["vegan", "glutensiz", "laktozsuz"], time: 10,
    ing: [I("tofu", 150), I("ıspanak", 50), I("domates", 120), I("zeytinyağı", 5), I("avokado", 50)],
    steps: ["Zeytinyağını tavada ısıt, tofuyu çatalla ezerek ekle.", "Ispanak ve doğranmış domatesi ekleyip 4-5 dk pişir.", "Yanında avokado dilimleriyle servis et."] },

  // ---------- Öğle ----------
  { id: "o1", meal: "ogle", name: "Tavuklu bulgur tabağı", type: "Protein + karbonhidrat", tags: ["laktozsuz", "akdeniz"], time: 20,
    ing: [I("tavuk göğsü (pişmiş)", 120), I("bulgur pilavı", 150), I("marul", 100), I("domates", 120), I("zeytinyağı", 5)],
    steps: ["Tavuğu baharatla ızgarada veya tavada pişir, dilimle.", "Bulgur pilavını hazırla (ya da hazır olanı ısıt).", "Marul ve domatesi doğrayıp zeytinyağıyla karıştır, hepsini tabakta birleştir."] },
  { id: "o2", meal: "ogle", name: "Mercimek çorbası + ekmek", type: "Karbonhidrat ağırlıklı (vegan)", tags: ["vegan", "laktozsuz", "akdeniz"], time: 25,
    ing: [I("mercimek çorbası", 300), I("tam buğday ekmeği", 60), I("salatalık", 100), I("domates", 120)],
    steps: ["Çorbayı ısıt (ya da kırmızı mercimek, soğan, havuçla 20 dk pişirip blenderdan geçir).", "Salatalık ve domatesi yanına doğra.", "Ekmekle servis et."] },
  { id: "o3", meal: "ogle", name: "Ton balıklı salata", type: "Hızlı / pratik", tags: ["glutensiz", "laktozsuz", "keto", "akdeniz"], time: 7,
    ing: [I("ton balığı (konserve, süzülmüş)", 80), I("marul", 100), I("domates", 120), I("salatalık", 100), I("zeytinyağı", 10), I("zeytin", 20)],
    steps: ["Ton balığını süz.", "Marul, domates ve salatalığı doğra.", "Ton, zeytin ve zeytinyağını ekleyip karıştır."] },
  { id: "o4", meal: "ogle", name: "Nohutlu kinoa bowl", type: "Protein + karbonhidrat (vegan)", tags: ["vegan", "glutensiz", "laktozsuz"], time: 15,
    ing: [I("nohut (haşlanmış)", 100), I("kinoa (pişmiş)", 150), I("havuç", 70), I("ıspanak", 50), I("zeytinyağı", 8)],
    steps: ["Kinoayı paket talimatına göre haşla.", "Havucu rendele, ıspanağı ince doğra.", "Nohut, kinoa ve sebzeleri zeytinyağıyla karıştır."] },

  // ---------- Akşam ----------
  { id: "a1", meal: "aksam", name: "Fırında somon ve sebze", type: "Protein ağırlıklı", tags: ["glutensiz", "laktozsuz", "akdeniz"], time: 30,
    ing: [I("somon (pişmiş)", 120), I("brokoli", 150), I("patates (haşlanmış)", 150), I("zeytinyağı", 8)],
    steps: ["Fırını 200°C'ye ısıt.", "Somonu, brokoliyi ve patatesi zeytinyağı ve baharatla tepsiye diz.", "Somon pişene kadar yaklaşık 18-20 dk fırınla."] },
  { id: "a2", meal: "aksam", name: "Izgara tavuk, kabak ve avokado", type: "Protein ağırlıklı (düşük karbonhidrat)", tags: ["glutensiz", "laktozsuz", "keto"], time: 20,
    ing: [I("tavuk göğsü (pişmiş)", 150), I("kabak", 150), I("biber", 60), I("zeytinyağı", 10), I("avokado", 75)],
    steps: ["Tavuğu baharatla ızgarada pişir.", "Kabak ve biberi zeytinyağıyla 6-8 dk sotele.", "Avokadoyla birlikte tabakta servis et."] },
  { id: "a3", meal: "aksam", name: "Kuru fasulye + pilav", type: "Karbonhidrat ağırlıklı (vegan)", tags: ["vegan", "laktozsuz", "glutensiz"], time: 15,
    ing: [I("kuru fasulye (yemek)", 250), I("pirinç pilavı", 100), I("marul", 50)],
    steps: ["Hazır veya önceden pişmiş kuru fasulyeyi ısıt.", "Pilavı yanına koy.", "Marul salatasıyla servis et."] },
  { id: "a4", meal: "aksam", name: "Tavuklu brokoli makarna", type: "Hızlı / pratik", tags: ["laktozsuz"], time: 15,
    ing: [I("makarna (pişmiş)", 180), I("tavuk göğsü (pişmiş)", 80), I("brokoli", 100), I("zeytinyağı", 8), I("domates", 120)],
    steps: ["Makarnayı haşla, son 3 dk brokoliyi aynı suya ekle.", "Hazır veya kalan tavuğu küp küp doğra.", "Hepsini zeytinyağı ve domatesle tavada 2 dk çevir."] },

  // ---------- Ara öğün ----------
  { id: "r1", meal: "ara", name: "Yoğurt ve ceviz", type: "Protein", tags: ["vejetaryen", "glutensiz"], time: 2,
    ing: [I("yoğurt", 150), I("ceviz", 10)],
    steps: ["Yoğurdu kaseye al, cevizi üstüne kır."] },
  { id: "r2", meal: "ara", name: "Elma ve fıstık ezmesi", type: "Şeker dengesi", tags: ["vegan", "glutensiz", "laktozsuz"], time: 2,
    ing: [I("elma", 180), I("fıstık ezmesi", 16)],
    steps: ["Elmayı dilimle.", "Fıstık ezmesine batırarak ye."] },
  { id: "r3", meal: "ara", name: "Humus ve havuç", type: "Hafif", tags: ["vegan", "glutensiz", "laktozsuz"], time: 3,
    ing: [I("humus", 60), I("havuç", 140)],
    steps: ["Havucu çubuk çubuk doğra.", "Humusa batırarak ye."] },
  { id: "r4", meal: "ara", name: "Kefir ve badem", type: "Protein", tags: ["vejetaryen", "glutensiz"], time: 1,
    ing: [I("kefir", 200), I("badem", 15)],
    steps: ["Kefiri bardağa doldur, yanında bademle tüket."] }
];

export function macros(menu) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const i of menu.ing) {
    const f = F[i.n]; if (!f) throw new Error("Bilinmeyen malzeme: " + i.n);
    const r = i.g / 100;
    t.kcal += f.k[0] * r; t.p += f.k[1] * r; t.c += f.k[2] * r; t.f += f.k[3] * r;
  }
  return { kcal: Math.round(t.kcal), p: +t.p.toFixed(1), c: +t.c.toFixed(1), f: +t.f.toFixed(1) };
}

// "50 g (≈ 1 porsiyon)" yerine anlamlı ev ölçüsü varsa onu da göster
export function amountText(ing) {
  const f = F[ing.n];
  if (!f || f.unitName === "porsiyon") return `${ing.g} g`;
  const q = ing.g / f.unit, r = Math.round(q * 2) / 2;
  if (r > 0 && Math.abs(q - r) <= 0.12 * r) return `${ing.g} g (≈ ${String(r).replace(".", ",")} ${f.unitName})`;
  return `${ing.g} g`;
}

// ---------- Diyet filtresi, haftalık plan, alışveriş listesi ----------
export const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

export function dietOk(m, diet) {
  if (diet === "all") return true;
  if (diet === "pratik") return m.time <= 15;
  if (diet === "vejetaryen") return m.tags.includes("vejetaryen") || m.tags.includes("vegan");
  return m.tags.includes(diet);
}

const kcalOf = Object.fromEntries(MENUS.map(m => [m.id, macros(m).kcal]));
const byId = Object.fromEntries(MENUS.map(m => [m.id, m]));
export const SLOTS = ["kahvalti", "ogle", "aksam", "ara"];

// Günün toplam kcal'i (porsiyon çarpanı dahil)
export function dayKcal(day, scale) {
  return Math.round(SLOTS.reduce((a, s) => a + (day[s] ? kcalOf[day[s]] : 0), 0) * scale);
}

// 7 günlük plan: her gün için hedef kaloriye en yakın, tekrarı az kombinasyonu seçer.
// Menüler sabit porsiyon olduğundan hedefe ulaşmak için 0.75-1.5 arası porsiyon çarpanı da seçilir.
export function autoWeek({ target, diet = "all", snacks = true }) {
  const slots = snacks ? SLOTS : SLOTS.slice(0, 3);
  const cands = Object.fromEntries(slots.map(s => [s, MENUS.filter(m => m.meal === s && dietOk(m, diet))]));
  const avg = slots.reduce((a, s) => a + (cands[s].length ? cands[s].reduce((x, m) => x + kcalOf[m.id], 0) / cands[s].length : 0), 0);
  const scale = avg ? Math.min(1.5, Math.max(0.75, Math.round((target / avg) * 4) / 4)) : 1;
  const lists = slots.map(s => (cands[s].length ? cands[s] : [null]));
  const usage = {}, week = [];
  let prev = {};
  for (let d = 0; d < 7; d++) {
    let best = null;
    const rec = (i, acc) => {
      if (i === lists.length) {
        const kcal = acc.reduce((a, m) => a + (m ? kcalOf[m.id] : 0), 0) * scale;
        let score = Math.abs(target - kcal);
        acc.forEach((m, k) => { if (m) score += (prev[slots[k]] === m.id ? 200 : 0) + 40 * (usage[m.id] || 0); });
        if (!best || score < best.score) best = { score, acc };
        return;
      }
      for (const m of lists[i]) rec(i + 1, [...acc, m]);
    };
    rec(0, []);
    const dayPlan = { kahvalti: null, ogle: null, aksam: null, ara: null };
    best.acc.forEach((m, k) => { dayPlan[slots[k]] = m ? m.id : null; if (m) usage[m.id] = (usage[m.id] || 0) + 1; });
    prev = dayPlan; week.push(dayPlan);
  }
  return { week, scale };
}

// Menülerdeki ağırlıklar pişmiş haldedir; markette çiğ/kuru alınır. [çarpan, market adı] (yaklaşık)
const RAW = {
  "tavuk göğsü (pişmiş)": [1.35, "tavuk göğsü (çiğ)"], "somon (pişmiş)": [1.25, "somon (çiğ)"],
  "bulgur pilavı": [0.4, "bulgur (kuru)"], "pirinç pilavı": [0.4, "pirinç (kuru)"],
  "makarna (pişmiş)": [0.45, "makarna (kuru)"], "kinoa (pişmiş)": [0.4, "kinoa (kuru)"], "nohut (haşlanmış)": [0.4, "nohut (kuru)"]
};
const CAT = {
  "Sebze ve meyve": ["muz", "elma", "domates", "salatalık", "marul", "ıspanak", "havuç", "kabak", "biber", "brokoli", "avokado", "soğan", "patates (haşlanmış)"],
  "Et, balık, süt ürünleri, yumurta": ["yumurta", "süt", "yoğurt", "lor peyniri", "beyaz peynir", "tavuk göğsü (pişmiş)", "ton balığı (konserve, süzülmüş)", "somon (pişmiş)", "tofu", "kefir", "hindi füme", "ayran"],
  "Tahıl, bakliyat, ekmek": ["tam buğday ekmeği", "bulgur pilavı", "pirinç pilavı", "makarna (pişmiş)", "kinoa (pişmiş)", "yulaf ezmesi", "nohut (haşlanmış)", "kuru fasulye (yemek)", "mercimek çorbası"]
};
const catOf = n => Object.keys(CAT).find(c => CAT[c].includes(n)) || "Kuruyemiş, yağ ve diğer";

export function shoppingList(week, scale) {
  const tot = {};
  for (const day of week) for (const s of SLOTS) if (day[s]) for (const i of byId[day[s]].ing) tot[i.n] = (tot[i.n] || 0) + i.g * scale;
  const groups = {};
  for (const [n, g0] of Object.entries(tot)) {
    const raw = RAW[n];
    const g = Math.ceil((raw ? g0 * raw[0] : g0) / 5) * 5;
    const label = raw ? raw[1] : n;
    const text = raw ? `${g} g` : amountText({ n, g });
    (groups[catOf(n)] ||= []).push({ key: n, label, g, text });
  }
  const order = [...Object.keys(CAT), "Kuruyemiş, yağ ve diğer"];
  return order.filter(c => groups[c]).map(c => ({ cat: c, items: groups[c].sort((a, b) => a.label.localeCompare(b.label, "tr")) }));
}

export const menuById = id => byId[id];
export const menuKcal = id => kcalOf[id];

// ---------- Buzdolabımdakilerle ne pişiririm? ----------
export const CAT_ORDER = [...Object.keys(CAT), "Kuruyemiş, yağ ve diğer"];
export { catOf };
export const STAPLES = ["zeytinyağı"]; // her evde var kabul edilir
export const ALL_ING = [...new Set(MENUS.flatMap(m => m.ing.map(i => i.n)))].filter(n => !STAPLES.includes(n)).sort((a, b) => a.localeCompare(b, "tr"));
export const plainName = n => n.replace(/\s*\(.*\)/, "");

// Elindeki malzemelere göre menüleri sıralar: önce tam eşleşenler, sonra eksiği az olanlar.
export function fridgeMatches(owned) {
  const own = new Set(owned);
  return MENUS.map(m => {
    const need = m.ing.filter(i => !STAPLES.includes(i.n));
    const have = need.filter(i => own.has(i.n));
    return { menu: m, ratio: need.length ? have.length / need.length : 1, haveCount: have.length, missing: need.filter(i => !own.has(i.n)).map(i => i.n) };
  }).filter(r => r.haveCount > 0)
    .sort((a, b) => b.ratio - a.ratio || a.missing.length - b.missing.length || a.menu.name.localeCompare(b.menu.name, "tr"));
}

// ---------- Kaçamak yönetimi: günün kalanını yeniden dengele ----------
export const SLOT_W = { kahvalti: 0.25, ogle: 0.35, aksam: 0.30, ara: 0.10 };

// remaining: bugünün bütçesinden kalan kcal; slots: henüz boş (ve atlanmamış) öğünler
export function reviseDay({ remaining, slots, diet = "all" }) {
  const wsum = slots.reduce((a, s) => a + SLOT_W[s], 0);
  const rows = slots.map(s => {
    const target = remaining > 0 && wsum ? (remaining * SLOT_W[s]) / wsum : 0;
    const picks = MENUS.filter(m => m.meal === s && dietOk(m, diet)).map(m => {
      const k = kcalOf[m.id];
      const scale = Math.min(1.5, Math.max(0.75, Math.round((target / k) * 4) / 4));
      return { menu: m, scale, kcal: Math.round(k * scale), diff: Math.abs(target - k * scale) };
    }).sort((a, b) => a.diff - b.diff).slice(0, 2);
    return { slot: s, target: Math.round(target), picks };
  });
  const mainEmpty = slots.filter(s => s !== "ara").length;
  const tooLow = remaining > 0 && mainEmpty > 0 && remaining / mainEmpty < 250;
  // Aşım: tek günde sert kesinti yok; en fazla 3 güne, günde en çok 150 kcal yay
  const over = remaining < 0 ? -remaining : 0;
  const perDay = over ? Math.min(150, Math.ceil(over / 3 / 10) * 10) : 0;
  const days = over ? Math.min(3, Math.ceil(over / Math.max(perDay, 1))) : 0;
  return { rows, tooLow, over, perDay, days, uncovered: over ? Math.max(0, over - perDay * 3) : 0 };
}
