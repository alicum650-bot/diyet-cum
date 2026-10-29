// Besinler: 100 g (veya 100 ml) başına [kcal, protein, karbonhidrat, yağ]. Gram bilgisi: birim ağırlığı (adet/dilim vb.)
// Değerler yaklaşık referans değerlerdir; kendi ürünlerine göre düzenleyebilirsin.
export const FOODS = [
  { n: "yumurta", a: ["yumurta", "haşlanmış yumurta", "sahanda yumurta"], k: [143, 12.6, 0.7, 9.5], unit: 55, unitName: "adet" },
  { n: "tam buğday ekmeği", a: ["ekmek", "tam buğday ekmek", "tam buğday ekmeği"], k: [250, 10, 45, 3], unit: 30, unitName: "dilim" },
  { n: "beyaz ekmek", a: ["beyaz ekmek"], k: [265, 8, 50, 3], unit: 30, unitName: "dilim" },
  { n: "süt", a: ["süt"], k: [60, 3.2, 4.8, 3.3], unit: 200, unitName: "bardak" },
  { n: "yoğurt", a: ["yoğurt", "yogurt"], k: [61, 3.5, 4.7, 3.3], unit: 150, unitName: "kase" },
  { n: "lor peyniri", a: ["lor", "lor peyniri"], k: [98, 11, 3.4, 4.3], unit: 30, unitName: "yemek kaşığı" },
  { n: "beyaz peynir", a: ["peynir", "beyaz peynir"], k: [264, 14, 1.5, 22], unit: 30, unitName: "dilim" },
  { n: "zeytin", a: ["zeytin"], k: [145, 1, 4, 15], unit: 4, unitName: "adet" },
  { n: "bal", a: ["bal"], k: [304, 0.3, 82, 0], unit: 20, unitName: "yemek kaşığı" },
  { n: "yulaf ezmesi", a: ["yulaf", "yulaf ezmesi"], k: [379, 13, 67, 7], unit: 40, unitName: "porsiyon" },
  { n: "muz", a: ["muz"], k: [89, 1.1, 23, 0.3], unit: 120, unitName: "adet" },
  { n: "elma", a: ["elma"], k: [52, 0.3, 14, 0.2], unit: 180, unitName: "adet" },
  { n: "portakal", a: ["portakal"], k: [47, 0.9, 12, 0.1], unit: 180, unitName: "adet" },
  { n: "mandalina", a: ["mandalina"], k: [53, 0.8, 13, 0.3], unit: 80, unitName: "adet" },
  { n: "domates", a: ["domates"], k: [18, 0.9, 3.9, 0.2], unit: 120, unitName: "adet" },
  { n: "salatalık", a: ["salatalık"], k: [15, 0.7, 3.6, 0.1], unit: 100, unitName: "adet" },
  { n: "marul", a: ["marul", "yeşil salata"], k: [15, 1.4, 2.9, 0.2], unit: 50, unitName: "porsiyon" },
  { n: "tavuk göğsü (pişmiş)", a: ["tavuk", "tavuk göğsü", "izgara tavuk"], k: [165, 31, 0, 3.6], unit: 100, unitName: "porsiyon" },
  { n: "dana kıyma (pişmiş)", a: ["kıyma", "dana kıyma"], k: [250, 26, 0, 15], unit: 100, unitName: "porsiyon" },
  { n: "köfte", a: ["köfte"], k: [230, 17, 6, 15], unit: 40, unitName: "adet" },
  { n: "ton balığı (konserve, süzülmüş)", a: ["ton balığı", "ton"], k: [116, 26, 0, 1], unit: 80, unitName: "porsiyon" },
  { n: "somon (pişmiş)", a: ["somon"], k: [206, 22, 0, 12], unit: 120, unitName: "porsiyon" },
  { n: "pirinç pilavı", a: ["pilav", "pirinç pilavı"], k: [130, 2.7, 28, 0.3], unit: 150, unitName: "porsiyon" },
  { n: "bulgur pilavı", a: ["bulgur", "bulgur pilavı"], k: [83, 3, 18.6, 0.2], unit: 150, unitName: "porsiyon" },
  { n: "makarna (pişmiş)", a: ["makarna"], k: [131, 5, 25, 1.1], unit: 180, unitName: "porsiyon" },
  { n: "patates (haşlanmış)", a: ["patates", "haşlanmış patates"], k: [87, 1.9, 20, 0.1], unit: 150, unitName: "adet" },
  { n: "mercimek çorbası", a: ["mercimek çorbası", "mercimek"], k: [55, 3.5, 8.5, 1], unit: 250, unitName: "kase" },
  { n: "kuru fasulye (yemek)", a: ["kuru fasulye", "fasulye"], k: [105, 6, 14, 3], unit: 200, unitName: "porsiyon" },
  { n: "nohut (haşlanmış)", a: ["nohut"], k: [164, 8.9, 27, 2.6], unit: 100, unitName: "porsiyon" },
  { n: "zeytinyağı", a: ["zeytinyağı", "zeytinyagi"], k: [884, 0, 0, 100], unit: 10, unitName: "yemek kaşığı" },
  { n: "badem", a: ["badem"], k: [579, 21, 22, 50], unit: 1.2, unitName: "adet" },
  { n: "ceviz", a: ["ceviz"], k: [654, 15, 14, 65], unit: 5, unitName: "adet" },
  { n: "fındık", a: ["fındık"], k: [628, 15, 17, 61], unit: 1.2, unitName: "adet" },
  { n: "çay (şekersiz)", a: ["çay", "şekersiz çay"], k: [1, 0, 0, 0], unit: 100, unitName: "bardak" },
  { n: "kahve (sade)", a: ["kahve", "türk kahvesi"], k: [2, 0.1, 0, 0], unit: 60, unitName: "fincan" },
  { n: "şeker", a: ["şeker"], k: [387, 0, 100, 0], unit: 5, unitName: "tatlı kaşığı" },
  { n: "çikolata (sütlü)", a: ["çikolata"], k: [535, 7.7, 59, 30], unit: 10, unitName: "kare" },
  { n: "simit", a: ["simit"], k: [300, 9, 55, 5], unit: 120, unitName: "adet" },
  { n: "lahmacun", a: ["lahmacun"], k: [210, 9, 28, 7], unit: 120, unitName: "adet" },
  { n: "döner (porsiyon)", a: ["döner"], k: [215, 17, 3, 15], unit: 150, unitName: "porsiyon" },
  { n: "ayran", a: ["ayran"], k: [37, 2, 2.8, 1.8], unit: 200, unitName: "bardak" },
  { n: "kola", a: ["kola", "coca cola"], k: [42, 0, 10.6, 0], unit: 330, unitName: "kutu" },
  { n: "avokado", a: ["avokado"], k: [160, 2, 9, 15], unit: 150, unitName: "adet" },
  { n: "humus", a: ["humus"], k: [166, 8, 14, 10], unit: 30, unitName: "yemek kaşığı" },
  { n: "tahin", a: ["tahin"], k: [595, 17, 21, 54], unit: 15, unitName: "yemek kaşığı" },
  { n: "brokoli", a: ["brokoli"], k: [34, 2.8, 7, 0.4], unit: 100, unitName: "porsiyon" },
  { n: "ıspanak", a: ["ıspanak"], k: [23, 2.9, 3.6, 0.4], unit: 100, unitName: "porsiyon" },
  { n: "havuç", a: ["havuç"], k: [41, 0.9, 10, 0.2], unit: 70, unitName: "adet" },
  { n: "kabak", a: ["kabak"], k: [17, 1.2, 3.1, 0.3], unit: 150, unitName: "adet" },
  { n: "biber", a: ["biber"], k: [31, 1, 6, 0.3], unit: 60, unitName: "adet" },
  { n: "soğan", a: ["soğan"], k: [40, 1.1, 9, 0.1], unit: 100, unitName: "adet" },
  { n: "tofu", a: ["tofu"], k: [76, 8, 1.9, 4.8], unit: 100, unitName: "porsiyon" },
  { n: "badem sütü (şekersiz)", a: ["badem sütü", "bitkisel süt"], k: [15, 0.6, 0.3, 1.2], unit: 200, unitName: "bardak" },
  { n: "chia tohumu", a: ["chia"], k: [486, 17, 42, 31], unit: 12, unitName: "yemek kaşığı" },
  { n: "fıstık ezmesi", a: ["fıstık ezmesi"], k: [588, 25, 20, 50], unit: 16, unitName: "yemek kaşığı" },
  { n: "kinoa (pişmiş)", a: ["kinoa"], k: [120, 4.4, 21, 1.9], unit: 150, unitName: "porsiyon" },
  { n: "hindi füme", a: ["hindi füme", "hindi"], k: [104, 17, 2, 3], unit: 15, unitName: "dilim" },
  { n: "kefir", a: ["kefir"], k: [50, 3.3, 4, 2], unit: 200, unitName: "bardak" }
];

const norm = s => s.toLocaleLowerCase("tr").trim();

// "2 yumurta, 150 g tavuk, 1 dilim ekmek" gibi metni parçalar. Bulunamayanları döndürür.
export function parseMeal(text) {
  const parts = text.split(/[,\n;+]| ve /).map(s => s.trim()).filter(Boolean);
  const found = [], missing = [];
  for (const p of parts) {
        const m = norm(p).match(/^(\d+(?:[.,]\d+)?)?\s*((?:gram|gr|g|ml|adet|dilim|kase|bardak|porsiyon|yemek kaşığı|tatlı kaşığı|kutu|fincan|kare)(?=\s|$))?\s*(.+)$/);
    if (!m) { missing.push(p); continue; }
    const qty = m[1] ? parseFloat(m[1].replace(",", ".")) : 1;
    const unit = m[2] || "";
    const name = m[3].replace(/^(tane|adet)\s+/, "").trim();
    const food = FOODS.slice().sort((a, b) => Math.max(...b.a.map(x => x.length)) - Math.max(...a.a.map(x => x.length)))
      .find(f => f.a.some(al => name === al || name.startsWith(al)));
    if (!food) { missing.push(p); continue; }
    const grams = ["g", "gr", "gram", "ml"].includes(unit) ? qty : qty * food.unit;
    const r = grams / 100;
    found.push({
      name: food.n, grams, unit: food.unit, unitName: food.unitName,
      desc: ["g", "gr", "gram", "ml"].includes(unit) ? `${qty} g` : `${qty} ${unit || food.unitName}`,
      kcal: Math.round(food.k[0] * r), p: +(food.k[1] * r).toFixed(1), c: +(food.k[2] * r).toFixed(1), f: +(food.k[3] * r).toFixed(1)
    });
  }
  return { found, missing };
}
