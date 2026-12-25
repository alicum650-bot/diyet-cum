// Haftalık / aylık gelişim raporu: saf fonksiyonlar (DOM'a dokunmaz, test edilebilir).
// Kural: yalnızca kayıtlı veriden hesaplanır; kayıt olmayan gün sıfır sayılmaz; veri yetersizse karşılaştırma/yorum üretilmez.

const MS = 864e5;
const pk = k => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const fk = t => { const x = new Date(t); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}-${String(x.getUTCDate()).padStart(2, "0")}`; };
export const addDays = (k, n) => fk(pk(k) + n * MS);
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const dm = k => { const [, m, d] = k.split("-").map(Number); return `${d} ${MONTHS[m - 1]}`; };
const mondayOf = k => addDays(k, -((new Date(pk(k)).getUTCDay() + 6) % 7)); // Pazartesi başlangıçlı hafta

// Dönem: mode "week" | "month"; offset 0 = bu dönem, -1 = önceki ...
export function periodRange(mode, offset, today) {
  let start, end;
  if (mode === "week") { start = addDays(mondayOf(today), 7 * offset); end = addDays(start, 6); }
  else {
    const [y, m] = today.split("-").map(Number), t = new Date(Date.UTC(y, m - 1 + offset, 1));
    start = fk(t.getTime()); end = fk(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0));
  }
  const last = end < today ? end : today, keys = [];
  if (start <= last) for (let k = start; k <= last; k = addDays(k, 1)) keys.push(k);
  const [sy, sm] = start.split("-").map(Number);
  const label = mode === "week" ? `${dm(start)} – ${dm(end)} ${end.slice(0, 4)}` : `${MONTHS[sm - 1]} ${sy}`;
  return { mode, start, end, keys, periodDays: Math.round((pk(end) - pk(start)) / MS) + 1, partial: end > today, future: start > today, label };
}

const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sumMeals = d => { let kcal = 0, p = 0, c = 0, f = 0; for (const m of Object.values(d.meals || {})) for (const i of m) { kcal += i.kcal || 0; p += i.p || 0; c += i.c || 0; f += i.f || 0; } return { kcal, p, c, f }; };
const isLogged = d => !!d && Object.values(d.meals || {}).some(m => m.length);

function summarize(days, plan, lifts, range, targetOf) {
  const rows = range.keys.map(k => ({ k, d: days[k] }));
  const logged = rows.filter(r => isLogged(r.d)).map(r => ({ k: r.k, d: r.d, t: sumMeals(r.d), tg: targetOf(r.d) }));
  const waterRows = rows.filter(r => r.d && r.d.water > 0), stepRows = rows.filter(r => r.d && r.d.steps > 0);
  const wpts = rows.filter(r => r.d && r.d.weight > 0).map(r => ({ k: r.k, w: r.d.weight }));
  const wk = rows.filter(r => r.d && r.d.workout), withMin = wk.filter(r => r.d.workoutMin > 0);
  const elapsed = range.keys.length;
  const hit = logged.filter(r => r.t.kcal >= r.tg * 0.8 && r.t.kcal <= r.tg * 1.1);
  const mealCount = {}; for (const id of ["kahvalti", "ogle", "aksam", "ara"]) mealCount[id] = logged.filter(r => (r.d.meals[id] || []).length).length;
  const ex = {};
  for (const [name, list] of Object.entries(lifts || {})) { const n = (list || []).filter(e => e && e.d >= range.start && e.d <= range.end && e.d <= (range.keys[elapsed - 1] || "")).length; if (n) ex[name] = n; }
  const offDays = logged.map(r => ({ k: r.k, why: [r.t.kcal > r.tg * 1.1 ? "kalori hedefin üstünde" : r.t.kcal < r.tg * 0.7 ? "kalori çok düşük" : "", plan.protein && r.t.p < plan.protein * 0.7 ? "protein düşük" : ""].filter(Boolean) })).filter(x => x.why.length);
  const good = logged.filter(r => r.t.kcal >= r.tg * 0.8 && r.t.kcal <= r.tg * 1.1 && plan.protein && r.t.p >= plan.protein * 0.9).map(r => r.k);
  // hafta kovaları (ay raporunda dağılım için)
  const buckets = []; for (const r of rows) { const mon = mondayOf(r.k); let b = buckets.find(x => x.mon === mon); if (!b) buckets.push(b = { mon, rows: [] }); b.rows.push(r); }
  const weeks = buckets.map(b => ({
    label: `${dm(b.rows[0].k)}–${dm(b.rows[b.rows.length - 1].k)}`, days: b.rows.length,
    kcal: avg(b.rows.filter(r => isLogged(r.d)).map(r => sumMeals(r.d).kcal)),
    water: avg(b.rows.filter(r => r.d && r.d.water > 0).map(r => r.d.water * 0.25)),
    waterDays: b.rows.filter(r => r.d && r.d.water > 0).length,
    steps: avg(b.rows.filter(r => r.d && r.d.steps > 0).map(r => r.d.steps)),
    workoutDays: b.rows.filter(r => r.d && r.d.workout).length
  }));
  return {
    elapsed, logged: logged.length, loggedKeys: logged.map(r => r.k),
    avg: { kcal: avg(logged.map(r => r.t.kcal)), p: avg(logged.map(r => r.t.p)), c: avg(logged.map(r => r.t.c)), f: avg(logged.map(r => r.t.f)) },
    hit: { days: hit.length, of: logged.length },
    water: { avg: avg(waterRows.map(r => r.d.water * 0.25)), recorded: waterRows.length, goalDays: waterRows.filter(r => r.d.water * 0.25 >= plan.water).length, goal: plan.water },
    steps: { avg: avg(stepRows.map(r => r.d.steps)), recorded: stepRows.length },
    weight: { points: wpts, count: wpts.length, first: wpts[0] || null, last: wpts[wpts.length - 1] || null, change: wpts.length >= 2 ? +(wpts[wpts.length - 1].w - wpts[0].w).toFixed(1) : null },
    workout: { days: wk.length, minutes: withMin.reduce((a, r) => a + r.d.workoutMin, 0), minutesDays: withMin.length, share: elapsed ? wk.length / elapsed * 100 : null },
    meals: { ...mealCount, logged: logged.length }, topEx: Object.entries(ex).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr")).slice(0, 5).map(([name, count]) => ({ name, count })),
    bestDays: good, offDays, weeks,
    daily: rows.map(r => ({ k: r.k, kcal: isLogged(r.d) ? Math.round(sumMeals(r.d).kcal) : null, tg: targetOf(r.d), water: r.d && r.d.water > 0 ? r.d.water * 0.25 : null, workout: !!(r.d && r.d.workout) }))
  };
}

const cmpOf = (cur, prev) => {
  if (cur == null || prev == null) return null;
  const abs = cur - prev, pct = prev !== 0 ? abs / Math.abs(prev) * 100 : null;
  return { cur, prev, abs, pct, dir: Math.abs(abs) < 1e-9 ? "same" : abs > 0 ? "up" : "down" };
};

// Vücut ölçüleri: yalnızca dönemin içindeki gerçek kayıtlar. Kilo days'ten, çevreler measures'tan gelir.
export const BODY_FIELDS = [["weight", "Kilo", "kg"], ["waist", "Bel", "cm"], ["belly", "Karın", "cm"], ["chest", "Göğüs", "cm"], ["hip", "Kalça", "cm"], ["armR", "Sağ kol", "cm"], ["armL", "Sol kol", "cm"], ["legR", "Sağ bacak", "cm"], ["legL", "Sol bacak", "cm"]];
export function bodyPeriod(days, measures, range) {
  const ks = new Set(Object.keys(measures || {}));
  for (const [k, d] of Object.entries(days)) if (d && d.weight > 0) ks.add(k);
  const inP = [...ks].filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && k >= range.start && k <= range.end).sort();
  const fields = {};
  for (const [id, label, unit] of BODY_FIELDS) {
    const pts = inP.map(k => { const v = id === "weight" ? (days[k] && days[k].weight > 0 ? days[k].weight : null) : (measures[k] ? measures[k][id] : null); return v != null ? { k, v } : null; }).filter(Boolean);
    if (!pts.length) continue;
    const first = pts[0], last = pts[pts.length - 1];
    fields[id] = { id, label, unit, pts, count: pts.length, first, last, change: pts.length > 1 ? Math.round((last.v - first.v) * 10) / 10 : null };
  }
  return { days: inP.length, fields, any: inP.length > 0 };
}
export function buildReport({ days = {}, plan, lifts = {}, measures = {} }, mode, offset, today, targetOf = d => (d && d.target) || plan.kcal) {
  const range = periodRange(mode, offset, today), prevRange = periodRange(mode, offset - 1, today);
  const cur = summarize(days, plan, lifts, range, targetOf), prv = summarize(days, plan, lifts, prevRange, targetOf);
  const need = mode === "week" ? 3 : 7;
  const enough = cur.logged >= need && prv.logged >= need;
  const cmp = enough ? {
    kcal: cmpOf(cur.avg.kcal, prv.avg.kcal), p: cmpOf(cur.avg.p, prv.avg.p), c: cmpOf(cur.avg.c, prv.avg.c), f: cmpOf(cur.avg.f, prv.avg.f),
    water: cmpOf(cur.water.avg, prv.water.avg), steps: cmpOf(cur.steps.avg, prv.steps.avg), workoutShare: cmpOf(cur.workout.share, prv.workout.share)
  } : null;
  const body = bodyPeriod(days, measures, range), bodyPrev = bodyPeriod(days, measures, prevRange);
  const notes = [];
  if (range.future) notes.push("Bu dönem henüz başlamadı.");
  if (!cur.logged) notes.push("Bu dönemde yemek kaydı yok; beslenme istatistikleri üretilemedi.");
  else if (cur.logged < cur.elapsed) notes.push(`${cur.elapsed} günün ${cur.logged} gününde yemek kaydı var; kaydı olmayan günler hesaba katılmadı.`);
  if (!cur.weight.count) notes.push("Bu dönemde kilo kaydı yok."); else if (cur.weight.count === 1) notes.push("Bu dönemde yalnızca 1 kilo kaydı var; değişim hesaplanamadı.");
  if (cur.workout.days && !cur.workout.minutesDays) notes.push("Egzersiz süresi girilmediği için toplam süre hesaplanamadı.");
  else if (cur.workout.minutesDays && cur.workout.minutesDays < cur.workout.days) notes.push(`Toplam süre yalnızca süre girilen ${cur.workout.minutesDays} günü kapsıyor.`);
  if (!body.any) notes.push("Bu dönemde ölçüm kaydı bulunmuyor.");
  if (cur.logged && !enough) notes.push(`Önceki dönemle karşılaştırma için her iki dönemde en az ${need} gün yemek kaydı gerekir.`);
  return { mode, offset, range, prevRange, cur, prv, cmp, enough, notes, body, bodyPrev, comments: makeComments(cur, prv, cmp, mode, plan) };
}

const f1 = n => String(+n.toFixed(1)).replace(".", ",");
// Yorumlar yalnızca mevcut veriden; veri yoksa yorum yok. Kilo değişimi iyi/kötü diye sınıflandırılmaz.
function makeComments(cur, prv, cmp, mode, plan) {
  const out = [], per = mode === "week" ? "hafta" : "ay", prevName = mode === "week" ? "geçen haftaya" : "geçen aya";
  if (cmp && cmp.p && Math.abs(cmp.p.pct ?? 0) >= 5) out.push(`Bu ${per} protein ortalaman ${prevName} göre ${cmp.p.dir === "up" ? "yükseldi" : "düştü"} (${Math.round(cmp.p.prev)} g → ${Math.round(cmp.p.cur)} g).`);
  if (cmp && cmp.kcal && Math.abs(cmp.kcal.pct ?? 0) >= 5) out.push(`Günlük kalori ortalaman ${prevName} göre ${cmp.kcal.dir === "up" ? "arttı" : "azaldı"} (${Math.round(cmp.kcal.prev)} → ${Math.round(cmp.kcal.cur)} kcal).`);
  if (cur.water.recorded >= 3) out.push(`Su hedefini (${f1(plan.water)} L) su kaydı girilen ${cur.water.recorded} günün ${cur.water.goalDays} gününde tamamladın.`);
  if (cmp && cmp.workoutShare && Math.abs(cmp.workoutShare.abs) >= 10) out.push(`Egzersiz sıklığın ${prevName} göre ${cmp.workoutShare.dir === "up" ? "arttı" : "azaldı"} (${cur.workout.days} gün; geçen dönem ${prv.workout.days} gün).`);
  if (cur.logged >= 3 && cur.hit.of) out.push(`Kalori hedefine uyumlu gün sayın: ${cur.hit.days}/${cur.hit.of} (hedefin %80–110 aralığı).`);
  if (cur.weight.change !== null) out.push(`Kilo kayıtlarında ${cur.weight.first.k.slice(5).split("-").reverse().join(".")} tarihli ${f1(cur.weight.first.w)} kg ile ${cur.weight.last.k.slice(5).split("-").reverse().join(".")} tarihli ${f1(cur.weight.last.w)} kg arasında ${cur.weight.change > 0 ? "+" : ""}${f1(cur.weight.change)} kg fark var. Tek dönemlik değişimlerden çok uzun dönem eğilim önemlidir.`);
  const rate = c => c.elapsed ? c.weight.count / c.elapsed * 7 : null;
  if (cmp && prv.weight.count >= 2 && rate(cur) != null && rate(prv) != null && Math.abs(rate(cur) - rate(prv)) / rate(prv) >= 0.3) out.push(`Kilo ölçüm sıklığın ${prevName} göre ${rate(cur) > rate(prv) ? "arttı" : "azaldı"} (${cur.weight.count} ve ${prv.weight.count} ölçüm).`);
  return out;
}

// Gösterim yardımcıları (uygulama ve PDF ortak kullanır)
export const fmtCmp = (c, dec = 0, unit = "") => {
  if (!c) return null;
  const a = +c.abs.toFixed(dec), arrow = c.dir === "same" ? "=" : c.dir === "up" ? "▲" : "▼";
  const abs = (a > 0 ? "+" : "") + String(dec ? a.toFixed(dec) : Math.round(a)).replace(".", ",") + unit;
  return c.dir === "same" ? "değişmedi" : `${arrow} ${abs}${c.pct == null ? "" : ` (${c.pct > 0 ? "+" : ""}${Math.round(c.pct)}%)`}`;
};
