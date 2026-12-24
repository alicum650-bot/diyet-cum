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
  { id: "k2", meal: "kahvalti", name: "Peynirli yumurta tabağı", type: "Protein ağırlıklı", tags: ["vejetaryen", "akdeniz"], time: 10,
    ing: [I("yumurta", 110), I("beyaz peynir", 40), I("tam buğday ekmeği", 60), I("domates", 120), I("salatalık", 100), I("zeytin", 20)],
    steps: ["Yumurtaları 8 dk haşla veya az yağda pişir.", "Peynir, domates, salatalık ve zeytini tabağa diz.", "Ekmekle birlikte servis et."] },
  { id: "k3", meal: "kahvalti", name: "Lorlu pratik tabak", type: "Hızlı / pratik", tags: ["vejetaryen", "akdeniz"], time: 3,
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
  { id: "r1", meal: "ara", name: "Yoğurt ve ceviz", type: "Protein", tags: ["vejetaryen", "glutensiz", "akdeniz"], time: 2,
    ing: [I("yoğurt", 150), I("ceviz", 10)],
    steps: ["Yoğurdu kaseye al, cevizi üstüne kır."] },
  { id: "r2", meal: "ara", name: "Elma ve fıstık ezmesi", type: "Şeker dengesi", tags: ["vegan", "glutensiz", "laktozsuz"], time: 2,
    ing: [I("elma", 180), I("fıstık ezmesi", 16)],
    steps: ["Elmayı dilimle.", "Fıstık ezmesine batırarak ye."] },
  { id: "r3", meal: "ara", name: "Humus ve havuç", type: "Hafif", tags: ["vegan", "glutensiz", "laktozsuz", "akdeniz"], time: 3,
    ing: [I("humus", 60), I("havuç", 140)],
    steps: ["Havucu çubuk çubuk doğra.", "Humusa batırarak ye."] },
  { id: "r4", meal: "ara", name: "Kefir ve badem", type: "Protein", tags: ["vejetaryen", "glutensiz"], time: 1,
    ing: [I("kefir", 200), I("badem", 15)],
    steps: ["Kefiri bardağa doldur, yanında bademle tüket."] },
  { id: "k5", meal: "kahvalti", name: "Menemen (az yağlı)", type: "Protein ağırlıklı", tags: ["vejetaryen", "laktozsuz", "akdeniz"], time: 12,
    ing: [I("yumurta", 110), I("domates", 200), I("biber", 60), I("zeytinyağı", 8), I("tam buğday ekmeği", 30)],
    steps: ["Zeytinyağında biberi 2 dk kavur, rendelenmiş veya doğranmış domatesi ekle.", "Su çekene kadar 5 dk pişir.", "Yumurtaları kır, hafifçe karıştırarak 2-3 dk pişir; ekmekle servis et."] },
  { id: "k6", meal: "kahvalti", name: "Avokadolu yumurta", type: "Protein ağırlıklı (keto)", tags: ["vejetaryen", "glutensiz", "laktozsuz", "keto", "akdeniz"], time: 8,
    ing: [I("yumurta", 110), I("avokado", 75), I("domates", 100), I("zeytinyağı", 5)],
    steps: ["Yumurtaları zeytinyağında sahanda veya 7 dk haşlayarak pişir.", "Avokadoyu dilimle, domatesi doğra.", "Hepsini tabakta birleştir, tuz ve karabiber ekle."] },
  { id: "k7", meal: "kahvalti", name: "Süzme yoğurt, çilek ve chia", type: "Hızlı / pratik", tags: ["vejetaryen", "glutensiz", "akdeniz"], time: 4,
    ing: [I("süzme yoğurt", 150), I("çilek", 100), I("chia tohumu", 12), I("ceviz", 10)],
    steps: ["Süzme yoğurdu kaseye al.", "Çilekleri dilimleyip üstüne diz.", "Chia ve cevizi serp."] },
  { id: "k8", meal: "kahvalti", name: "Muzlu yulaf pankek", type: "Karbonhidrat ağırlıklı", tags: ["vejetaryen", "laktozsuz"], time: 15,
    ing: [I("yulaf ezmesi", 50), I("yumurta", 55), I("muz", 100), I("bal", 10)],
    steps: ["Yulaf, yumurta ve muzu blenderdan geçir ya da çatalla ez.", "Yapışmaz tavada iki yüzünü 2-3 dk pişir.", "Üstüne bal gezdir."] },
  { id: "k9", meal: "kahvalti", name: "Chia pudingi (gece hazırlık)", type: "Hızlı / pratik (vegan)", tags: ["vegan", "glutensiz", "laktozsuz"], time: 5,
    ing: [I("chia tohumu", 30), I("soya sütü (şekersiz)", 200), I("çilek", 100), I("pekmez", 10)],
    steps: ["Chia ve soya sütünü karıştır, buzdolabında en az 4 saat (tercihen gece) beklet.", "Sabah çilekleri doğrayıp üstüne ekle.", "Pekmezi gezdirip servis et."] },
  { id: "k10", meal: "kahvalti", name: "Mantarlı ıspanaklı omlet", type: "Protein ağırlıklı (keto)", tags: ["vejetaryen", "glutensiz", "keto"], time: 10,
    ing: [I("yumurta", 165), I("mantar", 80), I("ıspanak", 50), I("kaşar peyniri", 20), I("zeytinyağı", 5)],
    steps: ["Mantarı zeytinyağında 3 dk sotele, ıspanağı ekleyip soldur.", "Çırpılmış yumurtayı üstüne dök.", "Kaşarı serpip kapağı kapatarak 3-4 dk pişir."] },
  { id: "o5", meal: "ogle", name: "Mercimekli sebze bowl", type: "Protein + karbonhidrat (vegan)", tags: ["vegan", "glutensiz", "laktozsuz", "akdeniz"], time: 20,
    ing: [I("mercimek (haşlanmış)", 150), I("esmer pirinç pilavı", 120), I("havuç", 70), I("ıspanak", 50), I("zeytinyağı", 8)],
    steps: ["Mercimeği ve esmer pirinci haşla (ya da önceden hazır olanı kullan).", "Havucu rendele, ıspanağı doğra.", "Hepsini kaseye alıp zeytinyağı ve limonla karıştır."] },
  { id: "o6", meal: "ogle", name: "Hindi göğüslü dürüm", type: "Hızlı / pratik", tags: ["laktozsuz"], time: 10,
    ing: [I("tam buğday tortilla", 90), I("hindi göğsü (pişmiş)", 100), I("marul", 50), I("domates", 80), I("humus", 30)],
    steps: ["Tortillanın üzerine humusu sür.", "Hindi dilimlerini, marulu ve domatesi diz.", "Sıkıca sarıp ikiye böl."] },
  { id: "o7", meal: "ogle", name: "Izgara köfte ve sebze", type: "Protein ağırlıklı (keto)", tags: ["glutensiz", "laktozsuz", "keto"], time: 25,
    ing: [I("dana kıyma (pişmiş)", 120), I("kabak", 150), I("biber", 60), I("domates", 100), I("zeytinyağı", 8)],
    steps: ["Kıymayı tuz, karabiber ve kimyonla yoğurup köfte şekli ver (ekmek içi koyma).", "Izgarada veya tavada her iki yüzünü pişir.", "Kabak, biber ve domatesi zeytinyağıyla ızgarala; yanına koy."] },
  { id: "o8", meal: "ogle", name: "Ton balıklı tam buğday makarna salatası", type: "Hızlı / pratik", tags: ["laktozsuz"], time: 12,
    ing: [I("tam buğday makarna (pişmiş)", 150), I("ton balığı (konserve, süzülmüş)", 80), I("domates", 120), I("mısır (haşlanmış)", 50), I("zeytinyağı", 8)],
    steps: ["Makarnayı haşla, soğut.", "Ton, doğranmış domates ve mısırı ekle.", "Zeytinyağı, limon ve tuzla karıştır."] },
  { id: "o9", meal: "ogle", name: "Nohutlu ıspanak", type: "Protein + karbonhidrat (vegan)", tags: ["vegan", "glutensiz", "laktozsuz", "akdeniz"], time: 25,
    ing: [I("nohut (haşlanmış)", 150), I("ıspanak", 150), I("soğan", 50), I("zeytinyağı", 10)],
    steps: ["Soğanı zeytinyağında pembeleşene kadar kavur.", "Ispanağı ekleyip 4-5 dk pişir.", "Haşlanmış nohutu katıp 5 dk daha pişir, limonla servis et."] },
  { id: "o10", meal: "ogle", name: "Tavuklu sezar salata", type: "Hızlı / pratik (keto)", tags: ["glutensiz", "keto"], time: 12,
    ing: [I("tavuk göğsü (pişmiş)", 130), I("marul", 100), I("kaşar peyniri", 20), I("zeytinyağı", 12), I("zeytin", 20)],
    steps: ["Tavuğu baharatla ızgara yap, şeritler halinde kes.", "Marulu doğra, kaşarı rendele.", "Hepsini zeytinyağı ve limonla karıştır."] },
  { id: "a5", meal: "aksam", name: "Fırında levrek ve patlıcan", type: "Protein ağırlıklı (keto)", tags: ["glutensiz", "laktozsuz", "keto", "akdeniz"], time: 30,
    ing: [I("levrek (pişmiş)", 150), I("patlıcan", 150), I("domates", 100), I("zeytinyağı", 10)],
    steps: ["Fırını 200°C'ye ısıt.", "Dilimlenmiş patlıcan ve domatesi tepsiye diz, zeytinyağı ve baharat ekle.", "Levreği üstüne yerleştirip 20-25 dk pişir."] },
  { id: "a6", meal: "aksam", name: "Dana etli sebze sote", type: "Protein ağırlıklı (keto)", tags: ["glutensiz", "laktozsuz", "keto"], time: 20,
    ing: [I("dana eti (yağsız, pişmiş)", 120), I("brokoli", 100), I("mantar", 80), I("biber", 60), I("zeytinyağı", 8)],
    steps: ["Eti ince şeritler halinde kes, yüksek ateşte 3-4 dk kavur, kenara al.", "Zeytinyağında brokoli, mantar ve biberi 5 dk sotele.", "Eti geri ekle, baharatla 1-2 dk daha karıştır."] },
  { id: "a7", meal: "aksam", name: "Zeytinyağlı taze fasulye + bulgur", type: "Karbonhidrat ağırlıklı (vegan)", tags: ["vegan", "laktozsuz", "akdeniz"], time: 35,
    ing: [I("taze fasulye", 200), I("domates", 100), I("soğan", 50), I("zeytinyağı", 15), I("bulgur pilavı", 100)],
    steps: ["Soğanı zeytinyağında kavur, doğranmış fasulyeyi ekle.", "Domates ve yarım bardak su ekleyip kısık ateşte 25 dk pişir.", "Bulgur pilavıyla servis et."] },
  { id: "a8", meal: "aksam", name: "Mantarlı tavuk + esmer pilav", type: "Protein + karbonhidrat", tags: ["glutensiz", "laktozsuz"], time: 25,
    ing: [I("tavuk göğsü (pişmiş)", 130), I("mantar", 100), I("esmer pirinç pilavı", 150), I("zeytinyağı", 8)],
    steps: ["Tavuğu küp küp doğra, zeytinyağında 6-7 dk pişir.", "Mantarları ekleyip su salıp çekene kadar kavur.", "Esmer pilavla servis et."] },
  { id: "a9", meal: "aksam", name: "Tofu ve sebze wok", type: "Hızlı / pratik (vegan)", tags: ["vegan", "glutensiz", "laktozsuz"], time: 15,
    ing: [I("tofu", 200), I("brokoli", 100), I("havuç", 70), I("biber", 60), I("zeytinyağı", 10), I("esmer pirinç pilavı", 100)],
    steps: ["Tofuyu küp küp doğrayıp zeytinyağında altın rengi olana kadar kavur.", "Brokoli, havuç ve biberi ekleyip yüksek ateşte 4-5 dk çevir.", "Baharatla tatlandırıp esmer pilavla servis et."] },
  { id: "a10", meal: "aksam", name: "Karnabahar püreli hindi", type: "Protein ağırlıklı (keto)", tags: ["glutensiz", "keto"], time: 25,
    ing: [I("hindi göğsü (pişmiş)", 150), I("karnabahar", 200), I("tereyağı", 10), I("zeytinyağı", 5)],
    steps: ["Karnabaharı 10-12 dk haşla, süzüp tereyağıyla püre yap.", "Hindiyi zeytinyağıyla baharatlayıp tavada pişir.", "Püreyle birlikte servis et."] },
  { id: "r5", meal: "ara", name: "Haşlanmış yumurta ve salatalık", type: "Protein", tags: ["vejetaryen", "glutensiz", "laktozsuz", "keto"], time: 10,
    ing: [I("yumurta", 110), I("salatalık", 100)],
    steps: ["Yumurtaları 8-9 dk haşla, soğutup kabuğunu soy.", "Salatalıkla birlikte tuzlayarak ye."] },
  { id: "r6", meal: "ara", name: "Ceviz ve badem", type: "Hafif (keto)", tags: ["vegan", "glutensiz", "laktozsuz", "keto", "akdeniz"], time: 1,
    ing: [I("ceviz", 15), I("badem", 15)],
    steps: ["Cevizi ve bademi bir avuç kadar tart/ölç ve ye."] },
  { id: "r7", meal: "ara", name: "Çilekli süzme yoğurt", type: "Protein", tags: ["vejetaryen", "glutensiz"], time: 3,
    ing: [I("süzme yoğurt", 120), I("çilek", 80)],
    steps: ["Yoğurdu kaseye al, doğranmış çilekleri ekle."] },
  { id: "r8", meal: "ara", name: "Muzlu protein shake", type: "Protein", tags: ["vejetaryen", "glutensiz"], time: 3,
    ing: [I("protein tozu", 30), I("süt", 200), I("muz", 60)],
    steps: ["Protein tozu, süt ve muzu blenderdan geçir."] },
  { id: "r9", meal: "ara", name: "Hurma ve badem", type: "Enerji", tags: ["vegan", "glutensiz", "laktozsuz", "akdeniz"], time: 1,
    ing: [I("hurma", 24), I("badem", 12)],
    steps: ["Hurmanın çekirdeğini çıkar, içine bademi koy."] },
  { id: "r10", meal: "ara", name: "Avokado dilimleri ve zeytin", type: "Hafif (keto)", tags: ["vegan", "glutensiz", "laktozsuz", "keto", "akdeniz"], time: 3,
    ing: [I("avokado", 75), I("zeytin", 20)],
    steps: ["Avokadoyu dilimle, tuz ve limon sık.", "Zeytinle birlikte ye."] },
  { id: "k11", meal: "kahvalti", name: "Tahin pekmezli ekmek ve meyve", type: "Karbonhidrat ağırlıklı (vegan)", tags: ["vegan", "laktozsuz"], time: 4,
    ing: [I("tam buğday ekmeği", 60), I("tahin", 15), I("pekmez", 15), I("portakal", 180)],
    steps: ["Ekmek dilimlerine tahini sür.", "Üzerine pekmez gezdir.", "Portakalı yanında yiyip servis et."] },
  { id: "k12", meal: "kahvalti", name: "Bitkisel sütlü yulaf kasesi", type: "Karbonhidrat ağırlıklı (vegan)", tags: ["vegan", "laktozsuz"], time: 5,
    ing: [I("yulaf ezmesi", 50), I("soya sütü (şekersiz)", 200), I("muz", 100), I("ceviz", 10)],
    steps: ["Yulaf ve soya sütünü kaseye koy, mikrodalgada 2 dk ısıt (ya da gece bekletip soğuk ye).", "Muzu dilimleyip ekle.", "Cevizi kırıp üstüne serp."] },
  { id: "o11", meal: "ogle", name: "Yumurtalı ıspanaklı dürüm", type: "Hızlı / pratik", tags: ["vejetaryen"], time: 12,
    ing: [I("tam buğday tortilla", 90), I("yumurta", 110), I("ıspanak", 50), I("beyaz peynir", 30)],
    steps: ["Yumurtayı çırpıp ıspanakla birlikte tavada 3 dk pişir.", "Tortillanın üstüne koy, peyniri ufala.", "Sıkıca sarıp ikiye böl."] },
  { id: "a11", meal: "aksam", name: "Ispanaklı lorlu makarna", type: "Hızlı / pratik", tags: ["vejetaryen"], time: 15,
    ing: [I("tam buğday makarna (pişmiş)", 150), I("lor peyniri", 80), I("ıspanak", 100), I("zeytinyağı", 8)],
    steps: ["Makarnayı haşla.", "Ispanağı zeytinyağında 2 dk soldur.", "Makarna, ıspanak ve ufalanmış lor peynirini karıştır."] }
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

// ---- Genişletilmiş besinler: market kategorisi ve çiğ/kuru dönüşümü ----
CAT["Sebze ve meyve"].push("çilek", "üzüm", "armut", "karpuz", "şeftali", "kivi", "limon", "taze fasulye", "patlıcan", "karnabahar", "mantar", "beyaz lahana", "tatlı patates (fırında)", "mısır (haşlanmış)", "bezelye (haşlanmış)");
CAT["Et, balık, süt ürünleri, yumurta"].push("tereyağı", "yumurta akı", "hindi göğsü (pişmiş)", "levrek (pişmiş)", "dana eti (yağsız, pişmiş)", "sucuk", "süzme yoğurt", "kaşar peyniri", "labne", "dana kıyma (pişmiş)", "soya sütü (şekersiz)", "protein tozu");
CAT["Tahıl, bakliyat, ekmek"].push("mercimek (haşlanmış)", "barbunya (haşlanmış)", "esmer pirinç pilavı", "karabuğday (pişmiş)", "tam buğday makarna (pişmiş)", "tam buğday tortilla");
Object.assign(RAW, {
  "hindi göğsü (pişmiş)": [1.35, "hindi göğsü (çiğ)"], "levrek (pişmiş)": [1.25, "levrek (çiğ)"],
  "dana eti (yağsız, pişmiş)": [1.35, "dana eti (çiğ)"], "dana kıyma (pişmiş)": [1.35, "dana kıyma (çiğ)"],
  "mercimek (haşlanmış)": [0.4, "yeşil mercimek (kuru)"], "esmer pirinç pilavı": [0.4, "esmer pirinç (kuru)"],
  "tam buğday makarna (pişmiş)": [0.45, "tam buğday makarna (kuru)"], "karabuğday (pişmiş)": [0.4, "karabuğday (kuru)"],
  "barbunya (haşlanmış)": [0.4, "barbunya (kuru)"]
});

// ---------- Akıllı öneri: kalan kalori ve protein açığına göre ----------
const SLOT_SHARE = { kahvalti: 0.3, ogle: 0.5, aksam: 1, ara: 0.2 };
export function suggestMenus({ slot, remKcal, remP = 0, diet = "all", dislikes = [], fridge = [], max = 3 }) {
  const dl = dislikes.map(x => String(x).toLocaleLowerCase("tr").trim()).filter(Boolean);
  const own = new Set(fridge);
  const target = Math.max(remKcal, 0) * (SLOT_SHARE[slot] ?? 1);
  const rows = MENUS.filter(m => m.meal === slot && dietOk(m, diet)
    && !dl.some(d => m.name.toLocaleLowerCase("tr").includes(d) || m.ing.some(i => i.n.toLocaleLowerCase("tr").includes(d))))
    .map(m => ({ menu: m, mc: macros(m) }))
    .filter(r => r.mc.kcal <= remKcal + 30)
    .map(r => {
      const need = r.menu.ing.filter(i => !STAPLES.includes(i.n)), have = need.filter(i => own.has(i.n));
      const ratio = need.length ? have.length / need.length : 0;
      const pShare = remP > 0 ? Math.min(r.mc.p / remP, 1) : 0;
      const score = -Math.abs(r.mc.kcal - target) / 100 + pShare * 2 + (own.size ? ratio * 1.5 : 0);
      const why = [];
      if (remP > 10) why.push(`protein açığının %${Math.round(pShare * 100)}'ini kapatır`);
      if (own.size && ratio >= 0.5) why.push(`buzdolabındaki malzemelerle %${Math.round(ratio * 100)} uyumlu`);
      return { ...r, score, why };
    })
    .sort((a, b) => b.score - a.score || a.menu.name.localeCompare(b.menu.name, "tr"));
  return rows.slice(0, max);
}
