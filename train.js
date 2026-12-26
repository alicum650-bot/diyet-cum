// Spor modülü: saf mantık (DOM yok, test edilebilir). Programlar, egzersiz kütüphanesi ve antrenman oturumları.
// Mevcut S.myProgram, S.lifts ve evde otomatik plan değiştirilmez; bu modül onların yanına eklenir.

export const CATEGORIES = ["Göğüs", "Sırt", "Omuz", "Biceps", "Triceps", "Ön bacak", "Arka bacak", "Kalça", "Karın", "Kardiyo", "Tüm vücut"];
export const TYPES = ["Güç", "Vücut ağırlığı", "Kardiyo", "Esneklik"];
export const LEVELS = ["Başlangıç", "Orta", "İleri"];
export const WEEKDAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
// Karşılaştırma anahtarı: Türkçe küçük harf, ı=i katlanır (LANDMINE ile Landmine aynı sayılır)
export const norm = s => String(s == null ? "" : s).trim().toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/\s+/g, " ");
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const KEYRE = /^\d{4}-\d{2}-\d{2}$/;
const clampStr = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

// Kas grubu metninden kategori (önce ilk kas, bulunamazsa tümü, sonra ada bakılır)
export function catOf(muscle, name = "") {
  const first = norm(String(muscle).split(" · ")[0]), all = norm(muscle), nm = norm(name);
  const rules = [["Triceps", /arka kol|triceps/], ["Biceps", /biceps|ön kol/], ["Göğüs", /göğüs/], ["Sırt", /sirt|kanat|^bel$/], ["Omuz", /omuz/], ["Ön bacak", /ön bacak|quadriceps|^bacak$|baldir/],
    ["Arka bacak", /arka bacak|hamstring/], ["Kalça", /kalça/], ["Karın", /karin/], ["Kardiyo", /kardiyo|^kalp/], ["Tüm vücut", /tüm vücut/]];
  for (const src of [first, all, nm]) for (const [c, re] of rules) if (re.test(src)) return c;
  return "Tüm vücut";
}

// Ek hareketler: yalnızca mevcut kütüphanede olmayan adlar eklenir (tekrar oluşmaz)
const EXTRA = [
  ["Hip thrust (dambıl)", "Kalça", "Kalça · Arka bacak", "Güç", "Sırtını sıraya yasla, dambılı kalçana koy. Kalçayı sıkarak yukarı it, üstte 1 saniye bekle.", ["dumbbell"], "Orta"],
  ["Bantlı kalça geri tekme", "Kalça", "Kalça", "Güç", "Dört ayak pozisyonunda bandı ayağına tak, kalçayı sıkarak bacağı geriye uzat; belini kavislendirme.", ["band"], "Başlangıç"],
  ["Dambıl çekiç curl", "Biceps", "Biceps · Ön kol", "Güç", "Avuç içleri birbirine bakacak şekilde dambılı omuza kaldır, dirsekleri sabit tut.", ["dumbbell"], "Başlangıç"],
  ["Burpee", "Tüm vücut", "Tüm vücut", "Kardiyo", "Çömel, ellerini yere koy, bacakları geriye at, şınav pozisyonundan geri toplan ve zıpla. Tempoyu seviyene göre ayarla.", [], "Orta"],
  ["Mountain climber", "Tüm vücut", "Karın · Omuz · Bacak", "Kardiyo", "Şınav pozisyonunda dizleri sırayla göğse çek; kalça omuzla aynı hizada kalsın.", [], "Başlangıç"],
  ["Koşu bandı", "Kardiyo", "Kalp-damar · Bacak", "Kardiyo", "Rahat konuşabileceğin tempoda başla, süreyi kademeli artır.", [], "Başlangıç"],
  ["Sabit bisiklet", "Kardiyo", "Kalp-damar · Ön bacak", "Kardiyo", "Selenin yüksekliğini diz hafif bükülü kalacak şekilde ayarla; tempoyu kademeli artır.", [], "Başlangıç"],
  ["İp atlama", "Kardiyo", "Kalp-damar · Baldır", "Kardiyo", "Bileklerle çevir, küçük zıplamalarla başla; dizlerini yumuşak tut.", [], "Orta"],
  ["Esneme (tüm vücut)", "Tüm vücut", "Esneklik", "Esneklik", "Ağrı hissetmeden, her pozisyonda 20–30 saniye nefes alarak bekle.", [], "Başlangıç"]
];

// Mevcut hareket bilgilerinden (ev + salon) türetilen, tekrarsız kütüphane
export function buildLibrary({ exinfo = {}, gyminfo = {}, needs = {}, equipLabels = {}, eximg = {} } = {}) {
  const out = [], seen = new Set();
  const add = x => { const k = norm(x.n); if (!k || seen.has(k)) return; seen.add(k); out.push({ ...x, id: "lib:" + k, builtin: true }); };
  const equipOf = list => !list || !list.length ? "Ekipmansız" : list.map(i => equipLabels[i] || i).join(", ");
  for (const [n, v] of Object.entries(exinfo)) {
    const cat = catOf(v.m, n), cardio = cat === "Kardiyo";
    add({ n, cat, muscle: v.m, type: cardio ? "Kardiyo" : (needs[n] && needs[n].length ? "Güç" : "Vücut ağırlığı"), desc: v.t, equip: equipOf(needs[n]), level: "Başlangıç", img: eximg[norm(n)] || null });
  }
  for (const [n, v] of Object.entries(gyminfo)) {
    const cat = catOf(v.m, n);
    add({ n: cap(n), cat, muscle: v.m, type: cat === "Kardiyo" ? "Kardiyo" : "Güç", desc: v.t + (v.h ? " Sık hata: " + v.h : ""), equip: "Salon aleti", level: "Orta", img: eximg[norm(n)] || null });
  }
  for (const [n, cat, muscle, type, desc, need, level] of EXTRA) add({ n, cat, muscle, type, desc, equip: equipOf(need), level, img: null });
  return out;
}

export const allExercises = (lib, custom = []) => [...lib, ...custom];
export const findExercise = (lib, custom, name) => allExercises(lib, custom).find(e => norm(e.n) === norm(name)) || null;

// Kendi egzersizini ekle: ad zorunlu; kütüphanede/özel listede aynı ad varsa reddedilir
export function validateCustom(raw, lib, custom, id) {
  const errors = [], n = clampStr(raw.n, 60);
  if (!n) errors.push("Hareket adı gerekli");
  else if (findExercise(lib, custom, n)) errors.push("Bu hareket zaten kütüphanede var");
  const cat = CATEGORIES.includes(raw.cat) ? raw.cat : null; if (!cat) errors.push("Kategori seç");
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors, value: { id: id || "cx:" + norm(n), n, cat, muscle: clampStr(raw.muscle, 80) || cat, type: TYPES.includes(raw.type) ? raw.type : "Güç", desc: clampStr(raw.desc, 300), equip: clampStr(raw.equip, 60) || "Belirtilmedi", level: LEVELS.includes(raw.level) ? raw.level : "Başlangıç", img: null, builtin: false } };
}

// ---- Programlar: week[0..6] = Pazartesi..Pazar; her öğe {n, s (set/tekrar metni), rest (sn|null), note}
export const emptyWeek = () => Array.from({ length: 7 }, () => []);
export function newProgram({ id, name, desc = "", now, week }) {
  return { id, name: clampStr(name, 60) || "Yeni program", desc: clampStr(desc, 300), active: true, createdAt: now, updatedAt: now, week: week || emptyWeek() };
}
const mkItem = (n, s = "3 Set 12 Tekrar", rest = 60, note = "") => ({ n, s, rest, note });
export function addExercise(p, wd, item, now) { p.week[wd].push(mkItem(item.n, item.s, item.rest, item.note)); p.updatedAt = now; }
export function removeExercise(p, wd, i, now) { const [x] = p.week[wd].splice(i, 1); p.updatedAt = now; return x; }
export function moveExercise(p, wd, i, dir, now) {
  const a = p.week[wd], j = i + dir; if (j < 0 || j >= a.length) return false;
  [a[i], a[j]] = [a[j], a[i]]; p.updatedAt = now; return true;
}
export function copyProgram(p, id, now, programs) {
  const names = new Set(programs.map(x => norm(x.name))); let name = p.name + " (kopya)", k = 2;
  while (names.has(norm(name))) name = `${p.name} (kopya ${k++})`;
  return { ...JSON.parse(JSON.stringify(p)), id, name: name.slice(0, 60), active: false, createdAt: now, updatedAt: now };
}
export const setActive = (p, on, now) => { p.active = !!on; p.updatedAt = now; };

export const TEMPLATES = {
  full: { name: "Tüm vücut", desc: "Haftada 3 gün, her gün tüm ana kas grupları.", days: { 0: ["Dambıl göğüs presi (yerde)", "Dambıl tek kol kürek çekiş", "Squat (vücut ağırlığı)", "Plank"], 2: ["Dambıl omuz presi", "Rumen deadlift (dambıl)", "Glute bridge", "Crunch"], 4: ["Goblet squat (dambıl)", "Şınav (dizli veya normal)", "Dambıl biceps curl", "Dead bug"] } },
  upper: { name: "Üst vücut", desc: "Göğüs, sırt, omuz ve kollar.", days: { 0: ["Chest press", "Lat pull down", "Dumbbell shoulder press", "Alternate curl"], 3: ["Incline press machine", "Seated cable row", "Dumbbell lateral raises", "Triceps push down"] } },
  lower: { name: "Alt vücut", desc: "Bacak, kalça ve baldır.", days: { 1: ["Leg press", "Leg curl", "Leg extension", "Standing calf raises"], 4: ["Goblet squat (dambıl)", "Rumen deadlift (dambıl)", "Glute bridge", "Lunge (yürüyerek veya yerinde)"] } },
  chesttri: { name: "Göğüs ve triceps", desc: "İtiş günü.", days: { 0: ["Chest press", "Incline dumbbell fly", "Cable crossover", "Triceps push down", "Reverse push down"] } },
  backbi: { name: "Sırt ve biceps", desc: "Çekiş günü.", days: { 1: ["Lat pull down", "Seated cable row", "Straight arm lat pull", "Alternate curl", "Cable hammer curl"] } },
  home: { name: "Ev antrenmanı", desc: "Ekipmansız veya hafif ekipmanla, haftada 3 gün.", days: { 0: ["Şınav (dizli veya normal)", "Squat (vücut ağırlığı)", "Plank"], 2: ["Glute bridge", "Superman (yüzüstü sırt kaldırma)", "Crunch"], 4: ["Lunge (yürüyerek veya yerinde)", "Bisiklet crunch", "Jumping jack"] } },
  cardio: { name: "Kardiyo", desc: "Haftada 3 gün kardiyo.", days: { 1: ["Koşu bandı"], 3: ["Sabit bisiklet"], 5: ["Jumping jack", "Gölge boks"] } }
};
export function fromTemplate(key, { id, now }) {
  const t = TEMPLATES[key]; if (!t) return null;
  const week = emptyWeek();
  for (const [wd, names] of Object.entries(t.days)) week[+wd] = names.map(n => mkItem(n, /kardiyo|koşu|bisiklet|jumping|boks/i.test(n) ? "20 Dk" : "3 Set 12 Tekrar", 60));
  return newProgram({ id, name: t.name, desc: t.desc, now, week });
}
// Eski tek programı (S.myProgram) yeni sisteme kopyalar; eskisine dokunmaz
export function fromMyProgram(mp, { id, now }) {
  const week = emptyWeek();
  (mp.days || []).slice(0, 7).forEach((d, i) => { week[i] = (d.ex || []).map(e => mkItem(e.n, e.s || "", parseInt(e.rest, 10) || null, e.note || "")); });
  return newProgram({ id, name: (mp.name || "Programım") + " (aktarıldı)", desc: "Eski 'Kendi programım' kopyası; günler sırayla Pazartesi'den başlar.", now, week });
}
export const weekdayOf = key => { const [y, m, d] = key.split("-").map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; };
export function plannedFor(programs, key) {
  const wd = weekdayOf(key);
  return programs.filter(p => p.active && p.week[wd] && p.week[wd].length).map(p => ({ program: p, wd, items: p.week[wd] }));
}

// ---- Antrenman oturumu
const num = (v, lo, hi) => { const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : v; return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
export function startSession({ id, date, now, program = null, wd = null, items = [] }) {
  return { id, date, startedAt: now, endedAt: null, durationMin: null, programId: program ? program.id : null, programName: program ? program.name : "Serbest antrenman",
    dayTitle: program && wd != null ? `${program.name} · ${WEEKDAYS[wd]}` : "Serbest antrenman",
    exercises: items.map(it => ({ n: it.n, planned: it.s || "", restPlan: it.rest || null, status: "pending", sets: [], note: "" })), note: "" };
}
export function addSessionExercise(sess, n) { if (!sess.exercises.some(e => norm(e.n) === norm(n))) sess.exercises.push({ n, planned: "", restPlan: null, status: "pending", sets: [], note: "" }); }
// Set: tekrar 1–999, ağırlık 0–1000 kg (0 = vücut ağırlığı), dinlenme 0–3600 sn (isteğe bağlı)
export function parseSet(raw) {
  const reps = num(raw.reps, 1, 999), kg = raw.kg === "" || raw.kg == null ? 0 : num(raw.kg, 0, 1000), errors = [];
  const restEmpty = raw.rest === "" || raw.rest == null, rest = restEmpty ? null : num(raw.rest, 0, 3600);
  if (reps == null || !Number.isInteger(reps)) errors.push("Tekrar sayısı 1–999 arasında tam sayı olmalı");
  if (kg == null) errors.push("Ağırlık 0–1000 kg arasında olmalı");
  if (!restEmpty && rest == null) errors.push("Dinlenme 0–3600 sn arasında olmalı");
  return errors.length ? { ok: false, errors } : { ok: true, errors, set: { reps, kg: Math.round(kg * 10) / 10, rest: rest == null ? null : Math.round(rest) } };
}
export function addSet(ex, set) { ex.sets.push(set); if (ex.status === "skipped") ex.status = "pending"; return ex.sets.length - 1; }
export const editSet = (ex, i, set) => { ex.sets[i] = set; };
export const removeSet = (ex, i) => ex.sets.splice(i, 1)[0];
export function setStatus(ex, st) { ex.status = st; }
// Bitir: süre dakika (en az 1); seti olan hareket tamamlandı, seti olmayan ve işaretlenmemiş hareket atlandı sayılır
export function finishSession(sess, nowIso) {
  sess.endedAt = nowIso;
  sess.durationMin = Math.max(1, Math.round((Date.parse(nowIso) - Date.parse(sess.startedAt)) / 60000));
  for (const e of sess.exercises) e.status = e.status === "skipped" && !e.sets.length ? "skipped" : e.sets.length ? "done" : e.status === "done" ? "done" : "skipped";
  return summarizeSession(sess);
}
export function summarizeSession(sess) {
  let sets = 0, reps = 0, volume = 0;
  for (const e of sess.exercises) for (const s of e.sets) { sets++; reps += s.reps; volume += s.kg * s.reps; }
  return { sets, reps, volume: Math.round(volume), done: sess.exercises.filter(e => e.status === "done").length, skipped: sess.exercises.filter(e => e.status === "skipped").length, total: sess.exercises.length, durationMin: sess.durationMin };
}
// Aynı hareketin önceki oturumdaki setleri (ön doldurma için)
export function lastSets(sessions, name, beforeKey) {
  const list = sessions.filter(s => s.endedAt && s.date <= beforeKey).sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  for (const s of list) { const e = s.exercises.find(x => norm(x.n) === norm(name) && x.sets.length); if (e) return { date: s.date, sets: e.sets }; }
  return null;
}
// Günlük kaydı (rapor ve Bugün ekranı) ile ilişki: gün "spor yapıldı" işaretlenir, süre oturumların toplamıdır
export function syncDay(state, key) {
  const done = state.sessions.filter(s => s.endedAt && s.date === key);
  if (!done.length) return;
  const d = (state.days[key] ||= { meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: null, steps: 0 });
  d.workout = true; d.workoutPlan = done[done.length - 1].dayTitle; d.workoutMin = Math.min(600, done.reduce((a, s) => a + s.durationMin, 0));
}
export function deleteSession(state, id) {
  const i = state.sessions.findIndex(s => s.id === id); if (i < 0) return false;
  const [s] = state.sessions.splice(i, 1), d = state.days[s.date];
  if (d && s.endedAt) {
    if (state.sessions.some(x => x.endedAt && x.date === s.date)) syncDay(state, s.date);
    else if (d.workoutPlan === s.dayTitle) { delete d.workout; delete d.workoutPlan; delete d.workoutMin; }
  }
  return true;
}

// ---- İçe aktarma temizliği ve birleştirme (eski yedeklerde alanlar yoksa boş döner)
const isoOrNull = v => typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null;
const cleanItem = e => e && e.n ? { n: clampStr(e.n, 80), s: clampStr(e.s, 80), rest: num(e.rest, 0, 3600), note: clampStr(e.note, 80) } : null;
export function cleanPrograms(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 30).filter(p => p && typeof p === "object" && p.id && Array.isArray(p.week)).map(p => ({
    id: clampStr(p.id, 60), name: clampStr(p.name, 60) || "Program", desc: clampStr(p.desc, 300), active: p.active !== false,
    createdAt: isoOrNull(p.createdAt) || new Date(0).toISOString(), updatedAt: isoOrNull(p.updatedAt) || new Date(0).toISOString(),
    week: Array.from({ length: 7 }, (_, i) => (Array.isArray(p.week[i]) ? p.week[i] : []).slice(0, 40).map(cleanItem).filter(Boolean)) }));
}
export function cleanCustom(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set(), out = [];
  for (const e of raw.slice(0, 200)) { if (!e || !e.n || !CATEGORIES.includes(e.cat) || seen.has(norm(e.n))) continue; seen.add(norm(e.n));
    out.push({ id: clampStr(e.id, 70) || "cx:" + norm(e.n), n: clampStr(e.n, 60), cat: e.cat, muscle: clampStr(e.muscle, 80) || e.cat, type: TYPES.includes(e.type) ? e.type : "Güç", desc: clampStr(e.desc, 300), equip: clampStr(e.equip, 60), level: LEVELS.includes(e.level) ? e.level : "Başlangıç", img: null, builtin: false }); }
  return out;
}
export function cleanSessions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-500).filter(s => s && s.id && KEYRE.test(s.date || "") && isoOrNull(s.startedAt) && Array.isArray(s.exercises)).map(s => ({
    id: clampStr(s.id, 60), date: s.date, startedAt: s.startedAt, endedAt: isoOrNull(s.endedAt), durationMin: s.endedAt ? (num(s.durationMin, 0, 1440) ?? 1) : null,
    programId: s.programId ? clampStr(s.programId, 60) : null, programName: clampStr(s.programName, 60) || "Serbest antrenman", dayTitle: clampStr(s.dayTitle, 100) || "Serbest antrenman", note: clampStr(s.note, 500),
    exercises: s.exercises.slice(0, 60).filter(e => e && e.n).map(e => ({ n: clampStr(e.n, 80), planned: clampStr(e.planned, 80), restPlan: num(e.restPlan, 0, 3600), status: ["done", "skipped", "pending"].includes(e.status) ? e.status : "pending", note: clampStr(e.note, 300),
      sets: (Array.isArray(e.sets) ? e.sets : []).slice(0, 60).map(x => { const p = parseSet(x || {}); return p.ok ? p.set : null; }).filter(Boolean) })) }));
}
const byId = (a, b, newer) => { const m = new Map(a.map(x => [x.id, x])); for (const x of b) { const o = m.get(x.id); if (!o || (newer && (x.updatedAt || "") > (o.updatedAt || ""))) m.set(x.id, x); } return [...m.values()]; };
export const mergePrograms = (a, b) => byId(a, b, true);
export const mergeSessions = (a, b) => byId(a, b, false).sort((x, y) => x.startedAt.localeCompare(y.startedAt));
export function mergeCustom(a, b) { const m = new Map(a.map(x => [norm(x.n), x])); for (const x of b) if (!m.has(norm(x.n))) m.set(norm(x.n), x); return [...m.values()]; }
