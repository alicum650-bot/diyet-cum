// Vücut ölçüleri: saf mantık (DOM yok, test edilebilir).
// Kilo günün kaydında (days[tarih].weight) tutulur; çevre ölçüleri measures[tarih] içinde. Tarih anahtarı sayesinde aynı tarihe iki kayıt oluşamaz.

export const FIELDS = [
  { id: "weight", label: "Kilo", unit: "kg", min: 20, max: 400, dec: 1 },
  { id: "waist", label: "Bel çevresi", unit: "cm", min: 20, max: 300, dec: 1 },
  { id: "belly", label: "Karın çevresi", unit: "cm", min: 20, max: 300, dec: 1 },
  { id: "chest", label: "Göğüs çevresi", unit: "cm", min: 20, max: 300, dec: 1 },
  { id: "hip", label: "Kalça çevresi", unit: "cm", min: 20, max: 300, dec: 1 },
  { id: "armR", label: "Sağ kol", unit: "cm", min: 5, max: 150, dec: 1 },
  { id: "armL", label: "Sol kol", unit: "cm", min: 5, max: 150, dec: 1 },
  { id: "legR", label: "Sağ bacak", unit: "cm", min: 10, max: 200, dec: 1 },
  { id: "legL", label: "Sol bacak", unit: "cm", min: 10, max: 200, dec: 1 }
];
export const CIRC = FIELDS.filter(f => f.id !== "weight");
const KEYRE = /^\d{4}-\d{2}-\d{2}$/;
const num = v => { const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : v; return Number.isFinite(n) ? n : null; };
const r1 = n => Math.round(n * 10) / 10;

// Girdi doğrulama: boş alanlar atlanır (hepsi isteğe bağlı); aralık dışı değer hata verir
export function parseEntry(raw) {
  const out = {}, errors = [];
  for (const f of FIELDS) {
    const s = raw[f.id]; if (s === "" || s == null) continue;
    const v = num(s);
    if (v === null || v < f.min || v > f.max) errors.push(`${f.label}: ${f.min}–${f.max} ${f.unit} arasında bir değer gir`);
    else out[f.id] = r1(v);
  }
  const note = String(raw.note ?? "").trim().slice(0, 200);
  if (!KEYRE.test(raw.date || "")) errors.push("Geçerli bir tarih seç");
  if (!errors.length && !Object.keys(out).length) errors.push("En az bir ölçüm değeri gir");
  return { values: out, note, errors };
}

// Kaydı uygula: kilo → days[date].weight, çevreler → measures[date]. Aynı tarihte kayıt varsa yenisi onun yerine geçer (createdAt korunur).
export function applyEntry(state, date, values, note, nowIso) {
  const prev = state.measures[date], circ = {};
  for (const f of CIRC) if (values[f.id] != null) circ[f.id] = values[f.id];
  state.measures[date] = { ...circ, ...(note ? { note } : {}), createdAt: prev ? prev.createdAt : nowIso, updatedAt: nowIso };
  if (values.weight != null) { (state.days[date] ||= { meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: null, steps: 0 }).weight = values.weight; }
  return { replaced: !!prev };
}

// Ölçüm silme: YALNIZCA çevre ölçüleri ve nota ait kayıt (measures[date]) silinir. Günlük kilo (days[date].weight) ve gün nesnesi korunur.
export function removeMeasures(state, date) { delete state.measures[date]; }
export const removeEntry = removeMeasures; // eski ad: artık kiloya dokunmaz
// Günlük kilo ayrı silinir; çevre ölçüsü/notu olmayan boş ölçüm kaydı kalıntısı da temizlenir.
export function removeWeight(state, date) {
  if (state.days[date]) state.days[date].weight = null;
  const m = state.measures[date]; if (m && !hasCircumference(m) && !m.note) delete state.measures[date];
}
// Kayıtta kilo dışında gerçek veri (çevre ölçüsü veya not) var mı?
export const hasCircumference = m => !!m && CIRC.some(f => m[f.id] != null);
export const hasMeasureData = e => !!e && (CIRC.some(f => e[f.id] != null) || !!e.note);

// Bir tarihin birleşik görünümü: kilo günden, çevreler measures'tan
export function entryOn(state, date) {
  const m = state.measures[date] || null, w = state.days[date] && state.days[date].weight > 0 ? state.days[date].weight : null;
  if (!m && w == null) return null;
  return { date, weight: w, ...(m || {}), hasRecord: !!m, createdAt: m ? m.createdAt : null, updatedAt: m ? m.updatedAt : null, note: m && m.note || "" };
}
export function allDates(state) {
  const s = new Set(Object.keys(state.measures));
  for (const [k, d] of Object.entries(state.days)) if (d && d.weight > 0) s.add(k);
  return [...s].filter(k => KEYRE.test(k)).sort();
}
export const history = state => allDates(state).map(k => entryOn(state, k)).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));

// Bir ölçünün zaman serisi (yalnızca gerçek kayıtlar)
export function series(state, id) {
  return allDates(state).map(k => { const e = entryOn(state, k); return e && e[id] != null ? { k, v: e[id] } : null; }).filter(Boolean);
}
const addDays = (k, n) => { const [y, m, d] = k.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`; };
// Aralık filtresi: "1m" | "3m" | "6m" | "all" (bugünden geriye; gün sayısı 30/91/182)
export function inRange(points, range, today) {
  const days = { "1m": 30, "3m": 91, "6m": 182 }[range]; if (!days) return points;
  const from = addDays(today, -days); return points.filter(p => p.k >= from && p.k <= today);
}
// İlk/son/değişim: en az iki gerçek ölçüm gerekir; yön "iyi/kötü" olarak yorumlanmaz
export function summarize(points) {
  if (!points.length) return { count: 0, first: null, last: null, change: null, pct: null };
  const first = points[0], last = points[points.length - 1];
  if (points.length < 2) return { count: 1, first, last, change: null, pct: null };
  const change = r1(last.v - first.v);
  return { count: points.length, first, last, change, pct: first.v ? Math.round((last.v - first.v) / first.v * 1000) / 10 : null };
}

// BMI = kg / m². Boy veya kilo yoksa, ya da kullanıcı yetişkin değilse hesaplanmaz.
export function bmi(weightKg, heightCm, age) {
  if (age != null && age < 18) return { ok: false, reason: "adult" };
  if (!(weightKg > 0) || !(heightCm > 0)) return { ok: false, reason: "missing" };
  const m = heightCm / 100; return { ok: true, value: Math.round(weightKg / (m * m) * 10) / 10, weight: weightKg, height: heightCm };
}

// Ölçüm günü sayısı ve son ölçüm tarihi (kilo veya çevre kaydı olan günler)
export const stat = state => { const d = allDates(state); return { days: d.length, last: d[d.length - 1] || null, first: d[0] || null }; };

// Hatırlatma: "off" | "weekly" | "biweekly" | "monthly"
export const REMIND_DAYS = { weekly: 7, biweekly: 15, monthly: 30 };
export function reminderDue(state, today) {
  const every = REMIND_DAYS[state.measureReminder]; if (!every) return null;
  const last = stat(state).last;
  if (!last) return { overdue: true, daysSince: null };
  const dn = k => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; }, since = Math.round(dn(today) - dn(last));
  return since >= every ? { overdue: true, daysSince: since } : null;
}

// İçe aktarma: gelen measures temizlenir ve tarih bazında birleştirilir (daha yeni updatedAt kazanır)
export function cleanMeasures(raw) {
  const out = {}; if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!KEYRE.test(k) || !v || typeof v !== "object") continue;
    const rec = {};
    for (const f of CIRC) { const n = num(v[f.id]); if (n !== null && n >= f.min && n <= f.max) rec[f.id] = r1(n); }
    const iso = s => typeof s === "string" && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null;
    if (v.note) rec.note = String(v.note).slice(0, 200);
    rec.createdAt = iso(v.createdAt) || iso(v.updatedAt) || new Date(0).toISOString(); rec.updatedAt = iso(v.updatedAt) || rec.createdAt;
    out[k] = rec;
  }
  return out;
}
export function mergeMeasures(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) if (!out[k] || (v.updatedAt || "") >= (out[k].updatedAt || "")) out[k] = v;
  return out;
}
