// Ekipmana göre evde spor planı üretici.
export const EQUIPMENT = [
  { id: "none", label: "Ekipmansız" },
  { id: "dumbbell", label: "Dambıl" },
  { id: "band", label: "Direnç bandı" },
  { id: "bar", label: "Barfiks çubuğu" },
  { id: "mat", label: "Mat" },
  { id: "chair", label: "Sandalye / basamak" }
];

// need: gereken ekipman (boş = ekipmansız yapılabilir)
const EX = {
  push: [
    { n: "Şınav (dizli veya normal)", d: "3 x 8-15", need: [] },
    { n: "Dambıl göğüs presi (yerde)", d: "3 x 10-12", need: ["dumbbell"] },
    { n: "Dambıl omuz presi", d: "3 x 10-12", need: ["dumbbell"] },
    { n: "Bant ile göğüs itiş", d: "3 x 12-15", need: ["band"] },
    { n: "Sandalyede dips", d: "3 x 8-12", need: ["chair"] }
  ],
  pull: [
    { n: "Dambıl tek kol kürek çekiş", d: "3 x 10-12 (her kol)", need: ["dumbbell"] },
    { n: "Bant ile kürek çekiş", d: "3 x 12-15", need: ["band"] },
    { n: "Barfiks (veya negatif)", d: "3 x 3-8", need: ["bar"] },
    { n: "Superman (yüzüstü sırt kaldırma)", d: "3 x 12", need: [] },
    { n: "Dambıl biceps curl", d: "3 x 10-12", need: ["dumbbell"] }
  ],
  legs: [
    { n: "Squat (vücut ağırlığı)", d: "3 x 15-20", need: [] },
    { n: "Goblet squat (dambıl)", d: "3 x 10-15", need: ["dumbbell"] },
    { n: "Lunge (yürüyerek veya yerinde)", d: "3 x 10 (her bacak)", need: [] },
    { n: "Rumen deadlift (dambıl)", d: "3 x 10-12", need: ["dumbbell"] },
    { n: "Sandalyeye step-up", d: "3 x 10 (her bacak)", need: ["chair"] },
    { n: "Glute bridge", d: "3 x 15", need: [] },
    { n: "Baldır kaldırma", d: "3 x 20", need: [] }
  ],
  core: [
    { n: "Plank", d: "3 x 30-45 sn", need: [] },
    { n: "Crunch", d: "3 x 15", need: [] },
    { n: "Bisiklet crunch", d: "3 x 20", need: [] },
    { n: "Dead bug", d: "3 x 10 (her yan)", need: [] },
    { n: "Rus twist (dambıl ile veya ağırlıksız)", d: "3 x 20", need: [] }
  ],
  // Dışarı çıkıp yürüyemeyenler için içeride kardiyo
  cardio: [
    { n: "Yerinde tempolu yürüyüş (diz yüksek)", d: "10-20 dk", need: [] },
    { n: "Jumping jack", d: "4 x 30 sn", need: [] },
    { n: "Gölge boks", d: "5 x 1 dk", need: [] },
    { n: "Dağcı hareketi (mountain climber)", d: "4 x 30 sn", need: [] },
    { n: "Sandalye / basamak step tempo", d: "10 dk", need: ["chair"] },
    { n: "Dambıl ile thruster", d: "4 x 10", need: ["dumbbell"] }
  ]
};

const has = (ex, owned) => ex.need.every(x => owned.includes(x));
const pick = (list, owned, n, seed) => {
  const ok = list.filter(e => has(e, owned));
  const out = [];
  for (let i = 0; i < ok.length && out.length < n; i++) out.push(ok[(i + seed) % ok.length]);
  return out;
};

const WARM = "Isınma: 5 dk eklem hareketi + hafif tempo. Soğuma: 5 dk esneme.";

export function buildPlan({ equipment, days, level, walkOutside, goal }) {
  const owned = equipment || [];
  const nEx = level === "beginner" ? 3 : level === "intermediate" ? 4 : 5;
  const templates = {
    2: [["Tüm vücut A", ["push", "legs", "core"]], ["Tüm vücut B", ["pull", "legs", "cardio"]]],
    3: [["Tüm vücut A", ["push", "legs", "core"]], ["Tüm vücut B", ["pull", "legs", "cardio"]], ["Tüm vücut C", ["push", "pull", "core"]]],
    4: [["Üst vücut", ["push", "pull"]], ["Alt vücut + core", ["legs", "core"]], ["Üst vücut", ["pull", "push"]], ["Alt vücut + kardiyo", ["legs", "cardio"]]],
    5: [["İtiş + core", ["push", "core"]], ["Alt vücut", ["legs"]], ["Çekiş + core", ["pull", "core"]], ["Kardiyo + bacak", ["cardio", "legs"]], ["Tüm vücut", ["push", "pull", "legs"]]]
  };
  const t = templates[Math.min(5, Math.max(2, days))];
  return t.map(([title, groups], i) => {
    const exercises = [];
    groups.forEach(g => {
      const per = groups.length === 1 ? nEx + 1 : Math.max(2, Math.round(nEx / groups.length) + (g === "cardio" ? 0 : 1));
      exercises.push(...pick(EX[g], owned, per, i));
    });
    // Dışarıda yürüyemiyorsa içeride kardiyo ekle (hedef kilo vermekse veya her zaman kısa)
    if (!walkOutside && !groups.includes("cardio")) {
      exercises.push({ n: "İç mekân kardiyo: yerinde tempolu yürüyüş", d: goal === "lose" ? "15-20 dk" : "10 dk", need: [] });
    }
    return { day: i + 1, title, exercises, note: WARM };
  });
}
// Kütüphane için: hareket adı → gereken ekipman kimlikleri
export const HOME_NEEDS = Object.fromEntries(Object.values(EX).flat().map(e => [e.n, e.need]));
