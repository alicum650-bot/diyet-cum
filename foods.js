// Besinler: 100 g (veya 100 ml) başına [kcal, protein, karbonhidrat, yağ]. Gram bilgisi: birim ağırlığı (adet/dilim vb.)
// Değerler yaklaşık referans değerlerdir; kendi ürünlerine göre düzenleyebilirsin.
export const FOODS = [
  { n: "yumurta", a: ["yumurta", "haşlanmış yumurta", "sahanda yumurta"], k: [143, 12.6, 0.7, 9.5], unit: 55, unitName: "adet" },
  { n: "tam buğday ekmeği", a: ["ekmek", "tam buğday ekmek", "tam buğday ekmeği"], k: [250, 10, 45, 3], unit: 30, unitName: "dilim" },
  { n: "beyaz ekmek", a: ["beyaz ekmek"], k: [265, 8, 50, 3], unit: 30, unitName: "dilim" },
  { n: "süt", a: ["süt"], k: [60, 3.2, 4.8, 3.3], tbsp: 15, unit: 200, unitName: "bardak" },
  { n: "yoğurt", a: ["yoğurt", "yogurt"], k: [61, 3.5, 4.7, 3.3], tbsp: 16, unit: 150, unitName: "kase" },
  { n: "lor peyniri", a: ["lor", "lor peyniri"], k: [98, 11, 3.4, 4.3], tbsp: 15, unit: 20, unitName: "yemek kaşığı" },
  { n: "beyaz peynir", a: ["peynir", "beyaz peynir"], k: [264, 14, 1.5, 22], unit: 30, unitName: "dilim" },
  { n: "zeytin", a: ["zeytin"], k: [145, 1, 4, 15], unit: 4, unitName: "adet" },
  { n: "bal", a: ["bal"], k: [304, 0.3, 82, 0], tbsp: 21, unit: 20, unitName: "yemek kaşığı" },
  { n: "yulaf ezmesi", a: ["yulaf", "yulaf ezmesi"], k: [379, 13, 67, 7], tbsp: 8.5, unit: 40, unitName: "porsiyon" },
  { n: "muz", a: ["muz"], k: [89, 1.1, 23, 0.3], unit: 120, unitName: "adet" },
  { n: "elma", a: ["elma"], k: [52, 0.3, 14, 0.2], unit: 180, unitName: "adet" },
  { n: "portakal", a: ["portakal"], k: [47, 0.9, 12, 0.1], unit: 180, unitName: "adet" },
  { n: "mandalina", a: ["mandalina"], k: [53, 0.8, 13, 0.3], unit: 80, unitName: "adet" },
  { n: "domates", a: ["domates"], k: [18, 0.9, 3.9, 0.2], unit: 120, unitName: "adet" },
  { n: "salatalık", a: ["salatalık"], k: [15, 0.7, 3.6, 0.1], unit: 100, unitName: "adet" },
  { n: "marul", a: ["marul", "yeşil salata"], k: [15, 1.4, 2.9, 0.2], unit: 50, unitName: "porsiyon" },
  { n: "tavuk göğsü (pişmiş)", a: ["tavuk", "tavuk göğsü", "izgara tavuk", "ızgara tavuk"], k: [165, 31, 0, 3.6], unit: 100, unitName: "porsiyon" },
  { n: "dana kıyma (pişmiş)", a: ["kıyma", "dana kıyma"], k: [250, 26, 0, 15], unit: 100, unitName: "porsiyon" },
  { n: "köfte", a: ["köfte"], k: [230, 17, 6, 15], unit: 40, unitName: "adet" },
  { n: "ton balığı (konserve, süzülmüş)", a: ["ton balığı", "ton"], k: [116, 26, 0, 1], unit: 80, unitName: "porsiyon" },
  { n: "somon (pişmiş)", a: ["somon"], k: [206, 22, 0, 12], unit: 120, unitName: "porsiyon" },
  { n: "pirinç pilavı", a: ["pilav", "pirinç pilavı"], k: [130, 2.7, 28, 0.3], tbsp: 15, unit: 150, unitName: "porsiyon" },
  { n: "pirinç pilavı (yağlı)", a: ["yağlı pilav", "pilav yağlı", "tereyağlı pilav", "tereyağlı pirinç pilavı", "sade pilav"], k: [165, 2.8, 27, 4.8], tbsp: 15, unit: 150, unitName: "porsiyon" },
  { n: "bulgur pilavı (yağlı)", a: ["yağlı bulgur pilavı", "bulgur pilavı yağlı", "tereyağlı bulgur pilavı"], k: [135, 3.1, 19, 5], tbsp: 15, unit: 150, unitName: "porsiyon" },
  { n: "kuru fasulye (yağlı)", a: ["yağlı kuru fasulye", "kuru fasulye yağlı", "ev yapımı kuru fasulye"], k: [140, 6.5, 14, 6.5], unit: 200, unitName: "porsiyon" },
  { n: "bulgur pilavı", a: ["bulgur", "bulgur pilavı"], k: [83, 3, 18.6, 0.2], tbsp: 12, unit: 150, unitName: "porsiyon" },
  { n: "makarna (pişmiş)", a: ["makarna"], k: [131, 5, 25, 1.1], unit: 180, unitName: "porsiyon" },
  { n: "patates (haşlanmış)", a: ["patates", "haşlanmış patates"], k: [87, 1.9, 20, 0.1], unit: 150, unitName: "adet" },
  { n: "mercimek çorbası", a: ["mercimek çorbası", "mercimek"], k: [55, 3.5, 8.5, 1], unit: 250, unitName: "kase" },
  { n: "kuru fasulye (yemek)", a: ["kuru fasulye", "fasulye"], k: [105, 6, 14, 3], unit: 200, unitName: "porsiyon" },
  { n: "nohut (haşlanmış)", a: ["nohut"], k: [164, 8.9, 27, 2.6], unit: 100, unitName: "porsiyon" },
  { n: "zeytinyağı", a: ["zeytinyağı", "zeytinyagi"], k: [884, 0, 0, 100], tbsp: 13.5, unit: 13, unitName: "yemek kaşığı" },
  { n: "badem", a: ["badem"], k: [579, 21, 22, 50], unit: 1.2, unitName: "adet" },
  { n: "ceviz", a: ["ceviz"], k: [654, 15, 14, 65], unit: 5, unitName: "adet" },
  { n: "fındık", a: ["fındık"], k: [628, 15, 17, 61], unit: 1.2, unitName: "adet" },
  { n: "çay (şekersiz)", a: ["çay", "şekersiz çay"], k: [1, 0, 0, 0], unit: 100, unitName: "bardak" },
  { n: "kahve (sade)", a: ["kahve", "türk kahvesi"], k: [2, 0.1, 0, 0], unit: 60, unitName: "fincan" },
  { n: "şeker", a: ["şeker"], k: [387, 0, 100, 0], tbsp: 12.6, unit: 5, unitName: "tatlı kaşığı" },
  { n: "çikolata (sütlü)", a: ["çikolata"], k: [535, 7.7, 59, 30], unit: 10, unitName: "kare" },
  { n: "simit", a: ["simit"], k: [300, 9, 55, 5], unit: 120, unitName: "adet" },
  { n: "lahmacun", a: ["lahmacun"], k: [225, 9.5, 27, 8.5], unit: 150, unitName: "adet" },
  { n: "döner (porsiyon)", a: ["döner"], k: [215, 17, 3, 15], unit: 150, unitName: "porsiyon" },
  { n: "ayran", a: ["ayran"], k: [37, 2, 2.8, 1.8], tbsp: 15, unit: 200, unitName: "bardak" },
  { n: "kola", a: ["kola", "coca cola"], k: [42, 0, 10.6, 0], unit: 330, unitName: "kutu" },
  { n: "avokado", a: ["avokado"], k: [160, 2, 9, 15], unit: 150, unitName: "adet" },
  { n: "humus", a: ["humus"], k: [166, 8, 14, 10], tbsp: 15, unit: 20, unitName: "yemek kaşığı" },
  { n: "tahin", a: ["tahin"], k: [595, 17, 21, 54], tbsp: 15, unit: 15, unitName: "yemek kaşığı" },
  { n: "brokoli", a: ["brokoli"], k: [34, 2.8, 7, 0.4], unit: 100, unitName: "porsiyon" },
  { n: "ıspanak", a: ["ıspanak"], k: [23, 2.9, 3.6, 0.4], unit: 100, unitName: "porsiyon" },
  { n: "havuç", a: ["havuç"], k: [41, 0.9, 10, 0.2], unit: 70, unitName: "adet" },
  { n: "kabak", a: ["kabak"], k: [17, 1.2, 3.1, 0.3], unit: 150, unitName: "adet" },
  { n: "biber", a: ["biber"], k: [31, 1, 6, 0.3], unit: 60, unitName: "adet" },
  { n: "soğan", a: ["soğan"], k: [40, 1.1, 9, 0.1], unit: 100, unitName: "adet" },
  { n: "tofu", a: ["tofu"], k: [76, 8, 1.9, 4.8], unit: 100, unitName: "porsiyon" },
  { n: "badem sütü (şekersiz)", a: ["badem sütü", "bitkisel süt"], k: [15, 0.6, 0.3, 1.2], unit: 200, unitName: "bardak" },
  { n: "chia tohumu", a: ["chia"], k: [486, 17, 42, 31], tbsp: 12, unit: 12, unitName: "yemek kaşığı" },
  { n: "fıstık ezmesi", a: ["fıstık ezmesi"], k: [588, 25, 20, 50], tbsp: 16, unit: 16, unitName: "yemek kaşığı" },
  { n: "kinoa (pişmiş)", a: ["kinoa"], k: [120, 4.4, 21, 1.9], unit: 150, unitName: "porsiyon" },
  { n: "hindi füme", a: ["hindi füme", "hindi"], k: [104, 17, 2, 3], unit: 15, unitName: "dilim" },
  { n: "kefir", a: ["kefir"], k: [50, 3.3, 4, 2], tbsp: 15, unit: 200, unitName: "bardak" },
  { n: "yumurta akı", a: ["yumurta akı", "yumurta beyazı"], k: [52, 11, 0.7, 0.2], unit: 33, unitName: "adet" },
  { n: "hindi göğsü (pişmiş)", a: ["hindi göğsü", "hindi göğüs"], k: [135, 30, 0, 1.5], unit: 100, unitName: "porsiyon" },
  { n: "levrek (pişmiş)", a: ["levrek", "çipura"], k: [124, 24, 0, 2.6], unit: 150, unitName: "porsiyon" },
  { n: "dana eti (yağsız, pişmiş)", a: ["dana eti", "biftek", "kırmızı et"], k: [190, 28, 0, 8], unit: 100, unitName: "porsiyon" },
  { n: "sucuk", a: ["sucuk"], k: [440, 21, 2, 39], unit: 10, unitName: "dilim" },
  { n: "süzme yoğurt", a: ["süzme yoğurt", "yunan yoğurdu"], k: [97, 9, 4, 5], tbsp: 17, unit: 150, unitName: "kase" },
  { n: "kaşar peyniri", a: ["kaşar", "kaşar peyniri"], k: [350, 25, 1.3, 27], unit: 30, unitName: "dilim" },
  { n: "labne", a: ["labne"], k: [190, 6, 4, 17], tbsp: 15, unit: 15, unitName: "yemek kaşığı" },
  { n: "tereyağı", a: ["tereyağı"], k: [717, 0.9, 0.1, 81], tbsp: 14, unit: 10, unitName: "tatlı kaşığı" },
  { n: "protein tozu", a: ["protein tozu", "whey"], k: [400, 80, 8, 6], tbsp: 8, unit: 30, unitName: "ölçek" },
  { n: "soya sütü (şekersiz)", a: ["soya sütü"], k: [33, 2.8, 1.8, 1.8], unit: 200, unitName: "bardak" },
  { n: "mercimek (haşlanmış)", a: ["haşlanmış mercimek", "yeşil mercimek", "kırmızı mercimek"], k: [116, 9, 20, 0.4], unit: 150, unitName: "porsiyon" },
  { n: "barbunya (haşlanmış)", a: ["barbunya"], k: [127, 8.7, 22.8, 0.5], unit: 150, unitName: "porsiyon" },
  { n: "esmer pirinç pilavı", a: ["esmer pirinç", "esmer pirinç pilavı"], k: [112, 2.3, 23.5, 0.8], unit: 150, unitName: "porsiyon" },
  { n: "karabuğday (pişmiş)", a: ["karabuğday"], k: [92, 3.4, 20, 0.6], unit: 150, unitName: "porsiyon" },
  { n: "tam buğday makarna (pişmiş)", a: ["tam buğday makarna", "kepekli makarna"], k: [124, 5.3, 26, 0.5], unit: 180, unitName: "porsiyon" },
  { n: "tam buğday tortilla", a: ["tortilla", "dürüm", "lavaş"], k: [290, 9, 48, 7], unit: 45, unitName: "adet" },
  { n: "mısır (haşlanmış)", a: ["mısır"], k: [96, 3.4, 21, 1.5], unit: 100, unitName: "porsiyon" },
  { n: "bezelye (haşlanmış)", a: ["bezelye"], k: [84, 5.4, 15.6, 0.2], unit: 100, unitName: "porsiyon" },
  { n: "tatlı patates (fırında)", a: ["tatlı patates"], k: [90, 2, 21, 0.1], unit: 130, unitName: "adet" },
  { n: "taze fasulye", a: ["taze fasulye"], k: [31, 1.8, 7, 0.2], unit: 100, unitName: "porsiyon" },
  { n: "patlıcan", a: ["patlıcan"], k: [25, 1, 6, 0.2], unit: 250, unitName: "adet" },
  { n: "karnabahar", a: ["karnabahar"], k: [25, 1.9, 5, 0.3], unit: 100, unitName: "porsiyon" },
  { n: "mantar", a: ["mantar"], k: [22, 3.1, 3.3, 0.3], unit: 20, unitName: "adet" },
  { n: "beyaz lahana", a: ["lahana", "beyaz lahana"], k: [25, 1.3, 5.8, 0.1], unit: 100, unitName: "porsiyon" },
  { n: "limon", a: ["limon"], k: [29, 1.1, 9, 0.3], unit: 60, unitName: "adet" },
  { n: "çilek", a: ["çilek"], k: [32, 0.7, 7.7, 0.3], unit: 150, unitName: "kase" },
  { n: "üzüm", a: ["üzüm"], k: [69, 0.7, 18, 0.2], unit: 100, unitName: "porsiyon" },
  { n: "armut", a: ["armut"], k: [57, 0.4, 15, 0.1], unit: 180, unitName: "adet" },
  { n: "karpuz", a: ["karpuz"], k: [30, 0.6, 7.6, 0.2], unit: 250, unitName: "dilim" },
  { n: "şeftali", a: ["şeftali"], k: [39, 0.9, 10, 0.3], unit: 150, unitName: "adet" },
  { n: "kivi", a: ["kivi"], k: [61, 1.1, 15, 0.5], unit: 75, unitName: "adet" },
  { n: "kuru kayısı", a: ["kuru kayısı", "kayısı"], k: [241, 3.4, 63, 0.5], unit: 8, unitName: "adet" },
  { n: "hurma", a: ["hurma"], k: [282, 2.5, 75, 0.4], unit: 24, unitName: "adet" },
  { n: "kuru üzüm", a: ["kuru üzüm"], k: [299, 3, 79, 0.5], tbsp: 9, unit: 15, unitName: "yemek kaşığı" },
  { n: "pekmez", a: ["pekmez"], k: [290, 1, 72, 0], tbsp: 21, unit: 20, unitName: "yemek kaşığı" },
  { n: "reçel", a: ["reçel"], k: [250, 0.4, 65, 0.1], tbsp: 20, unit: 20, unitName: "yemek kaşığı" },
  { n: "kabak çekirdeği", a: ["kabak çekirdeği"], k: [559, 30, 11, 49], tbsp: 9, unit: 10, unitName: "yemek kaşığı" },
  { n: "antep fıstığı", a: ["antep fıstığı", "fıstık"], k: [560, 20, 28, 45], unit: 0.8, unitName: "adet" },
  { n: "keten tohumu", a: ["keten tohumu"], k: [534, 18, 29, 42], tbsp: 10, unit: 10, unitName: "yemek kaşığı" },
  { n: "kakao (şekersiz)", a: ["kakao"], k: [228, 20, 58, 14], tbsp: 5.5, unit: 5, unitName: "tatlı kaşığı" }
];

const norm = s => s.toLocaleLowerCase("tr").trim();

// Besinin hesabını değiştirmeyen kelimeler: baştan/sondan atılır ("ızgara tavuk" -> "tavuk")
const FILLER = new Set(["pişmiş", "haşlanmış", "ızgara", "taze", "küçük", "büyük", "orta", "tane", "adet", "az", "bol"]);
// Kaşık ölçüleri standart hacimdir: yemek kaşığı 15 ml, tatlı kaşığı 10 ml, çay kaşığı 5 ml. Gram = besinin 1 yemek kaşığı ağırlığı (tbsp) × oran.
const SPOON = { "yemek kaşığı": 1, "tatlı kaşığı": 2 / 3, "çay kaşığı": 1 / 3 };
const GENERIC_G = { bardak: 200, fincan: 80 };
FOODS.forEach(f => { if (f.tbsp && SPOON[f.unitName]) f.unit = +(f.tbsp * SPOON[f.unitName]).toFixed(1); });
// Tarif besinler: bileşenlerden 1 porsiyonluk değer üretir
function mixFood(n, a, parts) {
  let g = 0; const k = [0, 0, 0, 0];
  parts.forEach(([name, qty]) => { const f = FOODS.find(x => x.n === name), gr = qty * (f.tbsp || 15); g += gr; f.k.forEach((v, i) => { k[i] += v * gr / 100; }); });
  return { n, a, k: k.map(v => +(v / g * 100).toFixed(1)), unit: +g.toFixed(1), unitName: "porsiyon" };
}
// Yoğurtlu lor: 3 yemek kaşığı yoğurt + 2,5 yemek kaşığı lor = 1 porsiyon
FOODS.push(mixFood("yoğurtlu lor", ["yoğurtlu lor", "lorlu yoğurt", "yoğurt lor"], [["yoğurt", 3], ["lor peyniri", 2.5]]));
const UNITS = "gram|gr|g|ml|adet|dilim|kase|bardak|porsiyon|yemek kaşığı|tatlı kaşığı|çay kaşığı|kutu|fincan|kare|ölçek";
const WORD_NUM = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5 };

// Tam eşleşme: besin adı (takma adlarından biri) tüm ifadeyi karşılamalı. Fazladan kelime varsa
// ("ekmek arası tavuk", "yumurta salatası") besin sessizce yutulmaz; ifade `missing`e düşer ve yapay zekâya gider.
function findFood(name, extra = []) {
  const words = name.split(/\s+/).filter(Boolean);
  while (words.length > 1 && FILLER.has(words[0])) words.shift();
  while (words.length > 1 && FILLER.has(words[words.length - 1])) words.pop();
  const n = words.join(" ");
  return extra.find(f => f.a.includes(n)) || FOODS.find(f => f.a.includes(n)) || null;
}

// "2 yumurta, 150 g tavuk, 1 dilim ekmek" gibi metni parçalar. Bulunamayanları döndürür.
// extra: kullanıcının kendi besinleri (önce bunlara bakılır). pp:true ise k değerleri 100 g değil 1 porsiyon başınadır.
export function parseMeal(text, extra = []) {
  const parts = text.split(/[,\n;+]| ve /).map(s => s.trim()).filter(Boolean);
  const found = [], missing = [];
  for (const p of parts) {
    // "bir bardak süt" -> "1 bardak süt"; "yarım bardak süt" -> "0.5 bardak süt" ("yarım ekmek" belirsiz, dokunulmaz)
    const t = norm(p)
      .replace(new RegExp(`^yarım\\s+(?=(?:${UNITS})(?:\\s|$))`), "0.5 ")
      .replace(/^(bir|iki|üç|dört|beş)\s+/, (_, w) => WORD_NUM[w] + " ");
    const m = t.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)?\\s*((?:${UNITS})(?=\\s|$))?\\s*(.+)$`));
    if (!m) { missing.push(p); continue; }
    const qty = m[1] ? parseFloat(m[1].replace(",", ".")) : 1;
    const unit = m[2] || "";
    const name = m[3].replace(/^(tane|adet)\s+/, "").trim();
    const food = findFood(name, extra);
    if (!food) { missing.push(p); continue; }
    if (food.pp) {
      if (["g", "gr", "gram", "ml"].includes(unit)) { missing.push(p); continue; } // porsiyonluk besin gramla hesaplanamaz
      const q = qty;
      found.push({ name: food.n, grams: 0, unit: 1, unitName: "porsiyon", desc: `${q} ${unit || "porsiyon"}`, kcal: Math.round(food.k[0] * q), p: +(food.k[1] * q).toFixed(1), c: +(food.k[2] * q).toFixed(1), f: +(food.k[3] * q).toFixed(1) });
      continue;
    }
    // Besinin kendi birimi (ör. "kase") yerine başka bir ölçü yazıldıysa ("5 yemek kaşığı yoğurt") ortalama gramı kullan
    // Besinin kendi birimi olmayan ve ortalama gramı bilinmeyen bir ölçü ("1 dilim avokado", "1 kase ekmek") tam porsiyona
    // düşürülmez; yapay zekâ tahminine gönderilir. "adet"/"porsiyon" besinin kendi tipik ölçüsü sayılır.
    if (unit && !["g", "gr", "gram", "ml", "adet", "porsiyon"].includes(unit) && unit !== food.unitName && !SPOON[unit] && !GENERIC_G[unit]) { missing.push(p); continue; }
    const gPer = SPOON[unit] ? (food.tbsp || 15) * SPOON[unit] : unit && unit !== food.unitName && GENERIC_G[unit] ? GENERIC_G[unit] : food.unit;
    const grams = +(["g", "gr", "gram", "ml"].includes(unit) ? qty : qty * gPer).toFixed(1);
    const r = grams / 100;
    found.push({
      name: food.n, grams, unit: food.unit, unitName: food.unitName,
      desc: ["g", "gr", "gram", "ml"].includes(unit) ? `${qty} g` : `${qty} ${unit || food.unitName}`,
      kcal: Math.round(food.k[0] * r), p: +(food.k[1] * r).toFixed(1), c: +(food.k[2] * r).toFixed(1), f: +(food.k[3] * r).toFixed(1)
    });
  }
  return { found, missing };
}

// Yazarken öneri: besin adı/takma adı sorguyla başlıyorsa (kullanıcının kendi besinleri önce)
export function suggestFoods(q, extra = [], max = 6) {
  q = norm(q); if (q.length < 2) return [];
  const out = [];
  for (const mode of ["startsWith", "includes"]) { // önce başı eşleşenler, sonra içinde geçenler
    for (const f of [...extra, ...FOODS]) {
      const al = f.a.find(a => a[mode](q));
      if (al && !out.some(o => o.name === al)) out.push({ name: al, hint: f.pp ? "1 porsiyon" : `1 ${f.unitName}`, custom: !!f.pp });
      if (out.length >= max) return out;
    }
  }
  return out;
}
