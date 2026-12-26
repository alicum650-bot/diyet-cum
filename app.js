import { parseMeal, suggestFoods } from "./foods.js";
import { EQUIPMENT, buildPlan, HOME_NEEDS } from "./workouts.js";
import * as TR from "./train.js";
import { EXINFO, GYMINFO } from "./exinfo.js";
import { DEFAULT_PROGRAM, EXIMG } from "./myprogram.js";
import { buildReport, fmtCmp } from "./report.js";
import { FIELDS, CIRC, parseEntry, applyEntry, removeMeasures, removeWeight, hasMeasureData, entryOn, history as bodyHistory, series as bodySeries, inRange, summarize as sumPts, bmi as calcBmi, stat as bodyStat, reminderDue, cleanMeasures, mergeMeasures } from "./body.js";
import { MENUS, macros, amountText, DAYS, SLOTS, dietOk, autoWeek, dayKcal, shoppingList, menuKcal, ALL_ING, CAT_ORDER, catOf, plainName, fridgeMatches, reviseDay, suggestMenus } from "./menus.js";
import { cloudStatus, cloudSignIn, cloudSignUp, cloudSignOut, cloudUpload, cloudDownload, cloudKeepLocal, scheduleCloudUpload, cloudResetPassword, cloudRecoveryToken, cloudSetNewPassword } from "./sync.js";

const $ = s => document.querySelector(s);

// Aynı ekran yeniden çizilirken (butona basınca vb.) kaydırma konumu ve açık <details> bölümleri korunur;
// başka bir ekrana geçilince (başlık değişir) normal şekilde en üstten başlar.
{
  const app = $("#app"), desc = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  Object.defineProperty(app, "innerHTML", {
    configurable: true,
    get() { return desc.get.call(this); },
    set(v) {
      const h = (this.querySelector("h1") || {}).textContent, y = window.scrollY;
      const open = [...this.querySelectorAll("details[open] > summary")].map(x => x.dataset.k || x.textContent.trim());
      desc.set.call(this, v);
      labelControls(this);
      if (h && h === (this.querySelector("h1") || {}).textContent) {
        this.querySelectorAll("details").forEach(dt => { const sm = dt.querySelector("summary"); if (sm && open.includes(sm.dataset.k || sm.textContent.trim())) dt.open = true; });
        window.scrollTo(0, y);
      }
    }
  });
}
const KEY = "diyetim-v1";
const MEALS = [["kahvalti", "Kahvaltı"], ["ogle", "Öğle"], ["aksam", "Akşam"], ["ara", "Ara öğün"]];
const dkey = n => `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
const todayStr = () => dkey(new Date());

// ---------- Durum ----------
// Veri sürümü: yeni alan/yapı eklendiğinde artır ve migrateState içine dönüşümü yaz. Daha yeni sürümden gelen yedek/bulut verisi reddedilir.
export const SCHEMA_VERSION = 3;
const defaults = { schemaVersion: SCHEMA_VERSION, profile: null, plan: null, equipment: ["dumbbell"], days: {}, workout: { days: 3, level: "beginner", walkOutside: false }, stepCredit: 50, week: null, weekScale: 1, checked: {}, fridge: [], supps: [], lastBackup: null, planDiet: "all", snacks: true, favorites: [], customFoods: [], myProgram: null, lifts: {}, dislikes: [], measures: {}, measureReminder: "off", programs: [], customExercises: [], sessions: [], activeSession: null };
function migrateState(st) {
  // v0 → v1: yalnızca sürüm damgası eklendi (veri yapısı değişmedi)
  // v1 → v2: vücut ölçüleri (measures) ve ölçüm hatırlatması eklendi; mevcut kayıtlara dokunulmaz
  if (!st.measures || typeof st.measures !== "object") st.measures = {};
  if (!["off", "weekly", "biweekly", "monthly"].includes(st.measureReminder)) st.measureReminder = "off";
  // v2 → v3: spor programları, özel egzersizler ve antrenman oturumları eklendi (mevcut myProgram/lifts değişmez)
  if (!Array.isArray(st.programs)) st.programs = [];
  if (!Array.isArray(st.customExercises)) st.customExercises = [];
  if (!Array.isArray(st.sessions)) st.sessions = [];
  if (st.activeSession === undefined) st.activeSession = null;
  if (!st.schemaVersion || st.schemaVersion < 3) st.schemaVersion = 3;
  return st;
}
let S = (() => {
  const raw = localStorage.getItem(KEY);
  try { return migrateState({ ...defaults, ...JSON.parse(raw) }); }
  catch { if (raw) { try { localStorage.setItem(KEY + "-bozuk", raw); } catch {} } return { ...defaults }; } // bozuk veri silinmez, yedeği saklanır
})();
const save = () => {
  S.localUpdatedAt = new Date().toISOString();
  localStorage.setItem(KEY, JSON.stringify(S));
  scheduleCloudUpload(S);
};
// Görüntülenen gün (Bugün ekranında ‹ › ile değişir)
// Erişilebilirlik: etiketi bağlanmamış form alanlarını otomatik ilişkilendirir (label[for] veya aria-label)
function labelControls(root) {
  const sel = "input,select,textarea";
  root.querySelectorAll("label:not([for])").forEach(l => {
    if (l.querySelector(sel)) return;
    let n = l.nextElementSibling;
    if (n && !n.matches(sel)) n = n.querySelector && n.querySelector(sel);
    if (n && n.id && !root.querySelector(`label[for="${n.id}"]`)) l.htmlFor = n.id;
  });
  root.querySelectorAll(`input:not([type=hidden]):not([type=file]),select,textarea`).forEach(c => {
    if (c.closest("label") || c.getAttribute("aria-label") || c.getAttribute("aria-labelledby") || (c.id && root.querySelector(`label[for="${c.id}"]`))) return;
    const t = c.getAttribute("placeholder") || c.title || (c.closest(".card") && c.closest(".card").querySelector("b, summary") || {}).textContent;
    if (t) c.setAttribute("aria-label", t.trim().slice(0, 60));
  });
}
let viewDate = todayStr();
const parseKey = k => new Date(k + "T12:00:00");
const shiftKey = (k, n) => { const x = parseKey(k); x.setDate(x.getDate() + n); return dkey(x); };
const dayLabel = k => { const t = todayStr(); return k === t ? "Bugün" : k === shiftKey(t, -1) ? "Dün" : parseKey(k).toLocaleDateString("tr-TR", { weekday: "long" }); };
const shortDate = k => parseKey(k).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
const day = (d = viewDate) => (S.days[d] ||= { meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: null, steps: 0, target: S.plan ? S.plan.kcal : null });
const isLogged = d => !!d && Object.values(d.meals).some(m => m.length);
const hasData = d => !!d && (isLogged(d) || d.water > 0 || !!d.weight || d.steps > 0 || Object.keys(d.supps || {}).length > 0 || Object.keys(d.skipped || {}).length > 0 || !!d.workout);
// Sadece göz atılan boş günler kayıt gibi birikmesin
const pruneEmpty = () => { for (const k of Object.keys(S.days)) if (!hasData(S.days[k])) delete S.days[k]; };
pruneEmpty();

// ---------- Hesaplama ----------
export function calcTargets(p) {
  // Mifflin-St Jeor
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "m" ? 5 : -161);
  const tdee = bmr * Number(p.activity);
  let kcal = tdee;
  if (p.goal === "lose") kcal = tdee - 400;
  if (p.goal === "gain") kcal = tdee + 300;
  const floor = p.sex === "m" ? 1500 : 1200; // güvenli alt sınır
  const auto = Math.round(Math.max(kcal, floor));
  const mk = Math.round(Number(p.manualKcal));
  const manual = mk >= 1000 && mk <= 6000;
  kcal = manual ? mk : auto;
  // VKİ 30'un üzerinde protein, VKİ 27'ye karşılık gelen kiloyu temel alır (hedef şişmesin)
  const hm = p.height / 100, pw = p.weight / (hm * hm) > 30 ? 27 * hm * hm : p.weight;
  const protein = Math.round(pw * (p.goal === "lose" ? 1.8 : 1.6));
  const fat = Math.round((kcal * 0.27) / 9);
  const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const bmi = p.weight / Math.pow(p.height / 100, 2);
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, auto, manual, protein, fat, carb, water: Math.round(p.weight * 0.033 * 10) / 10, bmi: +bmi.toFixed(1) };
}
// Adım -> yakılan kalori (kabaca: 70 kg için adım başına ~0.04 kcal, kiloyla orantılı)
const stepKcal = (steps, kg) => Math.round(steps * kg * 0.00057);
// O günkü (yoksa ondan önceki en son kayıtlı) kilo; hiç yoksa profildeki kilo
function weightOn(k) {
  const ks = Object.keys(S.days).filter(x => x <= k && S.days[x].weight > 0).sort();
  return ks.length ? S.days[ks[ks.length - 1]].weight : S.profile.weight;
}
const sum = (items) => items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
const dayTotals = d => sum(Object.values(d.meals).flat());

let toastTimer;
function toast(m, action) {
  const t = $("#toast"); t.textContent = m; clearTimeout(toastTimer);
  if (action) { const b = document.createElement("button"); b.type = "button"; b.className = "toast-act"; b.textContent = action.label; b.onclick = () => { t.classList.remove("show"); action.fn(); }; t.appendChild(b); }
  t.classList.toggle("has-act", !!action); t.classList.add("show");
  toastTimer = setTimeout(() => t.classList.remove("show"), action ? 5000 : 2200);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- Sekmeler ----------
let tab = "today";
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => {
  pruneEmpty();
  tab = b.dataset.tab;
  if (tab === "today") viewDate = todayStr();
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x === b));
  render(); window.scrollTo(0, 0);
});

function render() {
  if (!S.profile && tab !== "profile") { tab = "profile"; document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === "profile")); toast("Önce profilini oluştur"); }
  ({ today: renderToday, menu: renderMenu, workout: renderWorkout, progress: renderProgress, profile: renderProfile })[tab]();
}

// ---------- Bugün ----------
function goDay(k) { if (k > todayStr()) return; pruneEmpty(); viewDate = k; renderToday(); window.scrollTo(0, 0); }
function openDay(k) { pruneEmpty(); viewDate = k; tab = "today"; document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === "today")); renderToday(); window.scrollTo(0, 0); }
// Haftalık plandaki, görüntülenen günün (hafta günü) bu öğün için menüsü; zaten eklendiyse null
const favKey = i => `${i.name}|${i.desc}|${i.kcal}`;
const isFav = i => S.favorites.some(f => favKey(f) === favKey(i));
// Önceki günün aynı öğünü (bugün boşsa, atlanmadıysa) kopyalanabilir
function yesterdayMeal(slot, d) {
  if (d.meals[slot].length || (d.skipped || {})[slot]) return null;
  const pd = S.days[shiftKey(viewDate, -1)], items = pd && pd.meals[slot];
  return items && items.length ? items : null;
}
function planned(slot, d) {
  if (!S.week) return null;
  const wd = S.week[(parseKey(viewDate).getDay() + 6) % 7];
  const m = wd && MENUS.find(x => x.id === wd[slot]);
  if (!m || d.meals[slot].some(i => i.plan === m.id)) return null;
  return m;
}
// Dairesel gösterge: pct 0-100+, renkler CSS rengi
const GLASS = `<svg viewBox="0 0 24 30" aria-hidden="true"><path class="gl-body" d="M3.5 3h17l-2 22.5a2.5 2.5 0 0 1-2.5 2.3H8a2.5 2.5 0 0 1-2.5-2.3z"/><path class="gl-water" d="M4.6 11h14.8l-1.4 14.4a1.6 1.6 0 0 1-1.6 1.5H7.6A1.6 1.6 0 0 1 6 25.4z"/><circle class="gl-b" cx="10" cy="19" r="1.1"/><circle class="gl-b" cx="14.2" cy="22.5" r="1"/><circle class="gl-b" cx="13.5" cy="16" r=".8"/></svg>`;
// Eski program adlarını yenilerine çevirir (boş "Gün 4" silinir, Gün 5 → Gün 4 · Full Body, Karın → Karın Hareketleri)
const TITLE_MAP = { "Gün 5 · Tüm Vücut": "Gün 4 · Full Body", "Karın · 1 gün yap 1 gün dinlen (haftada 3)": "Karın Hareketleri" };
function migrateProgram(mp) {
  let ch = false;
  mp.days.forEach(dy => (dy.ex || []).forEach(e => { if (/dumbell/i.test(e.n)) { e.n = e.n.replace(/dumbell/gi, m => m[0] === "D" ? "Dumbbell" : "dumbbell"); ch = true; } }));
  const before = mp.days.length;
  mp.days = mp.days.filter(dy => !(dy.title === "Gün 4" && !(dy.ex || []).length));
  if (mp.days.length !== before) ch = true;
  mp.days.forEach(dy => {
    (dy.ex || []).forEach(e => { if (e.n === "Kardiyo" && e.s === "30 Dk") { e.s = "10 Dk"; ch = true; } });
    if (/^Gün (4 · Full Body|5 · Tüm Vücut)/.test(dy.title) && !(dy.ex || []).some(e => e.n === "Kardiyo")) { dy.ex.push({ n: "Kardiyo", s: "10 Dk", note: "", rest: "" }); ch = true; }
  });
  mp.days.forEach(dy => { if (TITLE_MAP[dy.title]) { dy.title = TITLE_MAP[dy.title]; ch = true; } });
  mp.days.forEach(dy => { if (dy.title === "Karın Hareketleri" && dy.sub === undefined) { dy.sub = "Gün aşırı: 1 gün yap, 1 gün dinlen"; ch = true; } });
  if (ch) Object.values(S.days).forEach(d => { if (d && TITLE_MAP[d.workoutPlan]) d.workoutPlan = TITLE_MAP[d.workoutPlan]; });
  return ch;
}
// Hareket ekle/düzenle penceresi (prompt() yerine <dialog>); iptalde null döner
function askExercise(title, v) {
  return new Promise(resolve => {
    const dlg = document.createElement("dialog"); dlg.className = "dlg";
    const names = Object.keys(EXIMG).map(k => k.replace(/\b\w/g, c => c.toUpperCase()));
    dlg.innerHTML = `<form method="dialog"><h3>${esc(title)}</h3>
      <label>Hareket adı</label><input name="n" list="exnames" maxlength="80" autocomplete="off" value="${esc(v.n)}" required>
      <datalist id="exnames">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
      <label>Set / tekrar</label><input name="s" maxlength="80" value="${esc(v.s)}" placeholder="ör. 3 Set 12 Tekrar">
      <label>Not (isteğe bağlı)</label><input name="note" maxlength="80" value="${esc(v.note)}" placeholder="ör. Drop Set">
      <div class="row" style="margin-top:14px"><button type="button" class="sec" value="cancel">İptal</button><button value="ok">Kaydet</button></div></form>`;
    let done = false;
    const finish = val => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(val); };
    dlg.querySelector("[value=cancel]").onclick = () => finish(null);
    dlg.addEventListener("cancel", ev => { ev.preventDefault(); finish(null); });
    dlg.querySelector("form").onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target);
      finish({ n: String(f.get("n") || "").trim().slice(0, 80), s: String(f.get("s") || "").trim().slice(0, 80), note: String(f.get("note") || "").trim().slice(0, 80) }); };
    document.body.appendChild(dlg); dlg.showModal();
    const first = dlg.querySelector("input"); first.focus(); first.select();
  });
}
// ---------- Antrenman kaydı (ağırlık × tekrar) ve dinlenme sayacı ----------
const dShort = k => parseKey(k).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
const fmtKg = v => String(v).replace(".", ",");
function restSecs(t) { const m = String(t || "").match(/(\d+)\s*(dk|dak)?/i); if (!m) return 45; const n = +m[1] * (m[2] ? 60 : 1); return Math.min(600, Math.max(10, n)); }
function liftRow(di, ei, e) {
  const key = e.n.toLowerCase(), list = (S.lifts && S.lifts[key]) || [], today = todayStr();
  const cur = list.find(x => x.d === today), prev = [...list].reverse().find(x => x.d !== today);
  const info = [cur ? `<b>Bugün: ${fmtKg(cur.kg)} kg × ${cur.r} ✓</b>` : "", prev ? `Geçen: ${fmtKg(prev.kg)} kg × ${prev.r} · ${dShort(prev.d)}` : (cur ? "" : "Henüz kayıt yok")].filter(Boolean).join(" · ");
  const sec = restSecs(e.rest);
  return `<div class="lift"><div class="mu">${info}</div><div class="lf"><input type="number" inputmode="decimal" step="0.5" min="0" placeholder="kg" aria-label="Ağırlık (kg)" data-lk="${di}:${ei}" value="${cur ? cur.kg : (prev ? prev.kg : "")}"><span>×</span><input type="number" inputmode="numeric" min="0" placeholder="tekrar" aria-label="Tekrar" data-lr="${di}:${ei}" value="${cur ? cur.r : (prev ? prev.r : "")}"><button class="sec" data-lsave="${di}:${ei}">Kaydet</button><button class="sec" data-rest="${sec}" aria-label="Dinlenme sayacı">⏱ ${sec} sn</button></div></div>`;
}
let restTimer = null;
function stopRest() { if (restTimer) { clearInterval(restTimer); restTimer = null; } const b = document.getElementById("rest-bar"); if (b) b.remove(); }
function startRest(sec) {
  stopRest();
  const end = Date.now() + sec * 1000, bar = document.createElement("div");
  bar.id = "rest-bar"; bar.innerHTML = `<span class="rtm">⏱ <b></b></span><i><u></u></i><button type="button" class="sec">Durdur</button>`;
  document.body.appendChild(bar); bar.querySelector("button").onclick = () => stopRest();
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    bar.querySelector("b").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    bar.querySelector("u").style.width = `${Math.min(100, ((sec - left) / sec) * 100)}%`;
    if (left <= 0) { clearInterval(restTimer); restTimer = null; bar.classList.add("done"); try { navigator.vibrate && navigator.vibrate([250, 120, 250]); } catch {} toast("Dinlenme bitti, sıradaki sete geç 💪"); setTimeout(() => bar.remove(), 3500); }
  };
  tick(); restTimer = setInterval(tick, 250);
}
function bindLifts(mp) {
  document.querySelectorAll("[data-lsave]").forEach(b => b.onclick = () => {
    const [di, ei] = b.dataset.lsave.split(":").map(Number), e = mp.days[di].ex[ei];
    const kg = parseFloat(document.querySelector(`[data-lk="${di}:${ei}"]`).value.replace(",", ".")), r = parseInt(document.querySelector(`[data-lr="${di}:${ei}"]`).value, 10);
    if (!(kg >= 0) || !(r > 0) || kg > 1000 || r > 1000) { toast("Ağırlık ve tekrar sayısını gir"); return; }
    S.lifts = S.lifts || {};
    const key = e.n.toLowerCase(), list = (S.lifts[key] = S.lifts[key] || []), today = todayStr(), cur = list.find(x => x.d === today);
    if (cur) { cur.kg = kg; cur.r = r; } else list.push({ d: today, kg, r });
    list.sort((x, y) => x.d.localeCompare(y.d)); if (list.length > 20) list.splice(0, list.length - 20);
    save(); renderWorkout(); toast("Kaydedildi");
  });
  document.querySelectorAll("[data-rest]").forEach(b => b.onclick = () => startRest(+b.dataset.rest));
}
function gymInfo(n) {
  const g = GYMINFO[String(n).toLowerCase()]; if (!g) return "";
  return `<div class="exinfo"><div><span>🎯 Çalışan kas</span>${esc(g.m)}</div><div><span>✅ Doğru form</span>${esc(g.t)}</div><div><span>⚠️ Sık hata</span>${esc(g.h)}</div></div>`;
}
function ringSvg(size, stroke, pct, color, track) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, off = C * (1 - Math.min(Math.max(pct, 0), 100) / 100);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg>`;
}
const MEAL_ICON = { kahvalti: "🥣", ogle: "🥗", aksam: "🍽️", ara: "🍎" };
function renderToday() {
  const d = day(), t = dayTotals(d), g = S.plan;
  const isToday = viewDate === todayStr();
  if (isToday) d.target = g.kcal;
  const base = d.target || g.kcal;
  const prevD = S.days[shiftKey(viewDate, -1)];
  const cmp = isLogged(prevD) ? (() => { const pk = Math.round(dayTotals(prevD).kcal), df = Math.round(t.kcal) - pk; return `<div class="mu" style="margin-top:8px">${dayLabel(shiftKey(viewDate, -1))}: ${pk} kcal${isLogged(d) ? ` (${df > 0 ? "▲ +" : df < 0 ? "▼ " : "= "}${df || ""})` : ""}</div>`; })() : "";
  const burned = stepKcal(d.steps || 0, weightOn(viewDate));
  const bonus = Math.round(burned * S.stepCredit / 100);
  const budget = base + bonus;
  const left = Math.round(budget - t.kcal), pct = Math.min(100, Math.round((t.kcal / budget) * 100));
  const pm = (v, goal, lbl, col) => `<div><b style="color:${col}">${Math.round(v)} / ${goal} g</b>${lbl}</div>`;
  const glasses = Math.ceil((g.water * 1000) / 250);
  $("#app").innerHTML = `
  <div class="daynav"><button class="sec" id="prevd" aria-label="Önceki gün">‹</button>
    <div style="text-align:center;min-width:0"><h1>${dayLabel(viewDate)} · ${parseKey(viewDate).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}</h1>${isToday ? "" : `<button class="del" id="todayd" style="color:var(--g)">Bugüne dön</button>`}</div>
    <button class="sec" id="nextd" aria-label="Sonraki gün" ${isToday ? "disabled" : ""}>›</button></div>
  ${backupNudge()}
  ${measureNudge()}
  <div class="card hero" id="profilecard">
    <div class="hero-main">
      <div class="ring cal">${ringSvg(138, 13, pct, left < 0 ? "var(--hero-accent)" : "var(--hero-ink)", "var(--hero-track)")}<div class="rc"><b>${left < 0 ? "+" + Math.abs(left) : left}</b><span>${left < 0 ? "kcal aştın" : "kcal kaldı"}</span></div></div>
      <div class="hero-side">
        <div><span>Yenen</span><b>${Math.round(t.kcal)}</b></div>
        <div><span>Bütçe</span><b>${budget}${bonus ? `<small>${base} + ${bonus} adım</small>` : ""}</b></div>
      </div>
    </div>
    ${cmp}
    <div class="macro-rings">${[[t.p, g.protein, "Protein", "var(--hero-ink)"], [t.c, g.carb, "Karbonhidrat", "var(--hero-accent)"], [t.f, g.fat, "Yağ", "#e9a58d"]].map(([v, goal, lbl, col]) => `<div><div class="ring">${ringSvg(66, 7, goal ? v / goal * 100 : 0, col, "var(--hero-track)")}<div class="rc"><b>${goal ? Math.round(v / goal * 100) : 0}%</b></div></div><div class="lbl">${lbl}</div><div class="val">${Math.round(v)} / ${goal} g</div><div class="rem ${goal && v > goal ? "over" : ""}">${goal ? (v > goal ? Math.round(v - goal) + " g fazla" : Math.round(goal - v) + " g kaldı") : ""}</div></div>`).join("")}</div>
  </div>
  ${dayReviewCard(d, t, g, budget, isToday)}
  ${suggestCard(d, t, g, budget, isToday)}
  ${MEALS.map(([id, name]) => {
    const items = d.meals[id], mt = sum(items);
    return `<div class="card meal${items.length ? "" : " empty"}"><h3><span><i class="meal-ico" style="font-style:normal">${MEAL_ICON[id]}</i><span class="mt"><b>${name}</b>${items.length ? `<small>${items.length} kalem · P ${Math.round(mt.p)} · K ${Math.round(mt.c)} · Y ${Math.round(mt.f)}</small>` : `<small>${(d.skipped || {})[id] ? "Atlandı" : "Henüz eklenmedi"}</small>`}</span></span>${items.length ? `<span class="kpill">${Math.round(mt.kcal)} kcal</span>` : ""}</h3>
      ${items.map((it, i) => `<div class="item"><div><span class="in">${esc(it.name)}${it.ai ? " ✨" : ""}<small class="inl"> · ${esc(it.desc)}</small></span><span class="mc"><i class="p">P ${it.p}</i><i class="c">K ${it.c}</i><i class="f">Y ${it.f}</i></span></div><div class="ik"><b>${it.kcal}</b><small>kcal</small></div><div class="ia"><button class="del" data-fav="${id}:${i}" title="Favori" style="color:#d97706">${isFav(it) ? "★" : "☆"}</button><button class="del" data-del="${id}:${i}" aria-label="Sil">✕</button></div></div>`).join("")}
      ${(d.skipped || {})[id] ? `<div class="mu" style="margin-top:8px">⏭ Bu öğün atlandı <button class="del" data-unskip="${id}" style="color:var(--g)">Geri al</button></div>`
        : `<div class="row" style="margin-top:8px"><button class="sec" data-add="${id}">+ Ekle</button>${(() => { const ym = yesterdayMeal(id, d); return ym ? `<button class="sec" data-copy="${id}">↩ Dünkünü kopyala (${Math.round(sum(ym).kcal)})</button>` : ""; })()}${(() => { const pm = planned(id, d); return pm ? `<button class="sec" data-plan="${id}">📋 Plandaki: ${esc(pm.name)} (${Math.round(menuKcal(pm.id) * S.weekScale)})</button>` : ""; })()}${items.length ? "" : `<button class="sec" data-skip="${id}" style="color:var(--mu);border-color:var(--bd)">Atla</button>`}</div>`}</div>`;
  }).join("")}
  <div class="card act">
    <div class="row sp"><b>🏃 Günlük hareket</b><span class="mu">${d.workout ? "Spor ✓" : "Spor yok"}</span></div>
    <div class="act-tiles">
      <div class="t steps"><span>👟 Adım</span><b>${(d.steps || 0).toLocaleString("tr-TR")}</b><i class="bar"><u style="width:${Math.min(100, Math.round((d.steps || 0) / 100))}%"></u></i><small>hedef 10.000</small></div>
      <div class="t kc"><span>🔥 Yakılan</span><b>${burned}</b><small>kcal (adım)</small></div>
      <div class="t bn"><span>➕ Bütçeye</span><b>+${bonus}</b><small>kcal</small></div>
    </div>
    <div class="row" style="margin-top:12px"><input id="steps" type="number" inputmode="numeric" value="${d.steps || ""}" placeholder="${isToday ? "Bugünkü" : "Günün"} adım sayısı"><button id="stepsave">Kaydet</button></div>
    <div class="act-sport"><div><b>💪 Spor</b>${d.workoutPlan ? `<div class="mu">${esc(d.workoutPlan)}</div>` : `<div class="mu">${d.workout ? "Antrenman tamamlandı" : "Henüz işaretlenmedi"}</div>`}</div><button class="${d.workout ? "" : "sec"}" id="wtick">${d.workout ? "✓ Yaptım" : isToday ? "Bugün spor yaptım" : "Bu gün spor yaptım"}</button></div>
    ${d.workout ? `<div class="row" style="margin-top:8px"><input id="wmin" type="number" inputmode="numeric" min="1" max="600" value="${d.workoutMin || ""}" placeholder="Antrenman süresi (dk, isteğe bağlı)" aria-label="Antrenman süresi, dakika"></div>` : ""}
    <details style="margin-top:10px"><summary class="mu">⚙️ Adım kalorisi ayarı</summary>
    <label>Adımdan yakılan kalorinin ne kadarı bütçeme eklensin?</label>
    <select id="credit">${[[0, "Hiç ekleme"], [50, "Yarısı (önerilen)"], [100, "Tamamı"]].map(([v, l]) => `<option value="${v}" ${S.stepCredit === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <div class="mu" style="margin-top:6px">Günlük hedefin aktivite seviyeni zaten içerdiği için yarısı önerilir; adımlar iki kez sayılmasın.</div></details>
  </div>
  <div class="card wcard">
    <div class="row sp"><div><span class="wl">💧 Su</span><div class="wbig"><b>${(d.water * 0.25).toFixed(2).replace(/\.?0+$/, "")}</b><span> / ${g.water} L</span></div></div>
      <div class="wbtns"><button class="sec" id="wminus" aria-label="Bir bardak azalt" ${d.water ? "" : "disabled"}>−</button><button id="wplus" aria-label="Bir bardak ekle">+ Bardak</button></div></div>
    <div class="wbar"><i style="width:${Math.min(100, Math.round(d.water * 250 / (g.water * 10)))}%"></i></div>
    <div class="mu" style="margin-top:6px">${d.water} / ${glasses} bardak · 250 ml</div>
    ${waterHint(d, glasses)}<div class="water">${Array.from({ length: glasses }, (_, i) => `<span class="${i < d.water ? "on" : ""}" data-w="${i + 1}" role="button" aria-label="${i + 1}. bardak">${GLASS}</span>`).join("")}</div>
  </div>
  ${suppCard(d)}
  ${balanceCard(d, left)}
  <div class="card"><label>${isToday ? "Bugünkü kilo (kg)" : "Bu günün kilosu (kg)"}</label><div class="row"><input id="wt" type="number" step="0.1" value="${d.weight ?? ""}" placeholder="${S.profile.weight}"><button id="wtsave">Kaydet</button></div></div>
  <button class="sec" id="shot" style="width:100%">📸 Günlük kartı indir</button>`;

  if ($("#wmin")) $("#wmin").onchange = e => { const v = Math.round(+e.target.value); if (v > 0 && v <= 600) d.workoutMin = v; else delete d.workoutMin; save(); toast(v > 0 ? "Süre kaydedildi" : "Süre temizlendi"); };
  $("#wtick").onclick = () => { if (d.workout) { delete d.workout; delete d.workoutPlan; delete d.workoutMin; } else d.workout = true; save(); renderToday(); };
  $("#wplus").onclick = () => { d.water++; save(); renderToday(); };
  $("#wminus").onclick = () => { if (d.water > 0) { d.water--; save(); renderToday(); } };
  document.querySelectorAll("[data-w]").forEach(el => el.onclick = () => { const n = +el.dataset.w; d.water = d.water === n ? n - 1 : n; save(); renderToday(); });
  document.querySelectorAll("[data-del]").forEach(el => el.onclick = () => { const [m, i] = el.dataset.del.split(":"); const [gone] = d.meals[m].splice(+i, 1); save(); renderToday();
    toast("Silindi", { label: "Geri al", fn: () => { d.meals[m].splice(Math.min(+i, d.meals[m].length), 0, gone); save(); renderToday(); } }); });
  document.querySelectorAll("[data-add]").forEach(el => el.onclick = () => openAdd(el.dataset.add));
  document.querySelectorAll("[data-copy]").forEach(el => el.onclick = () => {
    const slot = el.dataset.copy, ym = yesterdayMeal(slot, d); if (!ym) return;
    d.meals[slot].push(...ym.map(({ plan, ...i }) => ({ ...i })));
    save(); renderToday(); toast("Dünkü öğün kopyalandı");
  });
  document.querySelectorAll("[data-fav]").forEach(el => el.onclick = () => {
    const [m, i] = el.dataset.fav.split(":"), it = d.meals[m][+i];
    if (isFav(it)) S.favorites = S.favorites.filter(f => favKey(f) !== favKey(it));
    else { const { plan, ...f } = it; S.favorites = [f, ...S.favorites].slice(0, 40); }
    save(); renderToday();
  });
  document.querySelectorAll("[data-plan]").forEach(el => el.onclick = () => {
    const slot = el.dataset.plan, m = planned(slot, d); if (!m) return;
    const mc = macros(m), sc = S.weekScale, r1 = v => +(v * sc).toFixed(1);
    d.meals[slot].push({ name: m.name, desc: sc === 1 ? "1 porsiyon" : `1 porsiyon ×${sc}`, kcal: Math.round(mc.kcal * sc), p: r1(mc.p), c: r1(mc.c), f: r1(mc.f), plan: m.id });
    if (d.skipped) delete d.skipped[slot];
    save(); renderToday(); toast(`${m.name} eklendi`);
  });
  document.querySelectorAll("[data-sug]").forEach(el => el.onclick = () => {
    const [id, slot] = el.dataset.sug.split(":"), m = MENUS.find(x => x.id === id); if (!m) return;
    const mc = macros(m);
    d.meals[slot].push({ name: m.name, desc: "1 porsiyon", kcal: mc.kcal, p: mc.p, c: mc.c, f: mc.f });
    if (d.skipped) delete d.skipped[slot];
    save(); renderToday(); toast(`${m.name} eklendi`);
  });
  if ($("#sdl")) $("#sdl").onchange = e => { S.dislikes = [...new Set(e.target.value.split(",").map(x => x.trim().toLocaleLowerCase("tr")).filter(Boolean))].slice(0, 30); save(); renderToday(); };
  document.querySelectorAll("[data-sp]").forEach(el => el.onclick = () => { const id = el.dataset.sp; (d.supps ||= {})[id] = !d.supps[id]; save(); renderToday(); });
  document.querySelectorAll("[data-spdel]").forEach(el => el.onclick = () => { S.supps = S.supps.filter(x => x.id !== el.dataset.spdel); save(); renderToday(); });
  if ($("#spadd")) $("#spadd").onclick = () => {
    const name = $("#spn").value.trim(), time = $("#spt").value;
    if (!name || !time) return toast("Ad ve saat gir");
    S.supps.push({ id: "s" + Date.now(), name, time }); save(); renderToday();
  };
  document.querySelectorAll("[data-skip]").forEach(el => el.onclick = () => { (d.skipped ||= {})[el.dataset.skip] = true; save(); renderToday(); });
  document.querySelectorAll("[data-unskip]").forEach(el => el.onclick = () => { delete d.skipped[el.dataset.unskip]; save(); renderToday(); });
  document.querySelectorAll("[data-rev]").forEach(el => el.onclick = () => {
    const [slot, id, sc] = el.dataset.rev.split(":"), m = MENUS.find(x => x.id === id), mc = macros(m), k = +sc;
    d.meals[slot].push({ name: m.name, desc: `${String(k).replace(".", ",")} porsiyon`, kcal: Math.round(mc.kcal * k), p: +(mc.p * k).toFixed(1), c: +(mc.c * k).toFixed(1), f: +(mc.f * k).toFixed(1) });
    save(); toast("Eklendi"); renderToday();
  });
  if ($("#qk")) $("#qk").onclick = () => {
    const kcal = Math.round(+$("#qkc").value); if (!kcal || kcal < 0) return toast("Kaloriyi gir");
    const nm = $("#qkn").value.trim() || "Dışarıda yemek";
    // Makro dağılımı bilinmediği için tipik bir karışım varsayılır (%20 protein, %45 karb., %35 yağ)
    d.meals[$("#qkm").value].push({ name: nm, desc: "elle girildi (makrolar tahmini)", kcal, p: +(kcal * 0.2 / 4).toFixed(1), c: +(kcal * 0.45 / 4).toFixed(1), f: +(kcal * 0.35 / 9).toFixed(1) });
    save(); toast("Eklendi, gün yeniden dengelendi"); renderToday();
  };
  $("#stepsave").onclick = () => { d.steps = Math.max(0, parseInt($("#steps").value) || 0); save(); renderToday(); };
  $("#credit").onchange = e => { S.stepCredit = +e.target.value; save(); renderToday(); };
  $("#wtsave").onclick = () => {
    const v = parseFloat($("#wt").value); if (!v) return;
    d.weight = v;
    if (viewDate === todayStr()) { S.profile.weight = v; S.plan = { ...S.plan, ...calcTargets(S.profile), goal: S.profile.goal }; toast("Kilo kaydedildi, hedefler güncellendi"); } else toast("Kilo kaydedildi");
    save(); renderToday();
  };
  bindNudge();
  $("#shot").onclick = dailyCard;
  $("#prevd").onclick = () => goDay(shiftKey(viewDate, -1));
  $("#nextd").onclick = () => goDay(shiftKey(viewDate, 1));
  if ($("#todayd")) $("#todayd").onclick = () => goDay(todayStr());
}

function waterHint(d, glasses) {
  if (viewDate !== todayStr()) return "";
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const expected = Math.round(glasses * Math.min(1, Math.max(0, (h - 8) / 14))); // 08:00-22:00 arası eşit dağılım
  return d.water + 2 <= expected ? `<div class="note" style="margin-top:8px">💧 Şu ana kadar ~${expected} bardak içmiş olmalıydın; bir bardak su iç.</div>` : "";
}

// ---------- Takviye / vitamin ----------
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
function suppCard(d) {
  d.supps ||= {};
  const list = [...S.supps].sort((a, b) => toMin(a.time) - toMin(b.time));
  const doneN = list.filter(x => d.supps[x.id]).length;
  const due = viewDate === todayStr() ? list.filter(x => !d.supps[x.id] && toMin(x.time) <= nowMin()) : [];
  return `<div class="card"><div class="row sp"><b>💊 Takviyeler</b><span class="mu">${list.length ? `${doneN}/${list.length} alındı` : ""}</span></div>
  ${due.length ? `<div class="note" style="margin-top:8px">⏰ Zamanı geldi: ${due.map(x => esc(x.name)).join(", ")}</div>` : ""}
  ${list.map(x => `<div class="item"><div data-sp="${x.id}" style="cursor:pointer;flex:1;${d.supps[x.id] ? "opacity:.5;text-decoration:line-through" : ""}">${d.supps[x.id] ? "✅" : "⬜"} ${esc(x.name)} <span class="mu">· ${x.time}</span></div><button class="del" data-spdel="${x.id}">✕</button></div>`).join("")}
  <details style="margin-top:8px"${list.length ? "" : " open"}><summary class="mu" style="cursor:pointer">+ Takviye / vitamin ekle</summary>
    <div class="row" style="margin-top:8px"><input id="spn" placeholder="Örn. D vitamini" style="flex:2"><input id="spt" type="time" aria-label="Takviye saati" value="09:00" style="flex:1"></div>
    <button id="spadd" class="sec" style="width:100%;margin-top:8px">Ekle</button></details>
  <div class="mu" style="margin-top:8px">Tarayıcı uygulaması kapalıyken bildirim gönderemez; uygulamayı açtığında zamanı gelenler burada görünür. Takviyeleri doktorunun önerisine göre kullan.</div></div>`;
}

// ---------- Kaçamak / günü dengele ----------
function balanceCard(d, left) {
  d.skipped ||= {};
  const empty = MEALS.map(m => m[0]).filter(id => !d.meals[id].length && !d.skipped[id]);
  const rv = reviseDay({ remaining: left, slots: empty, diet: S.planDiet });
  const eaten = MEALS.some(([id]) => d.meals[id].length);
  const skipped = Object.keys(d.skipped).length;
  const sorry = `<div class="row" style="margin-top:8px;flex-wrap:wrap"><input id="qkn" placeholder="Ne yedin? (örn. döner)" style="flex:2;min-width:120px"><input id="qkc" type="number" inputmode="numeric" placeholder="kcal" style="flex:1;min-width:70px"><select id="qkm" aria-label="Öğün" style="flex:1;min-width:90px">${MEALS.map(([id, n]) => `<option value="${id}">${n}</option>`).join("")}</select></div><button id="qk" style="width:100%;margin-top:8px">Dışarıda yedim, ekle</button>`;
  if (viewDate !== todayStr()) return `<div class="card"><details><summary class="mu" style="cursor:pointer">🍔 Planda olmayan bir şey yedim</summary>${sorry}</details></div>`;
  let body = "";
  if (rv.over) {
    body = `<div class="note">Bugünün bütçesini <b>${rv.over} kcal</b> aştın. Tek bir gün genel gidişatı bozmaz; aç kalarak telafi etmeye çalışma. ${rv.uncovered ? "Fazlalık büyük olduğu için hepsini telafi etmek gerekmez: " : ""}İstersen önümüzdeki <b>${rv.days} gün</b> her gün yaklaşık <b>${rv.perDay} kcal</b> daha az yemen yeterli.${empty.length ? " Kalan öğünlerini hafif tut:" : ""}</div>`;
  }
  if (empty.length && (eaten || skipped)) {
    body += `<div class="mu" style="margin:10px 0 4px">${rv.over ? "Hafif seçenekler" : `Kalan <b>${Math.max(left, 0)}</b> kcal'i boş öğünlere şöyle bölebilirsin`}</div>`;
    body += rv.rows.map(r => `<div style="margin-top:8px"><b>${mealName(r.slot)}</b> <span class="mu">${rv.over ? "" : `· hedef ≈ ${r.target} kcal`}</span>
      ${r.picks.map(p => `<div class="item"><div>${p.menu.name}<small>${String(p.scale).replace(".", ",")} porsiyon · ${p.kcal} kcal</small></div><button class="sec" data-rev="${r.slot}:${p.menu.id}:${p.scale}">+ Ekle</button></div>`).join("") || `<div class="mu">Bu diyette menü yok</div>`}</div>`).join("");
    if (rv.tooLow) body += `<div class="note">Kalan bütçen çok az. Öğün atlamak yerine hafif bir şey ye; çok düşük kalori tüketmek önerilmez. Gerekirse farkı yarına yay.</div>`;
  } else if (!empty.length && eaten && !rv.over) {
    body += `<div class="mu" style="margin-top:8px">Tüm öğünler tamam. ✅</div>`;
  }
  return `<div class="card"><b>⚖️ Günü dengele</b><div class="mu" style="margin-top:2px">Dışarıda yediysen veya öğün atladıysan günün kalanını yeniden düzenlerim.</div>${body}<details style="margin-top:10px"><summary class="mu" style="cursor:pointer">🍔 Planda olmayan bir şey yedim</summary>${sorry}</details></div>`;
}

// ---------- Yapay zekâ tahmini (sunucu: /api/estimate) ----------
async function callEstimate(payload) {
  let r;
  try { r = await fetch("/api/estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); }
  catch { throw new Error(location.protocol === "file:" || location.hostname === "localhost" ? "Yapay zekâ sadece yayınlanmış sitede çalışır (Vercel adresinden aç)" : "Sunucuya ulaşılamadı (internet bağlantını veya reklam engelleyiciyi kontrol et)"); }
  const txt = await r.text(); let j;
  try { j = JSON.parse(txt); } catch { throw new Error(`Sunucu beklenmeyen yanıt verdi (HTTP ${r.status}). ${txt.replace(/\s+/g, " ").slice(0, 80)}`); }
  if (!Array.isArray(j.items)) throw new Error((j.error || "hata") + (j.detail ? ": " + j.detail : ""));
  return j.items;
}
// Telefon fotoğrafları birkaç MB olur; sunucu sınırı (~4,5 MB) için küçültüp JPEG'e çevirir
function shrinkImage(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", 0.8).split(",")[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Fotoğraf okunamadı")); };
    img.src = url;
  });
}

// ---------- Yemek ekleme ----------
function openAdd(mealId) {
  const name = MEALS.find(m => m[0] === mealId)[1];
  $("#app").innerHTML = `<h1>${name} ekle${viewDate !== todayStr() ? ` · ${dayLabel(viewDate)}` : ""}</h1>
  <div class="card">
    <label>Ne yedin? (örn: 2 yumurta, 150 g tavuk, 1 dilim ekmek)</label>
    <textarea id="txt" rows="3" placeholder="2 yumurta, 1 dilim ekmek, 5 zeytin"></textarea>
    <div class="row" style="margin-top:10px"><button id="go">Hesapla</button><button class="sec" id="photoBtn">📷 Fotoğraf</button><button class="sec" id="mic" hidden aria-label="Sesle yaz">🎤</button><input id="photo" type="file" accept="image/*" capture="environment" hidden></div>
    <div id="sug" class="chips" style="margin-top:8px"></div>
    <div class="mu" style="margin-top:8px">Listede olanlar anında hesaplanır; bulunamayanlar için yapay zekâ tahmini (✨) kullanılır.</div>
  </div>
  ${S.favorites.length ? `<div class="card"><b>⭐ Favorilerim</b>${S.favorites.map((f, i) => `<div class="item"><div>${esc(f.name)}<small>${esc(f.desc)} · ${f.kcal} kcal</small></div><div><button class="sec" data-favadd="${i}">+ Ekle</button> <button class="del" data-favdel="${i}">✕</button></div></div>`).join("")}</div>` : ""}
  <div id="res"></div><button class="sec" id="back" style="width:100%">← Geri</button>`;
  $("#back").onclick = renderToday;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const mic = $("#mic"); mic.hidden = false; let rec = null;
    mic.onclick = () => {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = "tr-TR"; rec.interimResults = false; rec.maxAlternatives = 1;
      mic.textContent = "⏹"; toast("Dinliyorum…");
      rec.onresult = ev => { const t = ev.results[0][0].transcript.trim(); const box = $("#txt"); box.value = (box.value.trim() ? box.value.trim() + ", " : "") + t; box.dispatchEvent(new Event("input")); $("#go").click(); };
      rec.onerror = () => toast("Ses alınamadı; izni kontrol et");
      rec.onend = () => { rec = null; mic.textContent = "🎤"; };
      try { rec.start(); } catch { rec = null; mic.textContent = "🎤"; }
    };
  }
  document.querySelectorAll("[data-favadd]").forEach(el => el.onclick = () => { const { ...f } = S.favorites[+el.dataset.favadd]; day().meals[mealId].push(f); save(); toast("Eklendi"); renderToday(); });
  document.querySelectorAll("[data-favdel]").forEach(el => el.onclick = () => { S.favorites.splice(+el.dataset.favdel, 1); save(); openAdd(mealId); });
  $("#txt").oninput = () => {
    const v = $("#txt").value, cut = Math.max(v.lastIndexOf(","), v.lastIndexOf("\n"), v.lastIndexOf(";"), v.lastIndexOf("+")), seg = v.slice(cut + 1);
    const m = seg.match(/^(\s*(?:\d+(?:[.,]\d+)?\s*)?(?:(?:gram|gr|g|ml|adet|dilim|kase|bardak|porsiyon|yemek kaşığı|tatlı kaşığı|kutu|fincan|kare|ölçek)\s+)?)(.*)$/i);
    const sg = suggestFoods(m[2].trim(), S.customFoods);
    $("#sug").innerHTML = sg.map((x, i) => `<button class="chip" data-sg="${i}">${x.custom ? "💾 " : ""}${esc(x.name)} <span class="mu">· ${x.hint}</span></button>`).join("");
    document.querySelectorAll("[data-sg]").forEach(b => b.onclick = () => {
      const x = sg[+b.dataset.sg], lead = m[1].trim();
      $("#txt").value = v.slice(0, cut + 1) + (cut >= 0 ? " " : "") + (lead ? lead + " " : "") + x.name + ", ";
      $("#sug").innerHTML = ""; $("#txt").focus();
    });
  };
  let pending = [];
  const showRes = (items, note = "") => {
    pending = items;
    const draw = () => {
      const t = sum(pending);
      $("#res").innerHTML = `<div class="card"><b>Sonuç</b>${note}
      ${pending.map((it, i) => it.ai ? `<div class="item" style="display:block"><div>${esc(it.name)} ✨<small>${esc(it.desc)} · tahmin, düzenleyebilirsin</small></div>
        <div class="row" style="margin-top:6px;flex-wrap:wrap;gap:6px">${[["kcal", "kcal"], ["p", "P"], ["c", "K"], ["f", "Y"]].map(([k, l]) => `<label style="flex:1;min-width:60px;margin:0"><span class="mu">${l}</span><input type="number" inputmode="decimal" step="any" min="0" data-ed="${i}:${k}" value="${it[k]}"></label>`).join("")}</div>
        <div class="row" style="margin-top:6px"><button class="sec" data-save="${i}" ${it.saved ? "disabled" : ""}>${it.saved ? "✓ Listemde" : "💾 Kendi listeme kaydet"}</button></div></div>`
        : `<div class="item"><div>${esc(it.name)}<small>${esc(it.desc)} · P${it.p} K${it.c} Y${it.f}</small></div><div>${it.kcal} kcal</div></div>`).join("")}
      <div class="row sp" style="margin-top:10px"><b id="tot">Toplam ${Math.round(t.kcal)} kcal</b><button id="ok">Günlüğe ekle</button></div></div>`;
      document.querySelectorAll("[data-ed]").forEach(el => el.oninput = () => {
        const [i, k] = el.dataset.ed.split(":"), v = Math.max(0, parseFloat(el.value) || 0);
        pending[+i][k] = k === "kcal" ? Math.round(v) : +v.toFixed(1); pending[+i].saved = false;
        $("#tot").textContent = `Toplam ${Math.round(sum(pending).kcal)} kcal`;
      });
      document.querySelectorAll("[data-save]").forEach(el => el.onclick = () => {
        const it = pending[+el.dataset.save], al = it.name.toLocaleLowerCase("tr").trim();
        if (!al || !(it.kcal > 0)) return toast("Önce kaloriyi gir");
        S.customFoods = [{ n: it.name, a: [al], k: [it.kcal, it.p, it.c, it.f], unit: 1, unitName: "porsiyon", pp: true }, ...S.customFoods.filter(f => !f.a.includes(al))].slice(0, 100);
        it.saved = true; save(); toast(`"${al}" listene eklendi (1 porsiyon)`); draw();
      });
      $("#ok").onclick = () => { day().meals[mealId].push(...pending.map(({ saved, ...i }) => i)); save(); toast("Eklendi"); renderToday(); };
    };
    draw();
  };
  $("#go").onclick = async () => {
    const text = $("#txt").value.trim(); if (!text) return;
    const { found, missing } = parseMeal(text, S.customFoods);
    let items = [...found], note = "";
    if (missing.length) {
      $("#go").disabled = true; $("#go").textContent = "Tahmin ediliyor…";
      try {
        items.push(...await callEstimate({ text: missing.join(", ") }));
      } catch (e) { note = `<div class="note">Şunlar hesaplanamadı: ${esc(missing.join(", "))}. (${esc(e.message)})</div>`; }
      $("#go").disabled = false; $("#go").textContent = "Hesapla";
    }
    if (!items.length) { $("#res").innerHTML = note || `<div class="note">Bir şey bulunamadı.</div>`; return; }
    showRes(items, note);
  };
  $("#photoBtn").onclick = () => $("#photo").click();
  $("#photo").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $("#res").innerHTML = `<div class="card">Fotoğraf analiz ediliyor…</div>`;
    try {
      showRes(await callEstimate({ image: await shrinkImage(f), mime: "image/jpeg" }), `<div class="note">Fotoğraftan tahmin; porsiyonları kontrol et.</div>`);
    } catch (err) { $("#res").innerHTML = `<div class="note">Analiz başarısız: ${esc(err.message)}</div>`; }
  };
}

// ---------- Günlük profil kartı (PNG) ----------
function dailyCard() {
  const g = S.plan, d = day(), t = dayTotals(d);
  const base = d.target || g.kcal, wt = weightOn(viewDate);
  const bn = Math.round(stepKcal(d.steps || 0, wt) * S.stepCredit / 100), budget = base + bn, left = Math.round(budget - t.kcal);
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), CREAM = "#f3f1e8", FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";
  const txt = (s, px, y, { w = "", al = "center", col = CREAM, xx = W / 2, a = 1 } = {}) => { x.save(); x.globalAlpha = a; x.fillStyle = col; x.textAlign = al; x.font = `${w} ${px}px ${FONT}`.trim(); x.fillText(s, xx, y); x.restore(); };
  const ring = (cx, cy, r, lw, pct, col) => {
    x.save(); x.lineWidth = lw; x.lineCap = "round";
    x.strokeStyle = "rgba(243,241,232,.16)"; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
    const p = Math.min(Math.max(pct, 0), 100) / 100;
    if (p > 0) { x.strokeStyle = col; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); x.stroke(); }
    x.restore();
  };
  const panel = (px, py, pw, ph, rad, al) => { x.save(); x.fillStyle = `rgba(243,241,232,${al})`; x.beginPath(); if (x.roundRect) x.roundRect(px, py, pw, ph, rad); else x.rect(px, py, pw, ph); x.fill(); x.restore(); };
  // arka plan
  const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#2d4f41"); gr.addColorStop(1, "#4e7c69"); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.save(); x.fillStyle = "rgba(243,241,232,.05)"; x.beginPath(); x.arc(980, 120, 260, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(60, 1240, 300, 0, Math.PI * 2); x.fill(); x.restore();
  // başlık
  txt("Günlük Kart", 60, 112, { w: "bold", al: "left", xx: 70 });
  txt(parseKey(viewDate).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }), 34, 164, { al: "left", xx: 70, a: .8 });
  // ana kalori halkası
  const cx = W / 2, cy = 470, over = left < 0;
  ring(cx, cy, 190, 42, t.kcal / budget * 100, over ? "#e9a58d" : CREAM);
  txt(String(Math.abs(left)), 120, cy + 30, { w: "bold" });
  txt(over ? "kcal aştın" : "kcal kaldı", 38, cy + 82, { a: .85 });
  txt(`Yenen ${Math.round(t.kcal)}  ·  Bütçe ${budget}${bn ? ` (${base} + ${bn} adım)` : ""}`, 34, 735, { a: .9 });
  // makro halkaları
  [["Protein", t.p, g.protein, "#cfe3d6", 210], ["Karbonhidrat", t.c, g.carb, "#e8c98f", 540], ["Yağ", t.f, g.fat, "#e9a58d", 870]].forEach(([lbl, v, goal, col, mx]) => {
    const pc = goal ? Math.round(v / goal * 100) : 0;
    ring(mx, 905, 88, 22, pc, col);
    txt(pc + "%", 44, 920, { w: "bold", xx: mx });
    txt(lbl, 34, 1040, { xx: mx, a: .85 });
    txt(`${Math.round(v)} / ${goal} g`, 34, 1084, { w: "bold", xx: mx });
  });
  // alt bilgi paneli
  panel(70, 1130, 940, 150, 36, .12);
  const water = (d.water * 0.25), fmt = n => String(+n.toFixed(1)).replace(".", ",");
  [["Su", `${fmt(water)} / ${String(g.water).replace(".", ",")} L`], ["Adım", (d.steps || 0).toLocaleString("tr-TR")], ["Spor", d.workout ? "Yapıldı" : "—"], ["Kilo", `${fmt(wt)} kg`]].forEach(([l, v], i) => {
    const mx = 70 + 940 / 8 + i * 235;
    txt(l, 28, 1185, { xx: mx, a: .7 }); txt(v, 38, 1245, { w: "bold", xx: mx });
  });
  txt(`Hedef: ${{ lose: "Kilo ver", keep: "Koru", gain: "Kilo al" }[S.profile.goal]}  ·  Diyetim`, 28, 1322, { a: .6 });
  const a = document.createElement("a"); a.download = `gunluk-kart-${viewDate}.png`; a.href = c.toDataURL("image/png"); a.click();
}

// ---------- Menü ----------
let menuF = { meal: "all", diet: "all", view: "list" };
const DIETS = [["all", "Hepsi"], ["vegan", "Vegan"], ["vejetaryen", "Vejetaryen"], ["glutensiz", "Glütensiz"], ["laktozsuz", "Laktozsuz"], ["keto", "Ketojenik"], ["akdeniz", "Akdeniz"]];
const mealName = id => MEALS.find(m => m[0] === id)[1];
const viewBar = () => `<div class="chips scroll" style="margin-bottom:12px">${[["list", "Menüler"], ["week", "Haftalık plan"], ["shop", "🛒 Alışveriş"], ["fridge", "🧊 Buzdolabı"]].map(([v, l]) => `<button class="chip ${menuF.view === v ? "on" : ""}" data-view="${v}">${l}</button>`).join("")}</div>`;
const bindViews = () => document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { menuF.view = b.dataset.view; renderMenu(); window.scrollTo(0, 0); });

// Menüyü bugünün günlüğüne ekler; haftalık plandaki porsiyon çarpanını uygular
const scaleTxt = () => S.weekScale !== 1 ? ` (×${S.weekScale})` : "";
function logMenu(id) {
  const m = MENUS.find(x => x.id === id), mc = macros(m), sc = S.weekScale || 1, r1 = v => +(v * sc).toFixed(1);
  day(todayStr()).meals[m.meal].push({ name: m.name, desc: sc === 1 ? "1 porsiyon" : `1 porsiyon ×${sc}`, kcal: Math.round(mc.kcal * sc), p: r1(mc.p), c: r1(mc.c), f: r1(mc.f) });
  save(); toast(`${m.name} günlüğe eklendi${sc === 1 ? "" : ` (×${sc}, ${Math.round(mc.kcal * sc)} kcal)`}`);
}
function renderWeek() {
  const w = S.week, tgt = S.plan.kcal;
  const opts = (slot, cur) => `<option value="">—</option>` + MENUS.filter(m => m.meal === slot).map(m => `<option value="${m.id}" ${cur === m.id ? "selected" : ""}>${m.name} (${Math.round(menuKcal(m.id) * S.weekScale)})</option>`).join("");
  $("#app").innerHTML = `<h1>Menüler</h1>${viewBar()}
<div class="wkpage"><div class="card"><b>Haftalık plan oluştur</b>
    <div class="grid2"><div><label>Diyet tipi</label><select id="pd">${DIETS.map(([v, l]) => `<option value="${v}" ${S.planDiet === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <div><label>Ara öğün</label><select id="ps"><option value="1" ${S.snacks ? "selected" : ""}>Olsun</option><option value="0" ${S.snacks ? "" : "selected"}>Olmasın</option></select></div></div>
    <button id="gen" style="width:100%;margin-top:12px">${w ? "Haftayı yeniden oluştur" : "Haftayı oluştur"}</button>
    <div class="mu" style="margin-top:6px">Günlük hedefin (${tgt} kcal) ve diyet tipine göre menüleri seçer, tekrarı azaltır. Aşağıdan istediğin öğünü değiştirebilirsin.</div></div>
  ${w ? `<div class="card"><div class="row sp"><b>Porsiyon çarpanı</b><select id="sc" style="width:auto">${[0.75, 1, 1.25, 1.5].map(v => `<option value="${v}" ${S.weekScale === v ? "selected" : ""}>×${v}</option>`).join("")}</select></div>
    <div class="mu" style="margin-top:6px">Menüler sabit porsiyondur; hedefine yaklaşmak için çarpan seçildi. Kalori ve alışveriş listesi buna göre hesaplanır.</div></div>
  <div class="weekgrid">${w.map((d, i) => { const k = dayKcal(d, S.weekScale); return `<div class="card"><div class="row sp"><b>${DAYS[i]}</b><span class="mu" style="${Math.abs(k - tgt) > tgt * 0.15 ? "color:var(--c)" : ""}">≈ ${k} / ${tgt} kcal</span></div>
    ${SLOTS.map(sl => `<label>${mealName(sl)}</label><select data-ds="${i}:${sl}">${opts(sl, d[sl])}</select>`).join("")}</div>`; }).join("")}</div>` : ""}</div>`;
  bindViews();
  $("#pd").onchange = e => { S.planDiet = e.target.value; save(); };
  $("#ps").onchange = e => { S.snacks = e.target.value === "1"; save(); };
  $("#gen").onclick = () => {
    const r = autoWeek({ target: tgt, diet: S.planDiet, snacks: S.snacks });
    S.week = r.week; S.weekScale = r.scale; S.checked = {}; save();
    const missing = SLOTS.filter(sl => r.week.every(d => !d[sl]) && (sl !== "ara" || S.snacks)).map(mealName);
    toast(missing.length ? `${missing.join(", ")} için bu diyette menü yok` : "Hafta hazır"); renderWeek();
  };
  if (w) {
    $("#sc").onchange = e => { S.weekScale = +e.target.value; S.checked = {}; save(); renderWeek(); };
    document.querySelectorAll("[data-ds]").forEach(el => el.onchange = () => { const [i, sl] = el.dataset.ds.split(":"); S.week[+i][sl] = el.value || null; S.checked = {}; save(); renderWeek(); });
  }
}

function renderShop() {
  if (!S.week) {
    $("#app").innerHTML = `<h1>Menüler</h1>${viewBar()}<div class="note">Alışveriş listesi haftalık plandan oluşur. Önce "Haftalık plan" sekmesinde haftanı oluştur.</div>`;
    return bindViews();
  }
  const groups = shoppingList(S.week, S.weekScale), done = k => !!S.checked[k];
  $("#app").innerHTML = `<h1>Menüler</h1>${viewBar()}
  ${groups.map(g => `<div class="card"><b>${g.cat}</b>${g.items.map(i => `<div class="item" data-chk="${i.key}" style="cursor:pointer;${done(i.key) ? "opacity:.45;text-decoration:line-through" : ""}"><span>${done(i.key) ? "✅" : "⬜"} ${i.label}</span><span>${i.text}</span></div>`).join("")}</div>`).join("")}
  <div class="row"><button id="cp" style="flex:1">📋 Listeyi kopyala</button><button class="sec" id="rs" style="flex:1">Tikleri sıfırla</button></div>
  <div class="note">Et, balık ve tahıllar menülerde pişmiş ağırlıkla yazılı; listede yaklaşık çiğ/kuru market ağırlığına çevrildi. Evinde olanları tikleyip çıkarabilirsin.</div>`;
  bindViews();
  document.querySelectorAll("[data-chk]").forEach(el => el.onclick = () => { const k = el.dataset.chk; S.checked[k] = !S.checked[k]; save(); renderShop(); });
  $("#rs").onclick = () => { S.checked = {}; save(); renderShop(); };
  $("#cp").onclick = async () => {
    const txt = groups.map(g => g.cat + "\n" + g.items.filter(i => !done(i.key)).map(i => `- ${i.label}: ${i.text}`).join("\n")).join("\n\n");
    try { await navigator.clipboard.writeText(txt); toast("Liste kopyalandı"); } catch { toast("Kopyalanamadı"); }
  };
}

function renderFridge() {
  const own = S.fridge, res = own.length ? fridgeMatches(own) : [];
  const full = res.filter(r => !r.missing.length);
  $("#app").innerHTML = `<h1>Menüler</h1>${viewBar()}
  <div class="card"><b>Evde neler var?</b><div class="mu" style="margin:4px 0 8px">Elindekileri seç, yapabileceğin menüleri göstereyim. (Zeytinyağı her evde var kabul edilir.)</div>
  ${CAT_ORDER.map(c => { const names = ALL_ING.filter(n => catOf(n) === c); return names.length ? `<div class="mu" style="margin:10px 0 6px">${c}</div><div class="chips">${names.map(n => `<button class="chip ${own.includes(n) ? "on" : ""}" data-fr="${n}">${plainName(n)}</button>`).join("")}</div>` : ""; }).join("")}
  ${own.length ? `<button class="sec" id="frclear" style="margin-top:12px">Seçimi temizle (${own.length})</button>` : ""}</div>
  ${own.length ? `<h2>${full.length ? `✅ Hemen yapabileceklerin (${full.length})` : "Tam eşleşen menü yok"}</h2>` : ""}
  ${res.map(r => { const m = r.menu, mc = macros(m), ok = !r.missing.length; return `<div class="card meal"><h3><span>${m.name}</span><span class="mu">${mc.kcal} kcal</span></h3>
    <div class="mu">${mealName(m.meal)} · ⏱ ${m.time} dk · ${ok ? "✅ Hepsi var" : `${r.haveCount}/${r.haveCount + r.missing.length} malzeme var`}</div>
    ${ok ? "" : `<div class="note" style="margin-top:8px">Eksik: ${r.missing.map(plainName).join(", ")}</div>`}
    <details style="margin-top:10px"><summary class="mu" style="cursor:pointer">Malzemeler ve tarif</summary>
      ${m.ing.map(i => `<div class="item"><span>${own.includes(i.n) || i.n === "zeytinyağı" ? "✔" : "✖"} ${plainName(i.n)}</span><span>${amountText(i)}</span></div>`).join("")}
      <ol style="padding-left:18px;font-size:14px">${m.steps.map(x => `<li>${x}</li>`).join("")}</ol></details>
    <div class="row" style="margin-top:8px"><button class="sec" data-log="${m.id}">+ Günlüğe ekle${scaleTxt()}</button></div></div>`; }).join("")}
  ${own.length && !res.length ? `<div class="note">Seçtiğin malzemelerle eşleşen menü yok.</div>` : ""}`;
  bindViews();
  document.querySelectorAll("[data-fr]").forEach(b => b.onclick = () => { const n = b.dataset.fr; S.fridge = S.fridge.includes(n) ? S.fridge.filter(x => x !== n) : [...S.fridge, n]; save(); const y = window.scrollY; renderFridge(); window.scrollTo(0, y); });
  if ($("#frclear")) $("#frclear").onclick = () => { S.fridge = []; save(); renderFridge(); };
  document.querySelectorAll("[data-log]").forEach(b => b.onclick = () => logMenu(b.dataset.log));
}

function renderMenu() {
  if (menuF.view === "fridge") return renderFridge();
  if (menuF.view === "week") return renderWeek();
  if (menuF.view === "shop") return renderShop();
  const mealChips = [["all", "Tümü"], ...MEALS.map(([id, n]) => [id, n])];
  const dietChips = [["all", "Hepsi"], ["pratik", "⚡ 15 dk altı"], ["vegan", "Vegan"], ["vejetaryen", "Vejetaryen"], ["glutensiz", "Glütensiz"], ["laktozsuz", "Laktozsuz"], ["keto", "Ketojenik"], ["akdeniz", "Akdeniz"]];
  const ok = m => (menuF.meal === "all" || m.meal === menuF.meal) && dietOk(m, menuF.diet);
  const list = MENUS.filter(ok);
  $("#app").innerHTML = `<h1>Menüler</h1>${viewBar()}
  <div class="card"><input id="msearch" type="search" placeholder="🔍 Menü veya malzeme ara…" autocomplete="off" style="margin-bottom:10px"><div class="chips scroll">${mealChips.map(([v, l]) => `<button class="chip ${menuF.meal === v ? "on" : ""}" data-mf="${v}">${l}</button>`).join("")}</div>
  <div class="chips scroll" style="margin-top:8px">${dietChips.map(([v, l]) => `<button class="chip ${menuF.diet === v ? "on" : ""}" data-df="${v}">${l}</button>`).join("")}</div></div>
  ${list.length ? list.map(m => { const mc = macros(m); return `<div class="card meal" data-q="${esc((m.name + " " + m.ing.map(i => i.n).join(" ")).toLocaleLowerCase("tr"))}"><h3><span><i class="meal-ico" style="font-style:normal">${MEAL_ICON[m.meal]}</i>${m.name}</span><span class="kpill">${mc.kcal} kcal</span></h3>
    <div class="mu">${MEALS.find(x => x[0] === m.meal)[1]} · ${m.type} · ⏱ ${m.time} dk</div>
    <div class="macros"><div><b style="color:var(--p)">${mc.p} g</b>Protein</div><div><b style="color:var(--c)">${mc.c} g</b>Karbonhidrat</div><div><b style="color:var(--f)">${mc.f} g</b>Yağ</div></div>
    <details style="margin-top:10px"><summary class="mu" style="cursor:pointer">Malzemeler ve tarif</summary>
      ${m.ing.map(i => `<div class="item"><span>${i.n}</span><span>${amountText(i)}</span></div>`).join("")}
      <ol style="padding-left:18px;font-size:14px">${m.steps.map(s => `<li>${s}</li>`).join("")}</ol></details>
    <div class="row" style="margin-top:8px"><button class="sec" data-log="${m.id}">+ Günlüğe ekle${scaleTxt()}</button></div></div>`; }).join("") : `<div class="note">Bu filtreye uyan menü yok.</div>`}
  <div class="note" id="mnone" hidden>Aramana uyan menü yok.</div>`;
  bindViews();
  $("#msearch").oninput = e => { const q = e.target.value.toLocaleLowerCase("tr").trim(); let n = 0; document.querySelectorAll("[data-q]").forEach(c => { const ok = !q || c.dataset.q.includes(q); c.hidden = !ok; if (ok) n++; }); $("#mnone").hidden = n > 0 || !list.length; };
  document.querySelectorAll("[data-mf]").forEach(b => b.onclick = () => { menuF.meal = b.dataset.mf; renderMenu(); });
  document.querySelectorAll("[data-df]").forEach(b => b.onclick = () => { menuF.diet = b.dataset.df; renderMenu(); });
  document.querySelectorAll("[data-log]").forEach(b => b.onclick = () => logMenu(b.dataset.log));
}

// ---------- Spor ----------
function renderWorkout() {
  if (S.activeSession && !wkv.touched) { wkv.view = "log"; wkv.touched = true; }
  if (wkv.view !== "plan") return renderTrain();
  clearInterval(sessTick); sessTick = null;
  const w = S.workout, plan = buildPlan({ equipment: S.equipment, days: w.days, level: w.level, walkOutside: w.walkOutside, goal: S.profile.goal });
  const wkNow = workoutWeeks().pop(), todayD = S.days[todayStr()] || {};
  const mp = S.myProgram;
  if (mp && migrateProgram(mp)) save();
  const myHtml = !mp ? `<div class="card"><b>🏋️ Kendi programım</b><div class="mu" style="margin:4px 0 10px">Salon programını (Gün 1-4 ve Karın Hareketleri) tek dokunuşla ekle. Sonra hareketleri düzenleyebilir, ekleyip silebilirsin.</div><button id="mp-load" style="width:100%">Programımı ekle</button></div>`
    : mp.days.map((dy, di) => { const done = todayD.workoutPlan === dy.title; return `<details class="card wk wkd"><summary class="wk-head" data-k="mp${di}"><span class="wk-day">${/^Gün (\d)/.test(dy.title) ? dy.title.match(/^Gün (\d)/)[1] : "★"}</span><div><b>${esc(dy.title.replace(/^Gün \d+ · ?/, "") || dy.title)}</b><div class="mu">${dy.ex.length} hareket${dy.sub ? " · " + esc(dy.sub) : ""}${done ? " · ✓ bugün yapıldı" : ""}</div></div></summary>
      ${dy.ex.length ? dy.ex.map((e, ei) => `<div class="ex2"><div class="ex2-top"><span class="ex2-n">${ei + 1}</span><div class="ex2-t"><b>${esc(e.n)}${GYMINFO[e.n.toLowerCase()] ? `<span class="mu" style="font-weight:500"> · ${esc(GYMINFO[e.n.toLowerCase()].m.split(" · ")[0])}</span>` : ""}</b><small>${esc(e.s)}${e.note ? ` · <span style="color:var(--sand)">${esc(e.note)}</span>` : ""}${e.rest ? ` · ${esc(e.rest)} dinlenme` : ""}</small></div><span><button class="del" data-mpe="${di}:${ei}" title="Düzenle" style="color:var(--muted)">✎</button><button class="del" data-mpd="${di}:${ei}">✕</button></span></div>${liftRow(di, ei, e)}${EXIMG[e.n.toLowerCase()] ? `<details class="exfr-d"><summary class="mu">Hareketi gör</summary><div class="exfr"><img loading="lazy" alt="${esc(e.n)} başlangıç" src="img/ex/${EXIMG[e.n.toLowerCase()]}-0.webp"><img class="b" loading="lazy" alt="${esc(e.n)} bitiş" src="img/ex/${EXIMG[e.n.toLowerCase()]}-1.webp"></div>${gymInfo(e.n)}</details>` : GYMINFO[e.n.toLowerCase()] ? `<details class="exfr-d"><summary class="mu">Nasıl yapılır?</summary>${gymInfo(e.n)}</details>` : ""}</div>`).join("") : `<div class="mu" style="padding:8px 0">Bu güne henüz hareket eklenmedi.</div>`}
      <div class="row" style="margin-top:10px"><button class="sec" data-mpa="${di}" style="flex:1">+ Hareket ekle</button><button class="${done ? "" : "sec"}" data-wdone="${esc(dy.title)}" style="flex:1">${done ? "✓ Bugün yapıldı" : "Bugün yaptım"}</button></div></details>`; }).join("")
    + `<details style="margin-bottom:12px"><summary class="mu" style="cursor:pointer">⚙️ Program ayarları</summary><div class="row" style="margin-top:6px"><button class="del" id="mp-reset" style="color:var(--muted)">Programı varsayılana sıfırla</button><button class="del" id="mp-remove">Programı sil</button></div></details>`;
  $("#app").innerHTML = `<h1>${mp ? "Spor programım" : "Evde spor programı"}</h1>${trainTabs()}<div class="card row sp"><div><b>Bu hafta</b><div class="mu">${wkNow.n >= w.days ? "Haftalık hedefe ulaştın 🎉" : `Hedefe ${w.days - wkNow.n} gün kaldı`}</div></div><div class="wk-count"><b>${wkNow.n}</b>/${w.days}</div></div>
  ${myHtml}
  <details class="card" ${mp ? "" : "open"}><summary><b>🏠 Evde otomatik program</b><span class="mu"> · ekipmana göre</span></summary><div style="margin-top:10px"><b>Elindeki ekipman</b>
    <div class="chips" style="margin-top:8px">${EQUIPMENT.map(e => `<button class="chip ${S.equipment.includes(e.id) ? "on" : ""}" data-eq="${e.id}">${e.label}</button>`).join("")}</div>
    <div class="grid2"><div><label>Haftada gün</label><select id="wd">${[2, 3, 4, 5].map(n => `<option ${w.days === n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
    <div><label>Seviye</label><select id="wl">${[["beginner", "Başlangıç"], ["intermediate", "Orta"], ["advanced", "İleri"]].map(([v, l]) => `<option value="${v}" ${w.level === v ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <label><input type="checkbox" id="wo" ${w.walkOutside ? "checked" : ""} style="width:auto"> Dışarı çıkıp yürüyebiliyorum</label></div>
  ${plan.map(p => `<details class="card wk wkd"><summary class="wk-head" data-k="auto${p.day}"><span class="wk-day">${p.day}</span><div><b>${esc(p.title)}</b><div class="mu">${p.exercises.length} hareket · tahmini ${Math.max(20, p.exercises.length * 6)} dk${todayD.workoutPlan === "Gün " + p.day + " · " + p.title ? " · ✓ bugün yapıldı" : ""}</div></div></summary>${p.exercises.map((e, n) => { const info = EXINFO[e.n]; return `<div class="ex2"><div class="ex2-top"><span class="ex2-n">${n + 1}</span><div class="ex2-t"><b>${esc(e.n)}</b>${info ? `<small>${esc(info.m)}</small>` : ""}</div><span class="setpill">${esc(e.d)}</span></div>${info ? `<details><summary class="mu">Nasıl yapılır?</summary><div class="mu" style="margin-top:4px">${esc(info.t)}</div></details>` : ""}</div>`; }).join("")}<div class="mu" style="margin-top:10px">${p.note}</div><button class="${todayD.workoutPlan === "Gün " + p.day + " · " + p.title ? "" : "sec"}" style="width:100%;margin-top:10px" data-wdone="Gün ${p.day} · ${esc(p.title)}">${todayD.workoutPlan === "Gün " + p.day + " · " + p.title ? "✓ Bugün yapıldı" : "Bugün bu antrenmanı yaptım"}</button></details>`).join("")}
  </details>
  <div class="note">Ağrı, baş dönmesi veya sağlık sorunun varsa programa başlamadan önce doktoruna danış.</div>`;
  if ($("#mp-load")) $("#mp-load").onclick = () => { S.myProgram = JSON.parse(JSON.stringify(DEFAULT_PROGRAM)); save(); renderWorkout(); toast("Program eklendi"); };
  if ($("#mp-reset")) $("#mp-reset").onclick = () => { if (confirm("Program varsayılan haline dönecek; yaptığın düzenlemeler silinecek. Devam edilsin mi?")) { S.myProgram = JSON.parse(JSON.stringify(DEFAULT_PROGRAM)); save(); renderWorkout(); } };
  if ($("#mp-remove")) $("#mp-remove").onclick = () => { if (confirm("Programın tamamı silinecek. Devam edilsin mi?")) { S.myProgram = null; save(); renderWorkout(); } };
  document.querySelectorAll("[data-mpd]").forEach(b => b.onclick = () => { const [di, ei] = b.dataset.mpd.split(":").map(Number); const [gone] = mp.days[di].ex.splice(ei, 1); save(); renderWorkout();
    toast(`"${gone.n}" silindi`, { label: "Geri al", fn: () => { mp.days[di].ex.splice(Math.min(ei, mp.days[di].ex.length), 0, gone); save(); renderWorkout(); } }); });
  bindLifts(mp);
  document.querySelectorAll("[data-mpe]").forEach(b => b.onclick = async () => { const [di, ei] = b.dataset.mpe.split(":").map(Number), e = mp.days[di].ex[ei];
    const r = await askExercise("Hareketi düzenle", { n: e.n, s: e.s, note: e.note || "" }); if (!r) return;
    Object.assign(e, { n: r.n || e.n, s: r.s, note: r.note }); save(); renderWorkout(); });
  document.querySelectorAll("[data-mpa]").forEach(b => b.onclick = async () => { const di = +b.dataset.mpa;
    const r = await askExercise("Hareket ekle", { n: "", s: "3 Set 12 Tekrar", note: "" }); if (!r || !r.n) return;
    mp.days[di].ex.push({ n: r.n, s: r.s, note: r.note, rest: "45sn" }); save(); renderWorkout(); });
  document.querySelectorAll("[data-wdone]").forEach(b => b.onclick = () => {
    const d = day(todayStr()), name = b.dataset.wdone;
    if (d.workout && d.workoutPlan === name) { delete d.workout; delete d.workoutPlan; delete d.workoutMin; toast("Antrenman işareti kaldırıldı"); }
    else { d.workout = true; d.workoutPlan = name; toast("Antrenman kaydedildi 💪"); }
    save(); renderWorkout();
  });
  document.querySelectorAll("[data-eq]").forEach(b => b.onclick = () => {
    const id = b.dataset.eq, has = S.equipment.includes(id);
    // "Ekipmansız" diğer seçeneklerle birlikte seçilemez
    if (id === "none") S.equipment = has ? [] : ["none"];
    else S.equipment = has ? S.equipment.filter(x => x !== id) : [...S.equipment.filter(x => x !== "none"), id];
    save(); renderWorkout();
  });
  $("#wd").onchange = e => { w.days = +e.target.value; save(); renderWorkout(); };
  $("#wl").onchange = e => { w.level = e.target.value; save(); renderWorkout(); };
  $("#wo").onchange = e => { w.walkOutside = e.target.checked; save(); renderWorkout(); };
  bindTrainTabs();
}

// ---------- Spor: programlar, kütüphane, antrenman kaydı (Paket 5) ----------
const wkv = { view: "plan", editId: null, cat: "all", q: "", touched: false };
const nowIso = () => new Date().toISOString();
const newId = p => p + ":" + (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID().slice(0, 12) : Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
const LIB = TR.buildLibrary({ exinfo: EXINFO, gyminfo: GYMINFO, needs: HOME_NEEDS, equipLabels: Object.fromEntries(EQUIPMENT.map(e => [e.id, e.label])), eximg: EXIMG });
const exAll = () => TR.allExercises(LIB, S.customExercises || []);
const hhmm = iso => new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`;
let sessTick = null, lastSetAt = {};
function trainTabs() {
  return `<div class="chips" role="group" aria-label="Spor görünümü" style="margin-bottom:12px">${[["plan", "Plan"], ["prog", "Programlarım"], ["log", S.activeSession ? "Antrenman ●" : "Antrenman"], ["lib", "Kütüphane"]].map(([v, l]) => `<button class="chip ${wkv.view === v || (v === "prog" && wkv.view === "edit") ? "on" : ""}" data-wview="${v}" aria-pressed="${wkv.view === v}">${l}</button>`).join("")}</div>`;
}
function bindTrainTabs() { document.querySelectorAll("[data-wview]").forEach(b => b.onclick = () => { wkv.view = b.dataset.wview; wkv.touched = true; wkv.editId = null; renderWorkout(); window.scrollTo(0, 0); }); }
function renderTrain() {
  clearInterval(sessTick); sessTick = null;
  const body = { prog: trainProgHTML, edit: trainEditHTML, lib: trainLibHTML, log: trainLogHTML }[wkv.view]();
  $("#app").innerHTML = `<h1>Spor</h1>${trainTabs()}${body}`;
  bindTrainTabs(); ({ prog: bindProg, edit: bindEdit, lib: bindLib, log: bindLog })[wkv.view]();
}
// ----- Programlarım
function trainProgHTML() {
  const progs = S.programs, planned = TR.plannedFor(progs, todayStr());
  const sess = S.activeSession;
  return `${sess ? `<div class="note" style="margin-bottom:12px">Devam eden bir antrenmanın var: <b>${esc(sess.dayTitle)}</b>. <button class="sec" data-wview="log" style="margin-top:6px">Antrenmana dön</button></div>` : ""}
  ${planned.length ? `<div class="card"><b>📅 Bugünün planı</b>${planned.map(x => `<div class="item"><div>${esc(x.program.name)}<small>${TR.WEEKDAYS[x.wd]} · ${x.items.map(i => esc(i.n)).join(", ")}</small></div><button data-wstart="${x.program.id}" ${sess ? "disabled" : ""}>Başlat</button></div>`).join("")}</div>` : ""}
  ${progs.length ? progs.map(p => { const days = p.week.map((d, i) => d.length ? `${TR.WEEKDAYS[i].slice(0, 3)} ${d.length}` : "").filter(Boolean).join(" · ");
    return `<div class="card"><div class="row sp"><b>${esc(p.name)}</b><button class="chip ${p.active ? "on" : ""}" data-pact="${p.id}" aria-pressed="${p.active}">${p.active ? "Aktif" : "Pasif"}</button></div>
      ${p.desc ? `<div class="mu" style="margin-top:4px">${esc(p.desc)}</div>` : ""}<div class="mu" style="margin-top:4px">${days || "Henüz hareket eklenmedi"}</div>
      <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="sec" data-pedit="${p.id}" style="flex:1">Düzenle</button><button class="sec" data-pcopy="${p.id}" style="flex:1">Kopyala</button><button class="sec" data-pdel="${p.id}" style="flex:1">Sil</button></div></div>`; }).join("")
    : `<div class="note">Henüz programın yok. Aşağıdan hazır bir şablon ekleyebilir veya sıfırdan oluşturabilirsin.</div>`}
  <div class="card"><button id="pnew" style="width:100%">+ Yeni program oluştur</button>
    <div class="mu" style="margin:12px 0 6px">Hazır şablonlar (eklendikten sonra düzenlenebilir)</div>
    <div class="chips">${Object.entries(TR.TEMPLATES).map(([k, t]) => `<button class="chip" data-ptpl="${k}">${t.name}</button>`).join("")}</div>
    ${S.myProgram && !progs.some(p => p.name.startsWith(S.myProgram.name)) ? `<button class="sec" id="pmy" style="width:100%;margin-top:12px">Eski "${esc(S.myProgram.name)}" programımı buraya kopyala</button>` : ""}</div>`;
}
function bindProg() {
  const add = p => { S.programs.push(p); save(); wkv.editId = p.id; wkv.view = "edit"; renderWorkout(); };
  $("#pnew").onclick = () => add(TR.newProgram({ id: newId("p"), name: "Yeni program", now: nowIso() }));
  document.querySelectorAll("[data-ptpl]").forEach(b => b.onclick = () => add(TR.fromTemplate(b.dataset.ptpl, { id: newId("p"), now: nowIso() })));
  if ($("#pmy")) $("#pmy").onclick = () => add(TR.fromMyProgram(S.myProgram, { id: newId("p"), now: nowIso() }));
  const byId = id => S.programs.find(p => p.id === id);
  document.querySelectorAll("[data-pedit]").forEach(b => b.onclick = () => { wkv.editId = b.dataset.pedit; wkv.view = "edit"; renderWorkout(); });
  document.querySelectorAll("[data-pact]").forEach(b => b.onclick = () => { const p = byId(b.dataset.pact); TR.setActive(p, !p.active, nowIso()); save(); renderWorkout(); });
  document.querySelectorAll("[data-pcopy]").forEach(b => b.onclick = () => { const c = TR.copyProgram(byId(b.dataset.pcopy), newId("p"), nowIso(), S.programs); S.programs.push(c); save(); toast(`"${c.name}" oluşturuldu (pasif)`); renderWorkout(); });
  document.querySelectorAll("[data-pdel]").forEach(b => b.onclick = async () => { const p = byId(b.dataset.pdel);
    if (!await confirmDlg("Programı sil", `"${p.name}" programı silinecek. Geçmiş antrenman kayıtların silinmeyecek.`, "Sil")) return;
    S.programs = S.programs.filter(x => x.id !== p.id); save(); renderWorkout(); });
  document.querySelectorAll("[data-wstart]").forEach(b => b.onclick = () => { const x = TR.plannedFor(S.programs, todayStr()).find(y => y.program.id === b.dataset.wstart); if (x) beginSession(x.program, x.wd, x.items); });
}
// ----- Program editörü
function trainEditHTML() {
  const p = S.programs.find(x => x.id === wkv.editId); if (!p) { wkv.view = "prog"; return trainProgHTML(); }
  return `<button class="sec" data-wview="prog" style="margin-bottom:10px">‹ Programlarım</button>
  <div class="card"><label for="pe-name">Program adı</label><input id="pe-name" maxlength="60" value="${esc(p.name)}">
    <label for="pe-desc">Açıklama</label><input id="pe-desc" maxlength="300" value="${esc(p.desc)}" placeholder="isteğe bağlı">
    <label class="row" style="gap:8px;margin-top:10px"><input type="checkbox" id="pe-act" ${p.active ? "checked" : ""} style="width:auto"> Aktif (bugünün planında görünsün)</label></div>
  ${TR.WEEKDAYS.map((dn, wd) => `<div class="card"><div class="row sp"><b>${dn}</b><span class="mu">${p.week[wd].length ? p.week[wd].length + " hareket" : "dinlenme"}</span></div>
    ${p.week[wd].map((it, i) => `<div class="item" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(it.n)}</b>
      <div class="row" style="gap:6px;margin-top:6px"><input aria-label="Set ve tekrar" data-pes="${wd}:${i}" value="${esc(it.s)}" maxlength="80" placeholder="3 Set 12 Tekrar" style="flex:2;min-width:0"><input aria-label="Dinlenme (sn)" inputmode="numeric" data-per="${wd}:${i}" value="${it.rest ?? ""}" placeholder="dinlenme sn" style="flex:1;min-width:0"></div></div>
      <div class="bm-acts"><button class="sec" data-pemv="${wd}:${i}:-1" aria-label="Yukarı taşı" ${i === 0 ? "disabled" : ""}>↑</button><button class="sec" data-pemv="${wd}:${i}:1" aria-label="Aşağı taşı" ${i === p.week[wd].length - 1 ? "disabled" : ""}>↓</button><button class="sec" data-pedl="${wd}:${i}" aria-label="${esc(it.n)} hareketini sil">Sil</button></div></div>`).join("")}
    <button class="sec" data-peadd="${wd}" style="width:100%;margin-top:8px">+ Hareket ekle</button></div>`).join("")}`;
}
function bindEdit() {
  const p = S.programs.find(x => x.id === wkv.editId); if (!p) return;
  const touch = () => { p.updatedAt = nowIso(); save(); };
  $("#pe-name").onchange = e => { p.name = e.target.value.trim().slice(0, 60) || "Program"; touch(); };
  $("#pe-desc").onchange = e => { p.desc = e.target.value.trim().slice(0, 300); touch(); };
  $("#pe-act").onchange = e => { p.active = e.target.checked; touch(); };
  document.querySelectorAll("[data-pes]").forEach(i => i.onchange = () => { const [wd, k] = i.dataset.pes.split(":").map(Number); p.week[wd][k].s = i.value.trim().slice(0, 80); touch(); });
  document.querySelectorAll("[data-per]").forEach(i => i.onchange = () => { const [wd, k] = i.dataset.per.split(":").map(Number), v = parseInt(i.value, 10); p.week[wd][k].rest = v >= 0 && v <= 3600 ? v : null; touch(); });
  document.querySelectorAll("[data-pemv]").forEach(b => b.onclick = () => { const [wd, k, d] = b.dataset.pemv.split(":").map(Number); if (TR.moveExercise(p, wd, k, d, nowIso())) { save(); renderWorkout(); } });
  document.querySelectorAll("[data-pedl]").forEach(b => b.onclick = () => { const [wd, k] = b.dataset.pedl.split(":").map(Number), gone = TR.removeExercise(p, wd, k, nowIso()); save(); renderWorkout();
    toast(`"${gone.n}" silindi`, { label: "Geri al", fn: () => { p.week[wd].splice(Math.min(k, p.week[wd].length), 0, gone); touch(); renderWorkout(); } }); });
  document.querySelectorAll("[data-peadd]").forEach(b => b.onclick = async () => { const n = await pickExercise(); if (!n) return; TR.addExercise(p, +b.dataset.peadd, { n, s: "3 Set 12 Tekrar", rest: 60 }, nowIso()); save(); renderWorkout(); });
}
// ----- Hareket seçici ve özel egzersiz diyalogları
function pickExercise() {
  return new Promise(resolve => {
    const dlg = document.createElement("dialog"); dlg.className = "dlg"; dlg.id = "pick-dlg"; let cat = "all", q = "";
    dlg.innerHTML = `<form method="dialog" novalidate><h3>Hareket seç</h3><label for="pk-q">Ara</label><input id="pk-q" autocomplete="off" placeholder="hareket adı">
      <label for="pk-c">Kategori</label><select id="pk-c"><option value="all">Tümü</option>${TR.CATEGORIES.map(c => `<option>${c}</option>`).join("")}</select>
      <div id="pk-list" style="margin-top:10px;max-height:46vh;overflow:auto"></div>
      <div class="row" style="margin-top:12px"><button type="button" class="sec" id="pk-new">+ Yeni egzersiz</button><button type="button" class="sec" id="pk-no">Vazgeç</button></div></form>`;
    let done = false; const fin = v => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    const draw = () => { const list = exAll().filter(e => (cat === "all" || e.cat === cat) && (!q || TR.norm(e.n).includes(TR.norm(q)))).slice(0, 80);
      dlg.querySelector("#pk-list").innerHTML = list.length ? list.map(e => `<button type="button" class="sec" data-pk="${esc(e.n)}" style="display:block;width:100%;text-align:left;margin-bottom:6px">${esc(e.n)}<small class="mu"> · ${e.cat}</small></button>`).join("") : `<div class="mu">Eşleşen hareket yok. "+ Yeni egzersiz" ile ekleyebilirsin.</div>`;
      dlg.querySelectorAll("[data-pk]").forEach(b => b.onclick = () => fin(b.dataset.pk)); };
    dlg.querySelector("#pk-q").oninput = e => { q = e.target.value; draw(); }; dlg.querySelector("#pk-c").onchange = e => { cat = e.target.value; draw(); };
    dlg.querySelector("#pk-no").onclick = () => fin(null); dlg.addEventListener("cancel", ev => { ev.preventDefault(); fin(null); });
    dlg.querySelector("#pk-new").onclick = async () => { const n = await askCustomExercise(q); if (n) fin(n); };
    document.body.appendChild(dlg); draw(); dlg.showModal(); dlg.querySelector("#pk-q").focus();
  });
}
function askCustomExercise(prefill = "") {
  return new Promise(resolve => {
    const dlg = document.createElement("dialog"); dlg.className = "dlg"; dlg.id = "cx-dlg";
    const opts = (arr, sel) => arr.map(x => `<option ${x === sel ? "selected" : ""}>${x}</option>`).join("");
    dlg.innerHTML = `<form method="dialog" novalidate><h3>Kendi egzersizim</h3>
      <label for="cx-n">Hareket adı</label><input id="cx-n" maxlength="60" value="${esc(prefill)}">
      <label for="cx-c">Kategori</label><select id="cx-c">${opts(TR.CATEGORIES, "")}</select>
      <label for="cx-m">Hedef kas grubu</label><input id="cx-m" maxlength="80" placeholder="ör. Üst göğüs · Ön omuz">
      <label for="cx-t">Türü</label><select id="cx-t">${opts(TR.TYPES, "Güç")}</select>
      <label for="cx-e">Ekipman</label><input id="cx-e" maxlength="60" placeholder="ör. Dambıl, Kablo">
      <label for="cx-l">Seviye</label><select id="cx-l">${opts(TR.LEVELS, "Başlangıç")}</select>
      <label for="cx-d">Kısa açıklama</label><input id="cx-d" maxlength="300" placeholder="isteğe bağlı">
      <div id="cx-err" class="note" role="alert" style="display:none;margin-top:10px"></div>
      <div class="row" style="margin-top:14px"><button type="button" class="sec" id="cx-no">İptal</button><button id="cx-ok">Ekle</button></div></form>`;
    const q = s => dlg.querySelector(s); let done = false; const fin = v => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    q("#cx-no").onclick = () => fin(null); dlg.addEventListener("cancel", ev => { ev.preventDefault(); fin(null); });
    q("form").onsubmit = ev => { ev.preventDefault();
      const r = TR.validateCustom({ n: q("#cx-n").value, cat: q("#cx-c").value, muscle: q("#cx-m").value, type: q("#cx-t").value, equip: q("#cx-e").value, level: q("#cx-l").value, desc: q("#cx-d").value }, LIB, S.customExercises, newId("cx"));
      if (!r.ok) { const e = q("#cx-err"); e.style.display = ""; e.textContent = r.errors.join(" · "); return; }
      S.customExercises.push(r.value); save(); toast(`"${r.value.n}" eklendi`); fin(r.value.n); };
    document.body.appendChild(dlg); dlg.showModal(); q("#cx-n").focus();
  });
}
// ----- Kütüphane
function trainLibHTML() {
  const list = exAll().filter(e => (wkv.cat === "all" || e.cat === wkv.cat) && (!wkv.q || TR.norm(e.n + " " + e.muscle).includes(TR.norm(wkv.q))));
  return `<div class="card"><label for="lb-q">Ara</label><input id="lb-q" autocomplete="off" value="${esc(wkv.q)}" placeholder="hareket veya kas grubu">
    <div class="chips" role="group" aria-label="Kategori" style="margin-top:10px">${[["all", "Tümü"], ...TR.CATEGORIES.map(c => [c, c])].map(([v, l]) => `<button class="chip ${wkv.cat === v ? "on" : ""}" data-lcat="${v}" aria-pressed="${wkv.cat === v}">${l}</button>`).join("")}</div>
    <button class="sec" id="lb-add" style="width:100%;margin-top:10px">+ Kendi egzersizimi ekle</button></div>
  <div class="mu" style="margin:0 0 8px">${list.length} hareket</div>
  ${list.map(e => `<details class="card"><summary><b>${esc(e.n)}</b><span class="mu"> · ${e.cat} · ${e.level}${e.builtin ? "" : " · benim"}</span></summary>
    <div style="margin-top:8px" class="mu">Hedef kas: <b>${esc(e.muscle)}</b><br>Tür: ${e.type} · Ekipman: ${esc(e.equip)}</div>
    <div style="margin-top:6px">${esc(e.desc || "Açıklama eklenmemiş.")}</div>
    ${e.img ? `<img alt="${esc(e.n)} hareket görseli" loading="lazy" src="https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${e.img}/0.jpg" style="width:100%;max-width:320px;border-radius:12px;margin-top:8px" onerror="this.remove()">` : ""}
    ${e.builtin ? "" : `<button class="sec" data-lcdel="${esc(e.id)}" style="margin-top:8px">Bu egzersizi sil</button>`}</details>`).join("") || `<div class="note">Bu aramada hareket yok.</div>`}`;
}
function bindLib() {
  $("#lb-q").oninput = e => { wkv.q = e.target.value; const p = e.target.selectionStart; renderWorkout(); const i = $("#lb-q"); i.focus(); i.setSelectionRange(p, p); };
  document.querySelectorAll("[data-lcat]").forEach(b => b.onclick = () => { wkv.cat = b.dataset.lcat; renderWorkout(); });
  $("#lb-add").onclick = async () => { if (await askCustomExercise(wkv.q)) renderWorkout(); };
  document.querySelectorAll("[data-lcdel]").forEach(b => b.onclick = async () => { const e = S.customExercises.find(x => x.id === b.dataset.lcdel); if (!e) return;
    if (!await confirmDlg("Egzersizi sil", `"${e.n}" kendi egzersiz listenden silinecek. Programlardaki ve geçmiş antrenmanlardaki kayıtlar korunur.`, "Sil")) return;
    S.customExercises = S.customExercises.filter(x => x.id !== e.id); save(); renderWorkout(); });
}
// ----- Antrenman kaydı
function beginSession(program, wd, items) {
  if (S.activeSession) return toast("Önce devam eden antrenmanı bitir");
  S.activeSession = TR.startSession({ id: newId("s"), date: todayStr(), now: nowIso(), program, wd, items: items || [] }); lastSetAt = {};
  save(); wkv.view = "log"; wkv.touched = true; renderWorkout(); toast("Antrenman başladı 💪");
}
function trainLogHTML() {
  const s = S.activeSession;
  if (!s) {
    const planned = TR.plannedFor(S.programs, todayStr()), done = S.sessions.filter(x => x.endedAt).slice().reverse();
    return `<div class="card"><b>🏋️ Antrenman başlat</b>
      ${planned.map(x => `<div class="item"><div>${esc(x.program.name)}<small>Bugün · ${x.items.length} hareket</small></div><button data-wstart="${x.program.id}">Başlat</button></div>`).join("")}
      <button class="sec" id="wfree" style="width:100%;margin-top:10px">Serbest antrenman başlat</button>
      ${S.programs.length && !planned.length ? `<div class="mu" style="margin-top:8px">Bugün için aktif programda plan yok. Programlarım sekmesinden bir gün planlayabilirsin.</div>` : ""}</div>
    <div class="card"><b>🗂 Geçmiş antrenmanlar</b>${done.length ? done.slice(0, 30).map(x => { const sm = TR.summarizeSession(x);
      return `<details class="item" style="display:block"><summary><b>${esc(x.dayTitle)}</b><span class="mu"> · ${dShort(x.date)} ${hhmm(x.startedAt)}–${hhmm(x.endedAt)} · ${fmtDur(x.durationMin)}</span></summary>
        <div class="mu" style="margin:6px 0">${sm.done} hareket tamamlandı, ${sm.skipped} atlandı · ${sm.sets} set · ${sm.reps} tekrar${sm.volume ? ` · toplam ${nf(sm.volume)} kg hacim` : ""}</div>
        ${x.exercises.map(e => `<div style="margin-bottom:6px"><b>${esc(e.n)}</b> <span class="mu">${e.status === "skipped" ? "· atlandı" : ""}</span>${e.sets.map((st, i) => `<div class="mu">${i + 1}. set: ${st.reps} tekrar${st.kg ? `, ${fmtKg(st.kg)} kg` : ""}${st.rest != null ? ` · dinlenme ${st.rest} sn` : ""}</div>`).join("")}${e.note ? `<div class="mu">Not: ${esc(e.note)}</div>` : ""}</div>`).join("")}
        ${x.note ? `<div class="mu">Antrenman notu: ${esc(x.note)}</div>` : ""}
        <button class="sec" data-sdel="${x.id}" style="margin-top:6px">Bu kaydı sil</button></details>`; }).join("") : `<div class="mu" style="margin-top:6px">Henüz tamamlanmış antrenman yok.</div>`}</div>`;
  }
  return `<div class="card"><div class="row sp"><div><b>${esc(s.dayTitle)}</b><div class="mu">Başlangıç ${hhmm(s.startedAt)} · <span id="sess-el"></span></div></div></div></div>
  ${s.exercises.map((e, i) => { const last = TR.lastSets(S.sessions, e.n, todayStr()), lastS = e.sets.length ? e.sets[e.sets.length - 1] : (last ? last.sets[last.sets.length - 1] : null);
    return `<div class="card" style="${e.status === "skipped" ? "opacity:.65" : ""}"><div class="row sp"><b>${esc(e.n)}</b><span class="mu">${e.status === "done" ? "✅ tamamlandı" : e.status === "skipped" ? "⏭ atlandı" : ""}</span></div>
      ${e.planned ? `<div class="mu">Plan: ${esc(e.planned)}${e.restPlan ? ` · dinlenme ${e.restPlan} sn` : ""}</div>` : ""}
      ${last ? `<div class="mu">Geçen (${dShort(last.date)}): ${last.sets.map(x => `${x.reps}×${fmtKg(x.kg)}`).join(", ")}</div>` : ""}
      ${e.sets.map((st, k) => `<div class="item"><div>${k + 1}. set<small>${st.reps} tekrar${st.kg ? ` · ${fmtKg(st.kg)} kg` : ""}${st.rest != null ? ` · dinlenme ${st.rest} sn` : ""}</small></div><div class="bm-acts"><button class="sec" data-sse="${i}:${k}" aria-label="${esc(e.n)} ${k + 1}. seti düzenle">Düzenle</button><button class="sec" data-ssd="${i}:${k}" aria-label="${esc(e.n)} ${k + 1}. seti sil">Sil</button></div></div>`).join("")}
      <div class="row" style="gap:6px;margin-top:8px"><input inputmode="numeric" aria-label="Tekrar" placeholder="tekrar" data-sr="${i}" value="${lastS ? lastS.reps : ""}" style="min-width:0"><input inputmode="decimal" aria-label="Ağırlık (kg)" placeholder="kg" data-sk="${i}" value="${lastS ? fmtKg(lastS.kg) : ""}" style="min-width:0"><input inputmode="numeric" aria-label="Dinlenme (sn)" placeholder="dinlenme sn" data-sd="${i}" style="min-width:0"></div>
      <div class="row" style="gap:6px;margin-top:8px"><button data-sadd="${i}" style="flex:2">${e.sets.length + 1}. seti ekle</button><button class="sec" data-sst="${i}:${e.status === "skipped" ? "pending" : "skipped"}" style="flex:1">${e.status === "skipped" ? "Geri al" : "Atla"}</button><button class="sec" data-sst="${i}:${e.status === "done" ? "pending" : "done"}" style="flex:1">${e.status === "done" ? "Açık bırak" : "Bitti"}</button></div>
      <input data-sn="${i}" maxlength="300" value="${esc(e.note)}" placeholder="hareket notu (isteğe bağlı)" aria-label="${esc(e.n)} notu" style="margin-top:8px"></div>`; }).join("")}
  <button class="sec" id="sadd-ex" style="width:100%;margin-bottom:12px">+ Hareket ekle</button>
  <div class="card"><label for="s-note">Antrenman notu</label><input id="s-note" maxlength="500" value="${esc(s.note)}" placeholder="isteğe bağlı">
    <div class="row" style="margin-top:12px;gap:8px"><button class="sec" id="s-cancel" style="flex:1">Vazgeç</button><button id="s-finish" style="flex:2">Antrenmanı bitir</button></div></div>`;
}
function bindLog() {
  document.querySelectorAll("[data-sdel]").forEach(b => b.onclick = async () => { const x = S.sessions.find(y => y.id === b.dataset.sdel); if (!x) return;
    if (!await confirmDlg("Antrenman kaydını sil", `${dShort(x.date)} tarihli "${x.dayTitle}" kaydı silinecek. Günlük kilo ve öğün kayıtların silinmez.`, "Sil")) return;
    TR.deleteSession(S, x.id); save(); renderWorkout(); });
  document.querySelectorAll("[data-wstart]").forEach(b => b.onclick = () => { const x = TR.plannedFor(S.programs, todayStr()).find(y => y.program.id === b.dataset.wstart); if (x) beginSession(x.program, x.wd, x.items); });
  if ($("#wfree")) $("#wfree").onclick = () => beginSession(null, null, []);
  const s = S.activeSession; if (!s) return;
  const tick = () => { const el = $("#sess-el"); if (!el) return; const m = Math.floor((Date.now() - Date.parse(s.startedAt)) / 60000); el.textContent = `geçen süre ${fmtDur(Math.max(0, m))}`; };
  tick(); sessTick = setInterval(tick, 15000);
  const get = (a, i) => document.querySelector(`[data-${a}="${i}"]`);
  document.querySelectorAll("[data-sadd]").forEach(b => b.onclick = () => { const i = +b.dataset.sadd, e = s.exercises[i], key = s.id + ":" + i;
    const raw = { reps: get("sr", i).value, kg: get("sk", i).value.replace(",", "."), rest: get("sd", i).value };
    if (raw.rest === "" && e.sets.length && lastSetAt[key] && Date.now() - lastSetAt[key] < 600000) raw.rest = String(Math.round((Date.now() - lastSetAt[key]) / 1000)); // otomatik dinlenme: önceki sete kadar geçen süre
    const r = TR.parseSet(raw); if (!r.ok) return toast(r.errors[0]);
    TR.addSet(e, r.set); lastSetAt[key] = Date.now(); save(); renderWorkout(); startRest(e.restPlan || 60); });
  document.querySelectorAll("[data-sst]").forEach(b => b.onclick = () => { const [i, st] = b.dataset.sst.split(":"); TR.setStatus(s.exercises[+i], st); save(); renderWorkout(); });
  document.querySelectorAll("[data-sn]").forEach(inp => inp.onchange = () => { s.exercises[+inp.dataset.sn].note = inp.value.trim().slice(0, 300); save(); });
  document.querySelectorAll("[data-ssd]").forEach(b => b.onclick = () => { const [i, k] = b.dataset.ssd.split(":").map(Number), gone = TR.removeSet(s.exercises[i], k); save(); renderWorkout();
    toast("Set silindi", { label: "Geri al", fn: () => { s.exercises[i].sets.splice(Math.min(k, s.exercises[i].sets.length), 0, gone); save(); renderWorkout(); } }); });
  document.querySelectorAll("[data-sse]").forEach(b => b.onclick = async () => { const [i, k] = b.dataset.sse.split(":").map(Number), st = s.exercises[i].sets[k];
    const r = await askSet(st); if (!r) return; TR.editSet(s.exercises[i], k, r); save(); renderWorkout(); });
  $("#sadd-ex").onclick = async () => { const n = await pickExercise(); if (!n) return; TR.addSessionExercise(s, n); save(); renderWorkout(); };
  $("#s-note").onchange = e => { s.note = e.target.value.trim().slice(0, 500); save(); };
  $("#s-cancel").onclick = async () => { if (!await confirmDlg("Antrenmandan vazgeç", "Bu antrenmanda girdiğin tüm setler kaydedilmeden silinecek.", "Vazgeç ve sil")) return; stopRest(); S.activeSession = null; save(); renderWorkout(); };
  $("#s-finish").onclick = async () => {
    const left = s.exercises.filter(e => !e.sets.length && e.status === "pending").length;
    if (!await confirmDlg("Antrenmanı bitir", left ? `${left} harekette set girilmedi; bunlar "atlandı" olarak kaydedilecek.` : "Antrenman kaydedilecek.", "Bitir")) return;
    stopRest(); const sum = TR.finishSession(s, nowIso()); S.sessions.push(s); S.activeSession = null; TR.syncDay(S, s.date); save();
    wkv.view = "log"; renderWorkout(); toast(`Antrenman kaydedildi · ${fmtDur(sum.durationMin)} · ${sum.sets} set`);
  };
}
function askSet(st) {
  return new Promise(resolve => {
    const dlg = document.createElement("dialog"); dlg.className = "dlg";
    dlg.innerHTML = `<form method="dialog" novalidate><h3>Seti düzenle</h3><label for="es-r">Tekrar</label><input id="es-r" inputmode="numeric" value="${st.reps}"><label for="es-k">Ağırlık (kg)</label><input id="es-k" inputmode="decimal" value="${fmtKg(st.kg)}"><label for="es-d">Dinlenme (sn)</label><input id="es-d" inputmode="numeric" value="${st.rest ?? ""}">
      <div id="es-e" class="note" role="alert" style="display:none;margin-top:10px"></div><div class="row" style="margin-top:14px"><button type="button" class="sec" id="es-no">İptal</button><button>Kaydet</button></div></form>`;
    let done = false; const fin = v => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    dlg.querySelector("#es-no").onclick = () => fin(null); dlg.addEventListener("cancel", ev => { ev.preventDefault(); fin(null); });
    dlg.querySelector("form").onsubmit = ev => { ev.preventDefault(); const r = TR.parseSet({ reps: dlg.querySelector("#es-r").value, kg: dlg.querySelector("#es-k").value.replace(",", "."), rest: dlg.querySelector("#es-d").value });
      if (!r.ok) { const e = dlg.querySelector("#es-e"); e.style.display = ""; e.textContent = r.errors.join(" · "); return; } fin(r.set); };
    document.body.appendChild(dlg); dlg.showModal(); dlg.querySelector("#es-r").focus();
  });
}
// ---------- İlerleme: kilo grafiği + haftalık özet ----------
// Son 7 gün protein tutarlılığı + son haftaların kilo eğilimi (pasif bilgi kartı; öneri verirken alt sınırın altına inmez)
// Akıllı öneri: yalnızca bugün; kalan kalori, protein açığı, diyet tercihi, sevmedikleri ve buzdolabına göre
const SLOT_NAME = { kahvalti: "Kahvaltı", ogle: "Öğle yemeği", aksam: "Akşam yemeği", ara: "Ara öğün" };
function nextSlot(d) {
  const h = new Date().getHours(), order = ["kahvalti", "ogle", "aksam"], start = h < 11 ? 0 : h < 16 ? 1 : 2;
  const open = id => !d.meals[id].length && !(d.skipped || {})[id];
  return order.slice(start).find(open) || order.find(open) || "ara";
}
function suggestCard(d, t, g, budget, isToday) {
  if (!isToday) return "";
  const slot = nextSlot(d), remKcal = Math.round(budget - t.kcal), remP = Math.round(g.protein - t.p);
  const dl = `<details style="margin-top:8px"><summary class="mu">Sevmediğim besinler${S.dislikes.length ? ` (${S.dislikes.length})` : ""}</summary><input id="sdl" placeholder="örn: mantar, karnabahar" value="${esc(S.dislikes.join(", "))}"><div class="mu" style="margin-top:4px">Virgülle ayır; bu besinleri içeren öneriler gösterilmez.</div></details>`;
  if (remKcal < 100) return `<div class="card rv"><b>💡 Öneri</b><div class="mu" style="margin-top:6px">Bugünkü kalori bütçen neredeyse doldu${remP > 10 ? `; protein açığın ${remP} g, istersen düşük kalorili protein kaynaklarına (yoğurt, lor, yumurta) bakabilirsin` : ""}.</div>${dl}</div>`;
  const list = suggestMenus({ slot, remKcal, remP, diet: S.planDiet, dislikes: S.dislikes, fridge: S.fridge });
  return `<div class="card rv"><b>💡 ${SLOT_NAME[slot]} için öneriler</b><span class="mu"> · kalan ${remKcal} kcal${remP > 10 ? ` · protein açığı ${remP} g` : ""}</span>
    ${list.length ? list.map(({ menu: m, mc, why }) => `<div class="item"><div>${esc(m.name)}<small>${mc.kcal} kcal · P ${mc.p} K ${mc.c} Y ${mc.f}${why.length ? " · " + why.join(" · ") : ""}</small></div><button class="sec" data-sug="${m.id}:${slot}">+ Ekle</button></div>`).join("") : `<div class="mu" style="margin-top:6px">Kalan bütçene ve tercihlerine uyan hazır menü bulunamadı. Menü sekmesinden bakabilir veya kendi yemeğini ekleyebilirsin.</div>`}
    <div class="mu" style="margin-top:6px">Öneriler hazır menü listesinden, değerler yaklaşıktır.</div>${dl}</div>`;
}
// Günün değerlendirmesi: yalnızca o günün gerçek kayıtlarından; kayıt yoksa tahmin yürütmez
function dayReviewCard(d, t, g, budget, isToday) {
  if (!isLogged(d)) return `<div class="card rv"><b>📋 Günün değerlendirmesi</b><div class="mu" style="margin-top:6px">Henüz yemek kaydı yok. Değerlendirme, girdiğin kayıtlara göre oluşur.</div></div>`;
  const pp = Math.round(t.p / g.protein * 100), kp = Math.round(t.kcal / budget * 100), left = Math.round(budget - t.kcal);
  const logged = MEALS.filter(([id]) => d.meals[id].length), L = [];
  L.push(`Kalori bütçenin %${kp}'i${left >= 0 ? ` · ${left} kcal kaldı` : ` · ${-left} kcal aştın`}.`);
  L.push(`Protein hedefinin %${pp}'ini tamamladın (${Math.round(t.p)} / ${g.protein} g).`);
  const wl = d.water * 0.25;
  L.push(d.water > 0 ? `Su: ${wl.toFixed(1).replace(".", ",")} / ${String(g.water).replace(".", ",")} L (%${Math.round(wl / g.water * 100)}).` : "Su kaydı girilmemiş.");
  if (logged.length >= 2 && t.kcal > 0) L.push("Öğün dağılımı: " + logged.map(([id, n]) => `${n} %${Math.round(sum(d.meals[id]).kcal / t.kcal * 100)}`).join(" · ") + ".");
  let tip = "";
  const eveningOpen = !d.meals.aksam.length && !(d.skipped || {}).aksam;
  if (pp < 80) tip = isToday && eveningOpen ? "Akşam öğününde protein ağırlıklı bir tercih yapabilirsin." : isToday ? "Protein hedefinin altındasın; kalan öğün veya ara öğünde protein ekleyebilirsin." : "Protein hedefinin altında kaldın.";
  else if (left < 0 && kp > 110) tip = "Kalori bütçen aşıldı; bunun tek bir günlük sapma olduğunu unutma, haftalık ortalama daha önemli.";
  const partial = isToday && eveningOpen ? `<div class="mu" style="margin-top:6px">Gün henüz bitmedi; bu değerlendirme şu ana kadarki kayıtlara göre.</div>` : "";
  return `<div class="card rv"><b>📋 Günün değerlendirmesi</b><ul>${L.map(x => `<li>${x}</li>`).join("")}</ul>${tip ? `<div class="note" style="margin-top:8px">${tip}</div>` : ""}${partial}</div>`;
}
// ---------- Haftalık / aylık gelişim raporu (hesaplama: report.js) ----------
const rep = { mode: "week", off: 0 };
const nf = (v, dec = 0) => v == null ? "—" : (+v.toFixed(dec)).toLocaleString("tr-TR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const cmpHTML = (c, dec = 0, unit = "") => c ? `<small class="cmp ${c.dir}">${fmtCmp(c, dec, unit)}</small>` : "";
function valueBars(rows, { goal, aria, unit = "", dec = 0 }) {
  const W = 320, H = 130, pl = 34, pr = 6, pt = 10, pb = 22, vals = rows.map(r => r.v || 0);
  const top = Math.max(goal || 0, ...vals, 1) * 1.15, Y = v => pt + (1 - v / top) * (H - pt - pb), bw = (W - pl - pr) / rows.length, gap = Math.min(3, bw * .2);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${aria}" style="display:block;color:var(--mu)">
    <line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--bd)"/>
    <text x="${pl - 5}" y="${Y(0) + 4}" font-size="11" text-anchor="end" fill="currentColor">0</text><text x="${pl - 5}" y="${Y(top / 1.15) + 4}" font-size="11" text-anchor="end" fill="currentColor">${nf(top / 1.15, dec)}</text>
    ${rows.map((r, i) => r.v ? `<rect x="${(pl + i * bw + gap / 2).toFixed(1)}" y="${Y(r.v).toFixed(1)}" width="${Math.max(1, bw - gap).toFixed(1)}" height="${(Y(0) - Y(r.v)).toFixed(1)}" rx="2" fill="${goal && r.v >= goal ? "var(--g)" : "var(--sage, var(--g))"}" opacity="${goal && r.v >= goal ? 1 : .75}"><title>${r.label}: ${nf(r.v, dec)}${unit}</title></rect>` : "").join("")}
    ${goal ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>` : ""}
    <text x="${pl}" y="${H - 5}" font-size="11" fill="currentColor">${rows[0].label}</text><text x="${W - pr}" y="${H - 5}" font-size="11" text-anchor="end" fill="currentColor">${rows[rows.length - 1].label}</text></svg>`;
}
function macroShare(a) {
  const p = a.p * 4, c = a.c * 4, f = a.f * 9, t = p + c + f; if (!t) return "";
  const pc = [["Protein", p, "var(--p)"], ["Karbonhidrat", c, "var(--c)"], ["Yağ", f, "var(--f)"]].map(([n, v, col]) => ({ n, v: Math.round(v / t * 100), col }));
  return `<div class="mshare" role="img" aria-label="Kalori payı: ${pc.map(x => `${x.n} %${x.v}`).join(", ")}">${pc.map(x => `<i style="width:${x.v}%;background:${x.col}"></i>`).join("")}</div>
    <div class="mleg">${pc.map(x => `<span><i style="background:${x.col}"></i>${x.n} %${x.v}</span>`).join("")}</div>`;
}
function reportCard() {
  if (!S.plan) return "";
  const r = buildReport({ days: S.days, plan: S.plan, lifts: S.lifts, measures: S.measures }, rep.mode, rep.off, todayStr(), tgOf), c = r.cur, cm = r.cmp || {};
  const wk = rep.mode === "week", pn = wk ? "geçen hafta" : "geçen ay";
  const head = `<div class="card rv"><div class="rseg" role="group" aria-label="Rapor dönemi">${[["week", "Haftalık"], ["month", "Aylık"]].map(([m, l]) => `<button class="${rep.mode === m ? "on" : ""}" data-rmode="${m}" aria-pressed="${rep.mode === m}">${l}</button>`).join("")}</div>
    <div class="row sp" style="margin-top:10px"><button class="sec" data-roff="-1" aria-label="Önceki dönem">‹</button><div style="text-align:center"><b>${r.range.label}</b>${r.range.partial && !r.range.future ? `<div class="mu">devam ediyor · ${r.range.keys.length}/${r.range.periodDays} gün</div>` : ""}</div><button class="sec" data-roff="1" aria-label="Sonraki dönem" ${rep.off >= 0 ? "disabled" : ""}>›</button></div></div>`;
  if (!c.logged && !c.weight.count && !c.workout.days && !c.water.recorded && !r.body.any) return head + `<div class="card rv"><b>Bu dönemde kayıt yok</b><div class="mu" style="margin-top:6px">${r.notes.filter(n => !n.includes("ölçüm kaydı")).join(" ")} Bugün sekmesinden yemek, su, kilo ve spor kaydı girdikçe rapor burada oluşur.</div></div>`;
  const T = (l, v, extra = "") => `<div class="rt"><span>${l}</span><b>${v}</b>${extra}</div>`;
  const tiles = `<div class="rtiles">${T("Ort. kalori", c.logged ? nf(c.avg.kcal) + " kcal" : "—", cmpHTML(cm.kcal, 0, " kcal"))}${T("Ort. protein", c.logged ? nf(c.avg.p) + " g" : "—", cmpHTML(cm.p, 0, " g"))}${T("Ort. karbonhidrat", c.logged ? nf(c.avg.c) + " g" : "—", cmpHTML(cm.c, 0, " g"))}${T("Ort. yağ", c.logged ? nf(c.avg.f) + " g" : "—", cmpHTML(cm.f, 0, " g"))}${T("Kalori hedefi", c.hit.of ? `${c.hit.days}/${c.hit.of} gün` : "—", `<small class="cmp same">hedefin %80–110'u</small>`)}${T("Ort. su", c.water.recorded ? nf(c.water.avg, 1) + " L" : "—", cmpHTML(cm.water, 1, " L"))}</div>`;
  const kcalRows = r.cur.daily.map(x => ({ v: x.kcal || 0, tg: x.tg, label: shortDate(x.k) }));
  const nut = `<div class="card rv"><b>🍽 Beslenme</b>${tiles}
    ${c.logged ? `<div style="margin-top:12px">${barChart(kcalRows)}</div><div class="mu" style="font-size:12px">Çubuk: günlük kalori, çizgi: hedef. Kayıtsız günler boş bırakıldı.</div><div style="margin-top:12px"><b style="font-size:14px">Makro dağılımı</b>${macroShare(c.avg)}</div>
    <div class="mu" style="margin-top:10px">Öğün düzeni (kayıtlı günlerin payı)</div>${MEALS.map(([id, n]) => `<div class="mrow"><span>${n}</span><i class="bar"><u style="width:${Math.round(c.meals[id] / c.logged * 100)}%"></u></i><b>%${Math.round(c.meals[id] / c.logged * 100)}</b></div>`).join("")}
    ${c.bestDays.length ? `<div class="mu" style="margin-top:10px">En düzenli günler: ${c.bestDays.slice(0, 5).map(k => dayLabelShort(k)).join(", ")}${c.bestDays.length > 5 ? ` ve ${c.bestDays.length - 5} gün daha` : ""}.</div>` : ""}
    ${c.offDays.length ? `<div class="mu" style="margin-top:6px">Hedeften uzaklaşılan günler: ${c.offDays.slice(0, 6).map(x => `${dayLabelShort(x.k)} (${x.why.join(", ")})`).join("; ")}${c.offDays.length > 6 ? ` ve ${c.offDays.length - 6} gün daha` : ""}.</div>` : ""}` : `<div class="mu" style="margin-top:8px">Bu dönemde yemek kaydı olmadığı için beslenme grafikleri üretilemedi.</div>`}</div>`;
  const wp = c.weight.points.map(p => ({ t: parseKey(p.k).getTime(), w: p.w }));
  const kilo = `<div class="card rv"><b>⚖️ Kilo ve vücut</b>${wp.length >= 2 ? `<div class="rtiles" style="margin-top:8px">${T(wk ? "Hafta başı" : "Ay başı", nf(c.weight.first.w, 1) + " kg", `<small class="cmp same">${dayLabelShort(c.weight.first.k)}</small>`)}${T(wk ? "Hafta sonu" : "Ay sonu", nf(c.weight.last.w, 1) + " kg", `<small class="cmp same">${dayLabelShort(c.weight.last.k)}</small>`)}${T("Toplam değişim", (c.weight.change > 0 ? "+" : "") + nf(c.weight.change, 1) + " kg", `<small class="cmp same">${c.weight.count} ölçüm</small>`)}</div><div style="margin-top:10px">${weightChart(wp)}</div>`
    : `<div class="mu" style="margin-top:6px">${wp.length === 1 ? "Bu dönemde yalnızca 1 kilo kaydı var; değişim hesaplanamadı." : "Bu dönemde kilo kaydı yok."}</div>`}
  </div>`;
  const bd = r.body, bdp = r.bodyPrev;
  const bodyC = `<div class="card rv"><b>📏 Vücut ölçüleri</b>${!bd.any ? `<div class="mu" style="margin-top:6px">Bu dönemde ölçüm kaydı bulunmuyor.</div>` : `<div class="mu" style="margin-top:6px">Dönemde ${bd.days} gün ölçüm var.</div>
    ${Object.values(bd.fields).filter(q => wk ? ["weight", "waist", "belly"].includes(q.id) : true).map(q => { const pv = bdp.fields[q.id]; return `<div class="item"><div>${q.label}<small>${q.count > 1 ? `${fmtDec(q.first.v)} ${q.unit} (${dayLabelShort(q.first.k)}) → ${fmtDec(q.last.v)} ${q.unit} (${dayLabelShort(q.last.k)})` : `tek ölçüm: ${fmtDec(q.last.v)} ${q.unit} (${dayLabelShort(q.last.k)})`}${!wk ? (pv && pv.change != null ? `<br>${pn}: ${fmtChg(pv.change, pv.unit)}` : `<br>${pn}: karşılaştırılacak veri yok`) : ""}</small></div><div><b>${q.change == null ? "—" : fmtChg(q.change, q.unit)}</b></div></div>`; }).join("")}`}</div>`;
  const wrows = c.daily.map(x => ({ v: x.water || 0, label: shortDate(x.k) }));
  const su = `<div class="card rv"><b>💧 Su</b>${c.water.recorded ? `<div class="rtiles" style="margin-top:8px">${T("Günlük ort.", nf(c.water.avg, 1) + " L", cmpHTML(cm.water, 1, " L"))}${T("Hedefe ulaşma", `${c.water.goalDays}/${c.water.recorded} gün`, `<small class="cmp same">hedef ${nf(c.water.goal, 1)} L</small>`)}</div><div style="margin-top:10px">${valueBars(wrows, { goal: c.water.goal, aria: "Günlük su grafiği", unit: " L", dec: 1 })}</div>
    ${!wk ? `<div class="mu" style="margin-top:8px">Haftalık dağılım</div>${c.weeks.map(w => `<div class="mrow"><span>${w.label}</span><span></span><b>${w.waterDays ? nf(w.water, 1) + " L" : "kayıt yok"}</b></div>`).join("")}` : ""}` : `<div class="mu" style="margin-top:6px">Bu dönemde su kaydı yok.</div>`}</div>`;
  const spor = `<div class="card rv"><b>💪 Spor ve aktivite</b><div class="rtiles" style="margin-top:8px">${T("Egzersiz günü", c.workout.days + " gün", cmpHTML(cm.workoutShare ? { ...cm.workoutShare, abs: cm.workoutShare.abs, pct: null } : null, 0, " puan"))}${T("Toplam süre", c.workout.minutesDays ? c.workout.minutes + " dk" : "—", c.workout.days && c.workout.minutesDays < c.workout.days ? `<small class="cmp same">${c.workout.minutesDays ? `${c.workout.minutesDays} günün süresi` : "süre girilmedi"}</small>` : "")}${T("Ort. adım", c.steps.recorded ? nf(c.steps.avg) : "—", cmpHTML(cm.steps))}</div>
    ${c.topEx.length ? `<div class="mu" style="margin-top:10px">En sık kaydedilen hareketler</div>${c.topEx.map(x => `<div class="mrow"><span>${esc(x.name)}</span><span></span><b>${x.count} kez</b></div>`).join("")}` : `<div class="mu" style="margin-top:8px">Bu dönemde kilo/tekrar kaydı girilmiş hareket yok.</div>`}
    ${!wk && c.weeks.length > 1 ? `<div class="mu" style="margin-top:10px">Aktivite eğilimi (haftalık)</div>${c.weeks.map(w => `<div class="mrow"><span>${w.label}</span><span></span><b>${w.workoutDays} gün spor${w.steps ? ` · ${nf(w.steps)} adım` : ""}</b></div>`).join("")}` : ""}</div>`;
  const yorum = r.comments.length || r.notes.length ? `<div class="card rv"><b>📝 Gelişim yorumları</b>${r.comments.length ? `<ul>${r.comments.map(x => `<li>${x}</li>`).join("")}</ul>` : `<div class="mu" style="margin-top:6px">Yorum üretmek için yeterli veri yok.</div>`}${r.notes.length ? `<div class="mu" style="margin-top:8px;font-size:12px">${r.notes.join(" ")}</div>` : ""}
    <button id="rpdf" style="width:100%;margin-top:12px">📄 Raporu PDF indir</button><div class="mu" style="margin-top:6px;font-size:12px">Raporlar yalnızca girdiğin kayıtlardan hesaplanır; genel bilgidir, tıbbi tavsiye değildir.</div></div>` : "";
  return head + nut + kilo + bodyC + su + spor + yorum;
}
const dayLabelShort = k => parseKey(k).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
function insightCard() {
  const g = S.plan; if (!g) return "";
  const r7 = windowRows(7, 0).filter(r => isLogged(r.d));
  const okP = r7.filter(r => dayTotals(r.d).p >= g.protein * 0.9).length;
  const pRow = r7.length ? `<div class="item"><div>Protein tutarlılığı<small>Kayıt tuttuğun ${r7.length} günün ${okP} tanesinde protein hedefinin %90'ına ulaştın</small></div><b>${okP}/${r7.length}</b></div>` : "";
  const rows = windowRows(28, 0), kc = rows.filter(r => isLogged(r.d)).map(r => dayTotals(r.d).kcal);
  const wp = rows.filter(r => r.d && r.d.weight).map(r => ({ t: parseKey(r.k).getTime() / 864e5, w: r.d.weight }));
  let aRow = "";
  if (kc.length >= 10 && wp.length >= 4 && wp[wp.length - 1].t - wp[0].t >= 14) {
    const n = wp.length, mx = avgOf(wp.map(x => x.t)), my = avgOf(wp.map(x => x.w));
    const sl = wp.reduce((a, x) => a + (x.t - mx) * (x.w - my), 0) / wp.reduce((a, x) => a + (x.t - mx) ** 2, 0) * 7; // kg/hafta
    const avg = Math.round(avgOf(kc)), goal = S.profile.goal, floor = Math.max(1200, g.bmr || 0), sg = (sl > 0 ? "+" : "") + sl.toFixed(1).replace(".", ",");
    const canCut = g.kcal - 100 >= floor;
    let msg;
    if (goal === "lose") msg = sl <= -0.2 && sl >= -1 ? "Hedefinle uyumlu gidiyor." : sl > -0.2 ? `Kilo yaklaşık sabit.${canCut ? " İstersen günlük bütçeyi 100 kcal azaltmayı deneyebilirsin; önce kayıtların tutarlı mı diye bak." : ""}` : "Kayıp haftada 1 kg'ı aşıyor, bu hızlı olabilir; bütçeyi biraz artırmayı düşün.";
    else if (goal === "gain") msg = sl >= 0.1 && sl <= 0.75 ? "Hedefinle uyumlu gidiyor." : sl < 0.1 ? "Kilo artmıyor; istersen bütçeyi 100 kcal artırmayı deneyebilirsin." : "Artış hızlı; bütçeyi biraz azaltmayı düşün.";
    else msg = Math.abs(sl) <= 0.3 ? "Kilon sabit, hedefinle uyumlu." : sl > 0 ? `Kilo yavaşça artıyor.${canCut ? " İstersen bütçeyi 100 kcal azaltabilirsin." : ""}` : "Kilo yavaşça düşüyor; bütçeyi biraz artırmayı düşün.";
    aRow = `<div class="item"><div>Son haftaların eğilimi<small>Ortalama ${avg} kcal/gün · kilo ${sg} kg/hafta. ${msg}</small></div></div>`;
  }
  if (!pRow && !aRow) return "";
  return `<div class="card"><b>🔎 İçgörüler</b>${pRow}${aRow}<div class="mu" style="margin-top:8px">Bunlar kayıtlarına dayalı tahminlerdir; sağlık sorunun varsa hedef değiştirmeden önce uzmana danış.</div></div>`;
}
function weightChart(pts) {
  const W = 320, H = 150, pl = 34, pr = 10, pt = 12, pb = 24;
  const ys = pts.map(p => p.w), lo = Math.floor(Math.min(...ys) - 0.5), hi = Math.ceil(Math.max(...ys) + 0.5);
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = t => pl + (t1 === t0 ? (W - pl - pr) / 2 : ((t - t0) / (t1 - t0)) * (W - pl - pr));
  const Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const fmt = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  const ma = pts.map(p => { const w = pts.filter(q => q.t <= p.t && p.t - q.t < 7 * 864e5); return { t: p.t, w: w.reduce((a, q) => a + q.w, 0) / w.length }; });
  const maLine = pts.length > 2 ? `<polyline fill="none" stroke="var(--sand)" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round" points="${ma.map(p => `${X(p.t).toFixed(1)},${Y(p.w).toFixed(1)}`).join(" ")}"/>` : "";
  const line = pts.length > 1 ? `<polyline fill="none" stroke="var(--g)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => `${X(p.t).toFixed(1)},${Y(p.w).toFixed(1)}`).join(" ")}"/>` : "";
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Kilo grafiği" style="display:block;color:var(--mu)">
    <line x1="${pl}" x2="${W - pr}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="var(--bd)"/><line x1="${pl}" x2="${W - pr}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="var(--bd)"/>
    <text x="${pl - 5}" y="${Y(hi) + 4}" font-size="11" text-anchor="end" fill="currentColor">${hi}</text><text x="${pl - 5}" y="${Y(lo) + 4}" font-size="11" text-anchor="end" fill="currentColor">${lo}</text>
    ${line}${maLine}${pts.map(p => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.w).toFixed(1)}" r="3.5" fill="var(--g)"/>`).join("")}
    <text x="${X(t0)}" y="${H - 6}" font-size="11" text-anchor="${pts.length > 1 ? "start" : "middle"}" fill="currentColor">${fmt(t0)}</text>${pts.length > 1 ? `<text x="${X(t1)}" y="${H - 6}" font-size="11" text-anchor="end" fill="currentColor">${fmt(t1)}</text>` : ""}</svg>`;
}
// ---------- Vücut ölçüleri (Paket 4) ----------
const bodyUI = { range: "3m" };
const fmtDec = (v, dec = 1) => v == null ? "—" : v.toLocaleString("tr-TR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtChg = (v, unit) => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + fmtDec(Math.abs(v)) + " " + unit;
const longDate = k => parseKey(k).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
function lineChart(points, f) {
  const W = 320, H = 140, pl = 38, pr = 10, pt = 12, pb = 24;
  const ys = points.map(p => p.v), lo0 = Math.min(...ys), hi0 = Math.max(...ys), pad = hi0 === lo0 ? 1 : (hi0 - lo0) * 0.15;
  const lo = Math.floor((lo0 - pad) * 2) / 2, hi = Math.ceil((hi0 + pad) * 2) / 2;
  const ts = points.map(p => parseKey(p.k).getTime()), t0 = ts[0], t1 = ts[ts.length - 1];
  const X = t => pl + (t1 === t0 ? (W - pl - pr) / 2 : ((t - t0) / (t1 - t0)) * (W - pl - pr));
  const Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const pts = points.map((p, i) => `${X(ts[i]).toFixed(1)},${Y(p.v).toFixed(1)}`);
  const lab = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${f.label} grafiği, ${points.length} ölçüm" style="display:block;color:var(--mu)">
    <line x1="${pl}" x2="${W - pr}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="var(--bd)"/><line x1="${pl}" x2="${W - pr}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="var(--bd)"/>
    <text x="${pl - 5}" y="${Y(hi) + 4}" font-size="11" text-anchor="end" fill="currentColor">${fmtDec(hi, hi % 1 ? 1 : 0)}</text><text x="${pl - 5}" y="${Y(lo) + 4}" font-size="11" text-anchor="end" fill="currentColor">${fmtDec(lo, lo % 1 ? 1 : 0)}</text>
    ${points.length > 1 ? `<polyline fill="none" stroke="var(--g)" stroke-width="2.5" stroke-linejoin="round" points="${pts.join(" ")}"/>` : ""}
    ${points.map((p, i) => `<circle cx="${X(ts[i]).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3.5" fill="var(--g)"/>`).join("")}
    <text x="${X(t0)}" y="${H - 6}" font-size="11" text-anchor="${points.length > 1 ? "start" : "middle"}" fill="currentColor">${lab(t0)}</text>${points.length > 1 ? `<text x="${X(t1)}" y="${H - 6}" font-size="11" text-anchor="end" fill="currentColor">${lab(t1)}</text>` : ""}</svg>`;
}
function bmiLine() {
  const p = S.profile || {}, w = bodySeries(S, "weight").slice(-1)[0], b = calcBmi(w ? w.v : null, p.height, p.age);
  if (!b.ok) return `<div class="mu" style="margin-top:8px">${b.reason === "adult" ? "Beden kitle indeksi yalnızca yetişkinler için hesaplanır." : "Beden kitle indeksi için Profil sekmesinde boyunu gir ve en az bir kilo kaydı ekle."}</div>`;
  return `<div style="margin-top:10px"><b>BKİ: ${fmtDec(b.value)}</b> <span class="mu">(kg ÷ boy² (m))</span><div class="mu" style="margin-top:4px">Hesapta kullanılan boy: ${b.height} cm, son kilo: ${fmtDec(b.weight)} kg. BKİ tek başına bir sağlık değerlendirmesi değildir; kas oranı ve vücut yapısını göstermez.</div></div>`;
}
function renderBody() {
  const st = bodyStat(S), hist = bodyHistory(S), rng = bodyUI.range;
  const rows = FIELDS.map(f => { const all = bodySeries(S, f.id), pts = inRange(all, rng, todayStr()); return { f, all, pts, s: sumPts(pts) }; });
  const wAll = sumPts(bodySeries(S, "weight"));
  const empty = !st.days;
  const hasH = !!(S.profile && S.profile.height);
  return `
  <div class="card"><div class="row sp"><b>📏 Vücut ölçüleri</b><button id="bm-add" style="min-height:44px">+ Ölçüm ekle</button></div>
    ${empty ? `<div class="note" style="margin-top:10px">Henüz ölçüm kaydı yok. Kilo ve bel, karın, göğüs, kalça, kol, bacak çevrelerini istediğin kadarını girebilirsin; hepsi isteğe bağlı.</div>` : `
    <div class="macros" style="margin-top:10px"><div><b>${st.days}</b>Ölçüm günü</div><div><b>${shortDate(st.first)}</b>İlk ölçüm</div><div><b>${shortDate(st.last)}</b>Son ölçüm</div></div>
    ${wAll.count > 1 ? `<div class="mu" style="margin-top:8px">Kilo: ${fmtDec(wAll.first.v)} → ${fmtDec(wAll.last.v)} kg · toplam değişim ${fmtChg(wAll.change, "kg")}</div>` : ""}
    ${bmiLine()}`}
    <div class="mu" style="margin-top:8px">Boy ${hasH ? S.profile.height + " cm (Profil sekmesinden değişir)" : "kayıtlı değil, Profil sekmesinden girebilirsin"}.</div></div>
  ${empty ? "" : `<div class="chips" role="group" aria-label="Zaman aralığı" style="margin:4px 0 12px">${[["1m", "1 ay"], ["3m", "3 ay"], ["6m", "6 ay"], ["all", "Tümü"]].map(([v, l]) => `<button class="chip ${rng === v ? "on" : ""}" data-brange="${v}" aria-pressed="${rng === v}">${l}</button>`).join("")}</div>
  ${rows.map(({ f, all, pts, s }) => `<div class="card"><div class="row sp"><b>${f.label}</b><span class="mu">${s.count} ölçüm</span></div>
    ${!all.length ? `<div class="mu" style="margin-top:6px">Bu ölçü için henüz kayıt yok.</div>` : !pts.length ? `<div class="mu" style="margin-top:6px">Seçili aralıkta ölçüm yok. Son kayıt: ${fmtDec(all[all.length - 1].v)} ${f.unit} (${shortDate(all[all.length - 1].k)}). Aralığı genişletebilirsin.</div>` : `
    <div style="margin-top:8px">${lineChart(pts, f)}</div>
    <div class="macros" style="margin-top:8px"><div><b>${fmtDec(s.first.v)} ${f.unit}</b>İlk · ${shortDate(s.first.k)}</div><div><b>${fmtDec(s.last.v)} ${f.unit}</b>Son · ${shortDate(s.last.k)}</div><div><b>${s.change == null ? "—" : fmtChg(s.change, f.unit)}</b>Değişim</div></div>
    ${s.count < 2 ? `<div class="mu" style="margin-top:6px">Değişim için en az iki ölçüm gerekir.</div>` : ""}`}</div>`).join("")}
  <div class="card"><b>🗂 Ölçüm geçmişi</b>
    ${hist.map(e => `<div class="item"><div>${longDate(e.date)}<small>${FIELDS.filter(f => e[f.id] != null).map(f => `${f.label} ${fmtDec(e[f.id])} ${f.unit}`).join(" · ")}${e.note ? `<br>Not: ${esc(e.note)}` : ""}${e.createdAt ? `<br>Eklendi ${new Date(e.createdAt).toLocaleDateString("tr-TR")}${e.updatedAt && e.updatedAt !== e.createdAt ? ` · güncellendi ${new Date(e.updatedAt).toLocaleDateString("tr-TR")}` : ""}` : ""}</small></div>
      <div class="bm-acts"><button class="sec" data-bedit="${e.date}" aria-label="${longDate(e.date)} kaydını düzenle">Düzenle</button>${hasMeasureData(e) ? `<button class="sec" data-bdel="${e.date}" aria-label="${longDate(e.date)} çevre ölçülerini sil">Ölçüleri sil</button>` : ""}${e.weight != null ? `<button class="sec" data-bdelw="${e.date}" aria-label="${longDate(e.date)} kilo kaydını sil">Kiloyu sil</button>` : ""}</div></div>`).join("")}</div>`}`;
}
function bindBody() {
  if ($("#bm-add")) $("#bm-add").onclick = () => openMeasureForm(todayStr());
  document.querySelectorAll("[data-brange]").forEach(b => b.onclick = () => { bodyUI.range = b.dataset.brange; renderProgress(); });
  document.querySelectorAll("[data-bedit]").forEach(b => b.onclick = () => openMeasureForm(b.dataset.bedit));
  document.querySelectorAll("[data-bdel]").forEach(b => b.onclick = async () => {
    const k = b.dataset.bdel, e = entryOn(S, k); if (!e) return;
    const what = FIELDS.filter(f => f.id !== "weight" && e[f.id] != null).map(f => f.label.toLocaleLowerCase("tr")).concat(e.note ? ["not"] : []).join(", ");
    const keep = e.weight != null ? ` Bu günün kilo kaydı (${fmtDec(e.weight)} kg) silinmeyecek.` : "";
    if (!await confirmDlg("Çevre ölçülerini sil", `${longDate(k)} tarihli şu veriler silinecek: ${what}.${keep}`, "Sil")) return;
    removeMeasures(S, k); pruneEmpty(); save(); toast("Çevre ölçüleri silindi"); renderProgress();
  });
  document.querySelectorAll("[data-bdelw]").forEach(b => b.onclick = async () => {
    const k = b.dataset.bdelw, e = entryOn(S, k); if (!e || e.weight == null) return;
    const keep = hasMeasureData(e) ? " Aynı tarihteki çevre ölçüleri silinmeyecek." : "";
    if (!await confirmDlg("Kilo kaydını sil", `${longDate(k)} tarihli kilo kaydı (${fmtDec(e.weight)} kg) silinecek.${keep}`, "Sil")) return;
    removeWeight(S, k); pruneEmpty(); save(); toast("Kilo kaydı silindi"); renderProgress();
  });
}
function confirmDlg(title, msg, okLabel) {
  return new Promise(resolve => {
    const dlg = document.createElement("dialog"); dlg.className = "dlg";
    dlg.innerHTML = `<form method="dialog"><h3>${esc(title)}</h3><div class="mu">${esc(msg)}</div><div class="row" style="margin-top:14px"><button type="button" class="sec" id="cd-no">Vazgeç</button><button id="cd-ok">${esc(okLabel)}</button></div></form>`;
    let done = false; const fin = v => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    dlg.querySelector("#cd-no").onclick = () => fin(false);
    dlg.addEventListener("cancel", ev => { ev.preventDefault(); fin(false); });
    dlg.querySelector("form").onsubmit = ev => { ev.preventDefault(); fin(true); };
    document.body.appendChild(dlg); dlg.showModal(); dlg.querySelector("#cd-no").focus();
  });
}
function openMeasureForm(date) {
  const dlg = document.createElement("dialog"); dlg.className = "dlg"; dlg.id = "bm-dlg";
  dlg.innerHTML = `<form method="dialog" novalidate><h3>Ölçüm ekle</h3>
    <label for="bm-date">Tarih</label><input id="bm-date" name="date" type="date" max="${todayStr()}" value="${date}" required>
    <div id="bm-info" class="mu" style="margin-top:6px"></div>
    <div class="bm-grid">${FIELDS.map(f => `<div><label for="bm-${f.id}">${f.label} (${f.unit})</label><input id="bm-${f.id}" name="${f.id}" type="text" inputmode="decimal" autocomplete="off" placeholder="isteğe bağlı"></div>`).join("")}</div>
    <label for="bm-note">Not (isteğe bağlı)</label><input id="bm-note" name="note" maxlength="200" placeholder="ör. sabah aç karnına">
    <div id="bm-err" class="note" role="alert" style="display:none;margin-top:10px"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="sec" id="bm-cancel">İptal</button><button id="bm-save">Kaydet</button></div></form>`;
  const q = s => dlg.querySelector(s);
  const fill = () => {
    const k = q("#bm-date").value, e = /^\d{4}-\d{2}-\d{2}$/.test(k) ? entryOn(S, k) : null;
    for (const f of FIELDS) q("#bm-" + f.id).value = e && e[f.id] != null ? String(e[f.id]).replace(".", ",") : "";
    q("#bm-note").value = e ? e.note : "";
    q("#bm-info").textContent = e ? "Bu tarihte kayıt var; kaydedersen güncellenir (yeni kayıt açılmaz)." : "";
    q("h3").textContent = e ? "Ölçümü düzenle" : "Ölçüm ekle";
  };
  let done = false; const fin = () => { if (done) return; done = true; dlg.close(); dlg.remove(); };
  q("#bm-cancel").onclick = fin; dlg.addEventListener("cancel", ev => { ev.preventDefault(); fin(); });
  q("#bm-date").onchange = fill;
  q("form").onsubmit = ev => {
    ev.preventDefault();
    const raw = Object.fromEntries(new FormData(ev.target).entries());
    const r = parseEntry(raw), err = q("#bm-err");
    if (!r.errors.length && raw.date > todayStr()) r.errors.push("Gelecek bir tarih seçilemez");
    if (r.errors.length) { err.style.display = ""; err.textContent = r.errors.join(" · "); return; }
    const res = applyEntry(S, raw.date, r.values, r.note, new Date().toISOString());
    if (r.values.weight != null && raw.date === todayStr() && S.profile) { S.profile.weight = r.values.weight; S.plan = { ...S.plan, ...calcTargets(S.profile), goal: S.profile.goal }; }
    save(); fin(); toast(res.replaced ? "Ölçüm güncellendi" : "Ölçüm kaydedildi");
    if (tab === "progress") renderProgress(); else if (tab === "today") renderToday();
  };
  document.body.appendChild(dlg); fill(); dlg.showModal(); q("#bm-weight").focus();
}
function measureNudge() {
  const due = reminderDue(S, todayStr()); if (!due) return "";
  try { if (localStorage.getItem("diyetim-olcum-ertele") === todayStr()) return ""; } catch (e) {}
  return `<div class="note" id="bm-nudge" style="margin:0 0 12px"><b>📏 Ölçüm zamanı</b><div style="margin-top:4px">${due.daysSince == null ? "Henüz vücut ölçüsü kaydetmedin." : `Son ölçümünün üzerinden ${due.daysSince} gün geçti.`}</div>
    <div class="row" style="margin-top:8px"><button id="bm-nudge-go">Ölçüm ekle</button><button class="sec" id="bm-nudge-later">Bugün hatırlatma</button></div></div>`;
}
function bindNudge() {
  if ($("#bm-nudge-go")) $("#bm-nudge-go").onclick = () => openMeasureForm(todayStr());
  if ($("#bm-nudge-later")) $("#bm-nudge-later").onclick = () => { try { localStorage.setItem("diyetim-olcum-ertele", todayStr()); } catch (e) {} renderToday(); };
}
// Dönem: son n gün ve ondan önceki n gün karşılaştırılır
let prog = { n: 7, show: 14, view: "dev" };
const windowRows = (n, off) => { const rows = []; for (let i = n - 1 + off; i >= off; i--) { const k = shiftKey(todayStr(), -i); rows.push({ k, d: S.days[k] }); } return rows; };
const avgOf = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const tgOf = d => (d && d.target) || S.plan.kcal;
function stats(rows) {
  const logged = rows.filter(r => isLogged(r.d)), tot = logged.map(r => dayTotals(r.d));
  const wp = rows.filter(r => r.d && r.d.weight).map(r => ({ t: parseKey(r.k).getTime(), w: r.d.weight }));
  return {
    logged: logged.length, kcal: avgOf(tot.map(t => t.kcal)), p: avgOf(tot.map(t => t.p)),
    steps: avgOf(rows.filter(r => r.d && r.d.steps > 0).map(r => r.d.steps)),
    water: avgOf(rows.filter(r => r.d && r.d.water > 0).map(r => r.d.water * 0.25)),
    within: logged.filter(r => dayTotals(r.d).kcal <= tgOf(r.d) * 1.1).length, wp,
    wChange: wp.length >= 2 ? +(wp[wp.length - 1].w - wp[0].w).toFixed(1) : null
  };
}
const delta = (cur, prev, dec = 0, unit = "") => {
  if (cur == null || prev == null) return `<small style="display:block;color:var(--mu);font-size:11px">önceki: —</small>`;
  const df = +(cur - prev).toFixed(dec), txt = (df > 0 ? "+" : "") + (dec ? df.toFixed(dec) : Math.round(df));
  return `<small style="display:block;color:var(--mu);font-size:11px">${df === 0 ? "=" : `${df > 0 ? "▲" : "▼"} ${txt}${unit}`}</small>`;
};
function barChart(bars) {
  const W = 320, H = 160, pl = 36, pr = 6, pt = 12, pb = 24;
  const top = Math.max(500, Math.ceil(Math.max(...bars.map(b => Math.max(b.v || 0, b.tg * 1.15))) / 500) * 500);
  const Y = v => pt + (1 - v / top) * (H - pt - pb), bw = (W - pl - pr) / bars.length, gap = Math.min(3, bw * 0.2);
  const x0 = i => pl + i * bw;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Günlük kalori grafiği" style="display:block;color:var(--mu)">
    <line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--bd)"/>
    <text x="${pl - 5}" y="${Y(0) + 4}" font-size="11" text-anchor="end" fill="currentColor">0</text><text x="${pl - 5}" y="${Y(top) + 4}" font-size="11" text-anchor="end" fill="currentColor">${top}</text>
    ${bars.map((b, i) => b.v ? `<rect x="${(x0(i) + gap / 2).toFixed(1)}" y="${Y(b.v).toFixed(1)}" width="${Math.max(1, bw - gap).toFixed(1)}" height="${(Y(0) - Y(b.v)).toFixed(1)}" rx="2" fill="${b.v <= b.tg * 1.1 ? "var(--g)" : "var(--c)"}"/>` : `<rect x="${(x0(i) + gap / 2).toFixed(1)}" y="${Y(0) - 2}" width="${Math.max(1, bw - gap).toFixed(1)}" height="2" fill="var(--bd)"/>`).join("")}
    ${bars.map((b, i) => `<line x1="${x0(i).toFixed(1)}" x2="${(x0(i) + bw).toFixed(1)}" y1="${Y(b.tg).toFixed(1)}" y2="${Y(b.tg).toFixed(1)}" stroke="currentColor" stroke-width="1.5" opacity=".7"/>`).join("")}
    <text x="${pl}" y="${H - 6}" font-size="11" fill="currentColor">${bars[0].label}</text><text x="${W - pr}" y="${H - 6}" font-size="11" text-anchor="end" fill="currentColor">${bars[bars.length - 1].label}</text></svg>`;
}
function kcalBars(rows, n) {
  if (n <= 31) return rows.map(r => ({ v: isLogged(r.d) ? Math.round(dayTotals(r.d).kcal) : 0, tg: tgOf(r.d), label: shortDate(r.k) }));
  const out = []; // 90 gün: haftalık ortalama
  for (let i = 0; i < rows.length; i += 7) { const g = rows.slice(i, i + 7), lg = g.filter(r => isLogged(r.d)); out.push({ v: lg.length ? Math.round(avgOf(lg.map(r => dayTotals(r.d).kcal))) : 0, tg: Math.round(avgOf(g.map(r => tgOf(r.d)))), label: shortDate(g[0].k) }); }
  return out;
}
// Pazartesi başlangıçlı hafta; son 4 haftanın spor sayısı (en yeni sonda)
function workoutWeeks(count = 4) {
  const d0 = parseKey(todayStr()); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
  let start = dkey(d0), out = [];
  for (let i = 0; i < count; i++) {
    let n = 0; for (let j = 0; j < 7; j++) { const k = shiftKey(start, j); if (k <= todayStr() && S.days[k] && S.days[k].workout) n++; }
    out.unshift({ start, n }); start = shiftKey(start, -7);
  }
  return out;
}
// Basit sütun grafiği: bars=[{v,label}], tg=hedef çizgisi, fmt=değer biçimi
function miniBars(bars, tg, fmt, label) {
  const W = 320, H = 130, pl = 34, pr = 6, pt = 10, pb = 22;
  const top = Math.max(tg * 1.25, ...bars.map(b => b.v || 0), 0.1), Y = v => pt + (1 - v / top) * (H - pt - pb), bw = (W - pl - pr) / bars.length, gap = Math.min(3, bw * 0.2);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${label}" style="display:block;color:var(--mu)">
    <line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--bd)"/>
    <text x="${pl - 5}" y="${Y(0) + 4}" font-size="11" text-anchor="end" fill="currentColor">0</text><text x="${pl - 5}" y="${Y(tg) + 4}" font-size="11" text-anchor="end" fill="currentColor">${fmt(tg)}</text>
    ${bars.map((b, i) => b.v ? `<rect x="${(pl + i * bw + gap / 2).toFixed(1)}" y="${Y(b.v).toFixed(1)}" width="${Math.max(1, bw - gap).toFixed(1)}" height="${(Y(0) - Y(b.v)).toFixed(1)}" rx="2" fill="${b.v >= tg ? "var(--g)" : "var(--sage)"}"/>` : `<rect x="${(pl + i * bw + gap / 2).toFixed(1)}" y="${Y(0) - 2}" width="${Math.max(1, bw - gap).toFixed(1)}" height="2" fill="var(--bd)"/>`).join("")}
    <line x1="${pl}" x2="${W - pr}" y1="${Y(tg)}" y2="${Y(tg)}" stroke="currentColor" stroke-dasharray="4 3" opacity=".6"/>
    <text x="${pl}" y="${H - 6}" font-size="11" fill="currentColor">${bars[0].label}</text><text x="${W - pr}" y="${H - 6}" font-size="11" text-anchor="end" fill="currentColor">${bars[bars.length - 1].label}</text></svg>`;
}
function waterBars(rows, n) {
  const L = r => r.d && r.d.water > 0 ? r.d.water * 0.25 : 0;
  if (n <= 31) return rows.map(r => ({ v: L(r), label: shortDate(r.k) }));
  const out = [];
  for (let i = 0; i < rows.length; i += 7) { const g = rows.slice(i, i + 7).filter(r => L(r) > 0); out.push({ v: g.length ? avgOf(g.map(L)) : 0, label: shortDate(rows[i].k) }); }
  return out;
}
function streak() { let n = 0, k = todayStr(); if (!isLogged(S.days[k])) k = shiftKey(k, -1); while (isLogged(S.days[k])) { n++; k = shiftKey(k, -1); } return n; }

function renderProgress() {
  const n = prog.n, cur = windowRows(n, 0), prv = windowRows(n, n), c = stats(cur), p = stats(prv);
  const any = Object.keys(S.days).some(k => hasData(S.days[k]));
  const M = (val, lbl, dl) => `<div><b>${val}</b>${lbl}${dl}</div>`;
  const f0 = v => v == null ? "—" : Math.round(v);
  let wBlock;
  if (!c.wp.length) wBlock = `<div class="mu" style="margin-top:8px">Bu dönemde kilo kaydı yok. Bugün sekmesinden kilonu kaydedince burada görünür.</div>`;
  else {
    const first = c.wp[0], last = c.wp[c.wp.length - 1], span = (last.t - first.t) / 864e5;
    const rate = c.wChange !== null && span >= 5 ? (c.wChange / span) * 7 : null;
    const warn = rate !== null && -rate > S.profile.weight * 0.01 ? `<div class="note">Haftalık ortalama ${(-rate).toFixed(1)} kg veriyorsun; bu hızlı olabilir (haftada vücut ağırlığının ~%1'i bir üst sınır olarak kabul edilir). Yorgunluk veya baş dönmesi varsa kalorini artır ve bir uzmana danış.</div>` : "";
    wBlock = `<div class="macros">${M(first.w + " kg", "Dönem başı", "")}${M(last.w + " kg", "Dönem sonu", "")}${M(c.wChange === null ? "—" : (c.wChange > 0 ? "+" : "") + c.wChange + " kg", "Değişim", p.wChange === null ? "" : `<small style="display:block;color:var(--mu);font-size:11px">önceki dönem: ${p.wChange > 0 ? "+" : ""}${p.wChange} kg</small>`)}</div>
    <div style="margin-top:10px">${weightChart(c.wp)}</div>${warn}`;
  }
  const list = cur.slice().reverse().filter(r => hasData(r.d));
  const shown = list.slice(0, prog.show);
  const viewSw = `<div class="chips" role="group" aria-label="İlerleme görünümü" style="margin-bottom:12px">${[["dev", "Gelişim"], ["body", "Vücut ölçüleri"]].map(([v, l]) => `<button class="chip ${prog.view === v ? "on" : ""}" data-pview="${v}" aria-pressed="${prog.view === v}">${l}</button>`).join("")}</div>`;
  if (prog.view === "body") { $("#app").innerHTML = `<h1>İlerleme</h1>${viewSw}${renderBody()}`; document.querySelectorAll("[data-pview]").forEach(b => b.onclick = () => { prog.view = b.dataset.pview; renderProgress(); }); bindBody(); return; }
  $("#app").innerHTML = `<h1>İlerleme</h1>${viewSw}
  <div class="chips" style="margin-bottom:12px">${[[7, "7 gün"], [30, "30 gün"], [90, "90 gün"]].map(([v, l]) => `<button class="chip ${n === v ? "on" : ""}" data-pn="${v}">${l}</button>`).join("")}</div>
  ${any ? "" : `<div class="note">Henüz kayıt yok. Bugün sekmesinde yediklerini girdikçe burada haftalık ve aylık ilerlemeni göreceksin.</div>`}
  <div class="card"><div class="row sp"><b>🍽 Kalori</b><span class="mu">${streak() ? `🔥 ${streak()} gün üst üste kayıt` : ""}</span></div>
    <div style="margin-top:8px">${barChart(kcalBars(cur, n))}</div>
    <div class="mu" style="margin-top:6px"><span style="color:var(--g)">■</span> hedefin içinde (en fazla %10 üstü) · <span style="color:var(--c)">■</span> üstünde · çizgi: hedef${n > 31 ? " · her çubuk bir haftanın ortalaması" : ""}</div></div>
  <div class="card"><b>📊 Son ${n} gün · önceki ${n} güne göre</b>
    <div class="macros" style="margin-top:10px">${M(c.logged + "/" + n, "Kayıt günü", delta(c.logged, p.logged))}${M(f0(c.kcal), "Ort. kcal", delta(c.kcal, p.kcal))}${M(c.p == null ? "—" : Math.round(c.p) + " g", "Ort. protein", delta(c.p, p.p, 0, " g"))}
    ${M(f0(c.steps), "Ort. adım", delta(c.steps, p.steps))}${M(c.water == null ? "—" : c.water.toFixed(1) + " L", "Ort. su", delta(c.water, p.water, 1, " L"))}${M(c.logged ? c.within + "/" + c.logged : "—", "Hedefte gün", delta(c.logged ? c.within / c.logged * 100 : null, p.logged ? p.within / p.logged * 100 : null, 0, "%"))}</div>
    <div class="mu" style="margin-top:8px">Kalori ve protein ortalaması yemek kaydettiğin günlerden, adım ve su kayıt girdiğin günlerden hesaplanır. Oklar önceki döneme göre farkı gösterir.</div></div>
  <div class="card"><div class="row sp"><b>💧 Su</b><span class="mu">hedef ${S.plan.water} L</span></div>
    <div style="margin-top:8px">${miniBars(waterBars(cur, n), S.plan.water, v => v.toFixed(1) + " L", "Günlük su grafiği")}</div>
    <div class="mu" style="margin-top:6px"><span style="color:var(--g)">■</span> hedefe ulaştığın gün · <span style="color:var(--sage)">■</span> altında · kesikli çizgi: hedef${n > 31 ? " · her çubuk bir haftanın ortalaması" : ""}</div></div>
  ${(() => { const ws = workoutWeeks(), tg = S.workout.days, cw = ws[ws.length - 1], mx = Math.max(tg, ...ws.map(w => w.n), 1);
    return `<div class="card"><div class="row sp"><b>💪 Spor</b><span class="mu">Bu hafta ${cw.n} / ${tg} gün${cw.n >= tg ? " ✅" : ""}</span></div>
    <div class="row" style="align-items:flex-end;gap:8px;margin-top:10px;height:80px">${ws.map((w, i) => `<div style="flex:1;text-align:center"><div style="height:50px;display:flex;align-items:flex-end;background:var(--surface-2);border-radius:6px"><div style="width:100%;height:${Math.round(w.n / mx * 50)}px;min-height:${w.n ? 4 : 0}px;background:${w.n >= tg ? "var(--g)" : "var(--sage)"};border-radius:6px"></div></div><small class="mu">${w.n}</small><br><small class="mu">${i === ws.length - 1 ? "bu hf." : shortDate(w.start)}</small></div>`).join("")}</div>
    <div class="mu" style="margin-top:6px">Son 4 hafta · hedef: haftada ${tg} gün (Spor sekmesindeki ayardan). Bugün sekmesinde "spor yaptım" diye işaretlersin.</div></div>`; })()}
  ${reportCard()}
  ${insightCard()}
  <div class="card"><b>⚖️ Kilo</b>${wBlock}</div>
  ${list.length ? `<div class="card"><b>🗓 Günler</b><div class="mu">Bir güne dokunarak o günü aç, görüntüle veya düzenle.</div>
    ${shown.map(r => { const d = r.d, t = dayTotals(d); return `<div class="item" data-goday="${r.k}" style="cursor:pointer"><div>${dayLabel(r.k)} · ${shortDate(r.k)}<small>${isLogged(d) ? Math.round(t.kcal) + " kcal" : "yemek kaydı yok"}${d.steps ? " · " + d.steps + " adım" : ""}${d.water ? " · " + (d.water * 0.25).toFixed(1) + " L" : ""}</small></div><div>${d.weight ? d.weight + " kg " : ""}›</div></div>`; }).join("")}
    ${list.length > shown.length ? `<button class="sec" id="more" style="width:100%;margin-top:8px">Daha fazla göster (${list.length - shown.length})</button>` : ""}</div>` : ""}`;
  document.querySelectorAll("[data-pview]").forEach(b => b.onclick = () => { prog.view = b.dataset.pview; renderProgress(); });
  document.querySelectorAll("[data-rmode]").forEach(b => b.onclick = () => { rep.mode = b.dataset.rmode; rep.off = 0; renderProgress(); });
  document.querySelectorAll("[data-roff]").forEach(b => b.onclick = () => { rep.off = Math.min(0, rep.off + +b.dataset.roff); renderProgress(); });
  if ($("#rpdf")) $("#rpdf").onclick = async () => {
    const btn = $("#rpdf"); btn.disabled = true; btn.textContent = "PDF hazırlanıyor…";
    try { const { downloadReportPDF } = await import("./pdf.js"); downloadReportPDF(buildReport({ days: S.days, plan: S.plan, lifts: S.lifts, measures: S.measures }, rep.mode, rep.off, todayStr(), tgOf), S.profile); toast("PDF indirildi"); }
    catch (e) { toast("PDF oluşturulamadı: " + (e.message || "hata")); }
    btn.disabled = false; btn.textContent = "📄 Raporu PDF indir";
  };
  document.querySelectorAll("[data-pn]").forEach(b => b.onclick = () => { prog.n = +b.dataset.pn; prog.show = 14; renderProgress(); });
  document.querySelectorAll("[data-goday]").forEach(el => el.onclick = () => openDay(el.dataset.goday));
  if ($("#more")) $("#more").onclick = () => { prog.show += 14; renderProgress(); };
}

// ---------- Yedekleme (dışa / içe aktar) ----------
function backupNudge() {
  const n = Object.keys(S.days).filter(k => hasData(S.days[k])).length;
  const age = S.lastBackup ? (Date.now() - S.lastBackup) / 864e5 : Infinity;
  return n >= 5 && age > 14 ? `<div class="note" style="margin:0 0 12px">💾 Yerel dosya yedeğini uzun süredir almadın${S.lastBackup ? ` (son yedek ${Math.floor(age)} gün önce)` : ""}. Bulut senkronizasyonu ayrıca etkinleştirilebilir; Profil sekmesinden JSON yedeği de indirebilirsin.</div>` : "";
}
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
function cleanDay(d) {
  const out = { meals: {}, water: num(d.water), weight: d.weight ? num(d.weight, null) : null, steps: num(d.steps), target: d.target ? num(d.target, null) : null };
  for (const [id] of MEALS) out.meals[id] = (Array.isArray(d.meals && d.meals[id]) ? d.meals[id] : []).filter(i => i && typeof i === "object").map(i => ({ name: String(i.name ?? "").slice(0, 120), desc: String(i.desc ?? "").slice(0, 120), kcal: num(i.kcal), p: num(i.p), c: num(i.c), f: num(i.f), ...(i.ai ? { ai: true } : {}), ...(typeof i.plan === "string" && MENUS.some(m => m.id === i.plan) ? { plan: i.plan } : {}) }));
  if (d.workout) out.workout = true;
  if (d.workout && d.workoutPlan) out.workoutPlan = String(d.workoutPlan).slice(0, 60);
  if (d.workout && num(d.workoutMin) > 0) out.workoutMin = Math.min(600, Math.round(num(d.workoutMin)));
  if (d.supps && typeof d.supps === "object") out.supps = Object.fromEntries(Object.entries(d.supps).filter(([, v]) => v).map(([k]) => [String(k), true]));
  if (d.skipped && typeof d.skipped === "object") out.skipped = Object.fromEntries(Object.entries(d.skipped).filter(([k, v]) => v && MEALS.some(m => m[0] === k)).map(([k]) => [k, true]));
  return out;
}
// Dosyadaki her alan tek tek doğrulanır; tanınmayan alanlar atılır, plan profilden yeniden hesaplanır
function cleanImport(raw) {
  const data = raw && raw.app === "diyetim" ? raw.data : null;
  if (!data || typeof data !== "object" || !data.days || typeof data.days !== "object") throw new Error("Bu bir Diyetim yedek dosyası değil");
  const out = { ...defaults, days: {}, lastBackup: null };
  for (const [k, v] of Object.entries(data.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === "object") out.days[k] = cleanDay(v);
  const p = data.profile;
  if (p && typeof p === "object" && num(p.age) > 0 && num(p.height) > 0 && num(p.weight) > 0) {
    out.profile = { sex: p.sex === "f" ? "f" : "m", age: num(p.age), height: num(p.height), weight: num(p.weight), activity: ["1.2", "1.375", "1.55", "1.725"].includes(String(p.activity)) ? String(p.activity) : "1.375", goal: ["lose", "keep", "gain"].includes(p.goal) ? p.goal : "keep", ...(num(p.manualKcal) >= 1000 && num(p.manualKcal) <= 6000 ? { manualKcal: Math.round(num(p.manualKcal)) } : {}) };
    out.plan = { ...calcTargets(out.profile), goal: out.profile.goal };
  }
  out.equipment = Array.isArray(data.equipment) ? data.equipment.filter(x => EQUIPMENT.some(e => e.id === x)) : defaults.equipment;
  const w = data.workout || {};
  out.workout = { days: [2, 3, 4, 5].includes(+w.days) ? +w.days : 3, level: ["beginner", "intermediate", "advanced"].includes(w.level) ? w.level : "beginner", walkOutside: !!w.walkOutside };
  out.favorites = Array.isArray(data.favorites) ? data.favorites.filter(i => i && typeof i === "object" && i.name).slice(0, 40).map(i => ({ name: String(i.name).slice(0, 120), desc: String(i.desc ?? "").slice(0, 120), kcal: num(i.kcal), p: num(i.p), c: num(i.c), f: num(i.f), ...(i.ai ? { ai: true } : {}) })) : [];
  out.lifts = {};
  if (data.lifts && typeof data.lifts === "object") for (const [k, v] of Object.entries(data.lifts).slice(0, 300)) if (Array.isArray(v)) out.lifts[String(k).slice(0, 80).toLowerCase()] = v.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && Number.isFinite(+x.kg) && Number.isFinite(+x.r)).slice(-20).map(x => ({ d: x.d, kg: +x.kg, r: +x.r }));
  const mpd = data.myProgram;
  out.myProgram = mpd && Array.isArray(mpd.days) ? { name: String(mpd.name || "Programım").slice(0, 60), days: mpd.days.slice(0, 14).map(dy => ({ title: String((dy && dy.title) || "Gün").slice(0, 80), ex: (Array.isArray(dy && dy.ex) ? dy.ex : []).slice(0, 40).filter(e => e && e.n).map(e => ({ n: String(e.n).slice(0, 80), s: String(e.s || "").slice(0, 80), note: String(e.note || "").slice(0, 80), rest: String(e.rest || "").slice(0, 20) })) })) } : null;
  out.customFoods = Array.isArray(data.customFoods) ? data.customFoods.filter(f => f && f.pp && Array.isArray(f.a) && f.a[0] && Array.isArray(f.k) && f.k.length === 4).slice(0, 100).map(f => ({ n: String(f.n || f.a[0]).slice(0, 80), a: f.a.slice(0, 4).map(x => String(x).toLocaleLowerCase("tr").slice(0, 80)), k: f.k.map(x => num(x)), unit: 1, unitName: "porsiyon", pp: true })) : [];
  out.planDiet = DIETS.some(([v]) => v === data.planDiet) ? data.planDiet : "all";
  out.snacks = typeof data.snacks === "boolean" ? data.snacks : true;
  out.stepCredit = [0, 50, 100].includes(+data.stepCredit) ? +data.stepCredit : 50;
  out.supps = Array.isArray(data.supps) ? data.supps.filter(x => x && x.name && /^\d{2}:\d{2}$/.test(String(x.time))).map(x => ({ id: String(x.id || "s" + Math.random().toString(36).slice(2)).slice(0, 40), name: String(x.name).slice(0, 60), time: String(x.time) })) : [];
  if (Number(data.schemaVersion) > SCHEMA_VERSION) throw new Error("Bu veri daha yeni bir uygulama sürümünden; önce uygulamayı güncelle");
  out.schemaVersion = SCHEMA_VERSION;
  out.programs = TR.cleanPrograms(data.programs);
  out.customExercises = TR.cleanCustom(data.customExercises);
  out.sessions = TR.cleanSessions(data.sessions).filter(x => x.endedAt);
  { const a = data.activeSession ? TR.cleanSessions([data.activeSession])[0] : null; out.activeSession = a && !a.endedAt ? a : null; }
  out.measures = cleanMeasures(data.measures);
  out.measureReminder = ["weekly", "biweekly", "monthly"].includes(data.measureReminder) ? data.measureReminder : "off";
  out.dislikes = Array.isArray(data.dislikes) ? data.dislikes.filter(x => typeof x === "string").map(x => x.slice(0, 40).toLocaleLowerCase("tr")).slice(0, 30) : [];
  out.fridge = Array.isArray(data.fridge) ? data.fridge.filter(x => ALL_ING.includes(x)) : [];
  if (Array.isArray(data.week) && data.week.length === 7) {
    out.week = data.week.map(d => Object.fromEntries(SLOTS.map(sl => { const id = d && d[sl]; return [sl, MENUS.some(m => m.id === id) ? id : null]; })));
    out.weekScale = [0.75, 1, 1.25, 1.5].includes(+data.weekScale) ? +data.weekScale : 1;
  }
  return out;
}
const dayScore = d => Object.values(d.meals).reduce((a, m) => a + m.length, 0) + (d.weight ? 1 : 0) + (d.steps > 0 ? 1 : 0) + (d.water > 0 ? 1 : 0) + Object.keys(d.supps || {}).length + (d.workout ? 1 : 0);
function applyImport(inc, mode) {
  if (mode === "replace") S = { ...inc, lastBackup: S.lastBackup };
  else {
    const days = { ...S.days };
    // Aynı gün iki yerde varsa daha dolu olan kalır (eşitse yedekteki)
    for (const [k, d] of Object.entries(inc.days)) days[k] = !days[k] || dayScore(d) >= dayScore(days[k]) ? d : days[k];
    const base = S.profile ? S : inc;
    const supps = [...(S.supps || [])];
    for (const x of inc.supps) if (!supps.some(y => y.name === x.name && y.time === x.time)) supps.push(x);
    const favorites = [...(S.favorites || [])];
    for (const f of inc.favorites) if (!favorites.some(y => favKey(y) === favKey(f))) favorites.push(f);
    const customFoods = [...(S.customFoods || [])];
    for (const f of inc.customFoods) if (!customFoods.some(y => y.a[0] === f.a[0])) customFoods.push(f);
    const myProgram = S.myProgram || inc.myProgram || null;
    const lifts = { ...(inc.lifts || {}) };
    for (const [k, v] of Object.entries(S.lifts || {})) { const m = new Map((lifts[k] || []).map(x => [x.d, x])); v.forEach(x => m.set(x.d, x)); lifts[k] = [...m.values()].sort((a, b) => a.d.localeCompare(b.d)).slice(-20); }
    const dislikes = [...new Set([...(S.dislikes || []), ...(inc.dislikes || [])])].slice(0, 30);
    const measures = mergeMeasures(S.measures || {}, inc.measures || {});
    const programs = TR.mergePrograms(S.programs || [], inc.programs || []), customExercises = TR.mergeCustom(S.customExercises || [], inc.customExercises || []), sessions = TR.mergeSessions(S.sessions || [], inc.sessions || []), activeSession = S.activeSession || inc.activeSession || null;
    S = { ...base, lifts, dislikes, measures, programs, customExercises, sessions, activeSession, measureReminder: S.measureReminder || inc.measureReminder || "off", myProgram, days, supps, favorites: favorites.slice(0, 40), customFoods: customFoods.slice(0, 100), lastBackup: S.lastBackup };
  }
  pruneEmpty(); save(); viewDate = todayStr();
}
async function exportBackup(share) {
  S.lastBackup = Date.now(); save();
  const json = JSON.stringify({ app: "diyetim", version: 1, exportedAt: new Date().toISOString(), data: S }, null, 1);
  const name = `diyetim-yedek-${todayStr()}.json`;
  if (share) {
    try { await navigator.share({ files: [new File([json], name, { type: "application/json" })], title: "Diyetim yedeği" }); toast("Yedek paylaşıldı"); }
    catch (e) { if (e && e.name !== "AbortError") toast("Paylaşılamadı, indirmeyi dene"); }
    return renderProfile();
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Yedek indirildi"); renderProfile();
}
async function importBackup(file, mode) {
  if (file.size > 8 * 1024 * 1024) return toast("Dosya çok büyük");
  let inc;
  try { inc = cleanImport(JSON.parse(await file.text())); } catch (e) { return toast(e instanceof SyntaxError ? "Dosya okunamadı (geçerli bir JSON değil)" : e.message); }
  const ks = Object.keys(inc.days).filter(k => hasData(inc.days[k])).sort();
  const info = ks.length ? `${ks.length} günlük kayıt (${shortDate(ks[0])} – ${shortDate(ks[ks.length - 1])})` : "kayıtlı gün yok";
  const ask = mode === "replace" ? `Yedekte ${info} var. Bu cihazdaki TÜM verilerin silinip yedekle değiştirilecek. Devam edilsin mi?` : `Yedekte ${info} var. Mevcut verilerinle birleştirilecek. Devam edilsin mi?`;
  if (!confirm(ask)) return;
  applyImport(inc, mode); toast("Yedek yüklendi");
  tab = "today"; document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === "today")); render();
}

// ---------- Profil ----------
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File(["{}"], "x.json", { type: "application/json" })] })); } catch { return false; } };
async function refreshCloudPanel() {
  const badge = $("#cloud-badge"), auth = $("#cloud-auth-fields"), connected = $("#cloud-connected"), user = $("#cloud-user");
  if (!badge) return;
  try {
    const status = await cloudStatus();
    badge.textContent = !status.configured ? "Kurulum gerekli" : status.conflict ? "Çakışma var" : status.user ? "Bağlı · eşitleniyor" : "Bağlı değil";
    badge.classList.toggle("is-connected", !!status.user && !status.conflict);
    const conflictBox = $("#cloud-conflict");
    if (conflictBox) conflictBox.hidden = !status.conflict;
    auth.hidden = !status.configured || !!status.user;
    connected.hidden = !status.user;
    if (!status.configured) { badge.title = "config.js dosyasına Supabase URL ve anon key eklenmeli"; auth.hidden = true; }
    if (status.user) user.textContent = status.user.email || "Hesap bağlı";
  } catch (e) { badge.textContent = "Bağlantı hatası"; }
}

// ---------- Tema (açık / koyu / sistem): uygulama verisinden ayrı saklanır ----------
const THEME_KEY = "diyetim-tema";
const getTheme = () => { try { const t = localStorage.getItem(THEME_KEY); return t === "light" || t === "dark" ? t : "system"; } catch { return "system"; } };
function applyTheme(mode) {
  const root = document.documentElement, metas = document.querySelectorAll("meta[name=theme-color]");
  try { mode === "system" ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, mode); } catch {}
  if (mode === "system") {
    delete root.dataset.theme;
    const [lm, dm] = metas; if (lm) { lm.setAttribute("content", "#f4f1e8"); lm.setAttribute("media", "(prefers-color-scheme: light)"); } if (dm) { dm.setAttribute("content", "#111715"); dm.setAttribute("media", "(prefers-color-scheme: dark)"); }
  } else {
    root.dataset.theme = mode;
    metas.forEach(m => { m.setAttribute("content", mode === "dark" ? "#111715" : "#f4f1e8"); m.removeAttribute("media"); });
  }
}
function renderProfile() {
  const p = S.profile || { sex: "m", age: "", height: "", weight: "", activity: "1.375", goal: "lose" };
  const g = S.plan;
  $("#app").innerHTML = `<h1>Profil</h1>
  ${g ? `<div class="card hero"><div class="section-kicker" style="color:var(--hero-accent)">GÜNLÜK HEDEFLERİN</div><div class="macros">${[[g.kcal, "kcal"], [g.protein + " g", "Protein"], [g.carb + " g", "Karbonhidrat"], [g.fat + " g", "Yağ"], [g.water + " L", "Su"], ...(g.bmi ? [[g.bmi, "VKİ"]] : [])].map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join("")}</div>
  <div class="mu" style="margin-top:12px">${g.manual ? `Kalori hedefi elle ayarlandı (otomatik hesap: ${g.auto} kcal). ` : ""}Bazal metabolizma ${g.bmr} kcal · günlük harcama ~${g.tdee} kcal. Bu hesaplamalar genel tahmindir, tıbbi tavsiye değildir; sağlık sorunun varsa diyetisyen/doktora danış.</div></div>` : ""}
  <h2 class="grp">Profil ve hedefler</h2>
  <div class="card"><details ${S.plan ? "" : "open"}><summary><b>👤 Profil bilgilerim</b><span class="mu"> · düzenle</span></summary>
    <div class="grid2"><div><label>Cinsiyet</label><select id="sex"><option value="m" ${p.sex === "m" ? "selected" : ""}>Erkek</option><option value="f" ${p.sex === "f" ? "selected" : ""}>Kadın</option></select></div>
    <div><label>Yaş</label><input id="age" type="number" value="${p.age}"></div>
    <div><label>Boy (cm)</label><input id="height" type="number" value="${p.height}"></div>
    <div><label>Kilo (kg)</label><input id="weight" type="number" step="0.1" value="${p.weight}"></div></div>
    <label>Aktivite</label><select id="activity">${[["1.2", "Hareketsiz (masa başı)"], ["1.375", "Hafif aktif (haftada 1-3 gün spor)"], ["1.55", "Orta aktif (haftada 3-5 gün)"], ["1.725", "Çok aktif"]].map(([v, l]) => `<option value="${v}" ${String(p.activity) === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label>Hedef</label><select id="goal">${[["lose", "Kilo vermek"], ["keep", "Kiloyu korumak"], ["gain", "Kilo almak"]].map(([v, l]) => `<option value="${v}" ${p.goal === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label>Günlük kalori hedefi <span class="mu">(isteğe bağlı)</span></label><input id="mkcal" type="number" inputmode="numeric" min="1000" max="6000" step="10" value="${p.manualKcal || ""}" placeholder="${g ? g.auto : "Otomatik"} (otomatik hesap)">
    <div class="mu" style="margin-top:4px">Boş bırakırsan hedef otomatik hesaplanır${g && g.auto ? ` (şu an ${g.auto} kcal)` : ""}. Bir değer yazarsan kalori hedefin o olur; protein, yağ ve karbonhidrat hedefleri buna göre yeniden dağıtılır.</div>
    <button id="sv" style="width:100%;margin-top:14px">Kaydet ve hedefleri güncelle</button><div class="mu" style="margin-top:6px">Haftalık menün ve geçmiş kayıtların silinmez; sadece kalori ve makro hedeflerin yeniden hesaplanır.</div>
  </details></div>
  ${S.customFoods.length ? `<div class="card"><b>💾 Kendi besinlerim</b><div class="mu" style="margin:4px 0 6px">Yazınca önce bunlar bulunur. Değerler 1 porsiyon içindir.</div>${S.customFoods.map((f, i) => `<div class="item"><div>${esc(f.a[0])}<small>${f.k[0]} kcal · P${f.k[1]} K${f.k[2]} Y${f.k[3]}</small></div><button class="del" data-cfdel="${i}">✕</button></div>`).join("")}</div>` : ""}
  <h2 class="grp">Uygulama</h2>
  <div class="card"><b>Ölçüm hatırlatması</b><div class="mu" style="margin:4px 0 8px">Vücut ölçüsü girme zamanı geldiğinde Bugün sekmesinde uygulama içi bir hatırlatma görünür. Bildirim gönderilmez.</div>
    <div class="chips" role="group" aria-label="Ölçüm hatırlatma sıklığı">${[["off", "Kapalı"], ["weekly", "Haftalık"], ["biweekly", "15 günlük"], ["monthly", "Aylık"]].map(([v, l]) => `<button class="chip ${(S.measureReminder || "off") === v ? "on" : ""}" data-mrem="${v}" aria-pressed="${(S.measureReminder || "off") === v}">${l}</button>`).join("")}</div></div>
  <div class="card"><b>Görünüm</b><div class="mu" style="margin:4px 0 8px">Tema tercihin bu cihazda saklanır; verilerine dokunmaz.</div>
    <div class="chips" role="group" aria-label="Tema seçimi">${[["system", "Sistem"], ["light", "Açık"], ["dark", "Koyu"]].map(([v, l]) => `<button class="chip ${getTheme() === v ? "on" : ""}" data-theme-set="${v}" aria-pressed="${getTheme() === v}">${l}</button>`).join("")}</div></div>
  <h2 class="grp">Hesap ve senkronizasyon</h2>
  <div class="card cloud-card"><div class="section-kicker">CİHAZLAR ARASI KORUMA</div><div class="row sp"><b>Bulut senkronizasyonu</b><span id="cloud-badge" class="status-pill">Kontrol ediliyor</span></div>
    <details><summary class="mu">Nasıl çalışır?</summary><p class="mu">Giriş yaptıktan sonra değişiklikler otomatik eşitlenir. Diğer cihazdaki yeni kayıtlar uygulama açıkken yaklaşık 20 saniyede bir kontrol edilir. Çakışma algılanırsa veri kaybını önlemek için aktarım durur.</p></details>
    <div id="cloud-auth-fields"><label>E-posta</label><input id="cloud-email" type="email" autocomplete="username" placeholder="E-posta adresin"><label>Şifre</label><input id="cloud-password" type="password" autocomplete="current-password" placeholder="En az 8 karakter"><div class="row cloud-actions"><button id="cloud-login">Giriş yap</button><button class="sec" id="cloud-register">Hesap oluştur</button></div><button class="text-button" id="cloud-forgot" type="button">Şifremi unuttum</button></div>
    <div id="cloud-connected" hidden><div class="cloud-user" id="cloud-user"></div>
<div id="cloud-conflict" class="note" hidden style="margin:10px 0">
  <b>Senkronizasyon çakışması</b>
  <div class="mu" style="margin:6px 0">Bu cihazda ve bulutta farklı kayıtlar var. İki sürüm de korunuyor. Birini seçmeden otomatik aktarım yapılmayacak.</div>
  <div class="row cloud-actions">
    <button class="sec" id="cloud-use-remote">Buluttaki sürümü kullan</button>
    <button id="cloud-keep-local">Bu cihazdakini koru</button>
  </div>
  <div class="mu" style="margin-top:6px">"Bu cihazdakini koru" seçilirse mevcut bulut sürümü geçmiş yedeğe alınır, ardından bu cihazın verisi güncel sürüm olur.</div>
</div><div class="row cloud-actions"><button id="cloud-upload">Bu cihazdan buluta gönder</button><button class="sec" id="cloud-download">Buluttan geri yükle</button></div><button class="text-button" id="cloud-logout">Oturumu kapat</button></div>
    <div class="mu cloud-foot">Bulut aktarımı için internet bağlantısı gerekir. Yerel kayıtların bulut hesabından bağımsız olarak cihazda tutulur. Hesap güvenliği Supabase kimlik doğrulaması ve veritabanı RLS kurallarıyla sağlanır.</div>
  </div>
  <h2 class="grp">Veri ve yedek</h2>
  <div class="card"><details><summary><b>💾 Yerel yedekleme</b><span class="mu"> · indir / yükle</span></summary>
    <div class="mu" style="margin:4px 0 10px">JSON yedeği cihazına indirebilirsin. ${S.lastBackup ? `Son yedek: ${new Date(S.lastBackup).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}.` : "Henüz dosya yedeği almadın."}</div>
    <div class="row"><button id="bk" style="flex:1">⬇️ Yedeği indir</button>${canShareFiles() ? `<button class="sec" id="bks" style="flex:1">Paylaş / Dosyalara kaydet</button>` : ""}</div>
    <label>Yedekten yükle</label>
    <select id="impmode"><option value="merge">Birleştir (önerilen): mevcut verilerin korunur</option><option value="replace">Üzerine yaz: bu cihazdaki veriler silinir</option></select>
    <button class="sec" id="impbtn" style="width:100%;margin-top:8px">⬆️ Yedek dosyası seç (.json)</button><input type="file" id="impfile" accept="application/json,.json" hidden>
    <div class="mu" style="margin-top:8px">Yedek; profilini, tüm günlük kayıtlarını, takviyeleri ve ayarlarını içerir. Başka bir cihaza taşımak için de kullanabilirsin.</div></details></div>`;
  document.querySelectorAll("[data-cfdel]").forEach(el => el.onclick = () => { S.customFoods.splice(+el.dataset.cfdel, 1); save(); renderProfile(); });
  refreshCloudPanel();
  $("#cloud-login").onclick = async () => { try { await cloudSignIn($("#cloud-email").value.trim(), $("#cloud-password").value); toast("Bulut hesabına giriş yapıldı"); refreshCloudPanel(); } catch (e) { toast(e.message || "Giriş yapılamadı"); } };
  document.querySelectorAll("[data-mrem]").forEach(b => b.onclick = () => { S.measureReminder = b.dataset.mrem; save(); renderProfile(); });
  document.querySelectorAll("[data-theme-set]").forEach(b => b.onclick = () => {
    applyTheme(b.dataset.themeSet);
    document.querySelectorAll("[data-theme-set]").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  });
  $("#cloud-forgot").onclick = async () => { try { await cloudResetPassword($("#cloud-email").value.trim()); toast("Şifre sıfırlama bağlantısı e-postana gönderildi"); } catch (e) { toast(e.message || "Gönderilemedi"); } };
  $("#cloud-register").onclick = async () => { try { const r = await cloudSignUp($("#cloud-email").value.trim(), $("#cloud-password").value); toast(r.confirmation ? "E-posta doğrulaması gerekli; gelen kutunu kontrol et" : "Hesap oluşturuldu"); refreshCloudPanel(); } catch (e) { toast(e.message || "Hesap oluşturulamadı"); } };
  $("#cloud-logout").onclick = async () => { await cloudSignOut(); toast("Bulut oturumu kapatıldı"); refreshCloudPanel(); };
  const useRemoteCloud = async () => {
    if (!confirm("Buluttaki sürüm bu cihazdaki verilerin yerine geçecek. Önce bu cihazın JSON yedeğini almış olmalısın. Devam edilsin mi?")) return;
    try {
      const remote = await cloudDownload();
      if (!remote) return toast("Bulutta henüz kayıt bulunmuyor");
      S = { ...defaults, ...remote };
      localStorage.setItem(KEY, JSON.stringify(S));
      toast("Bulut sürümü bu cihaza alındı"); render(); refreshCloudPanel();
    } catch (e) { toast(e.message || "Buluttan alınamadı"); }
  };
  $("#cloud-upload").onclick = async () => {
    if (!confirm("Bu cihazdaki veriler buluta gönderilecek. Buluttaki mevcut sürüm önce yedek geçmişine alınacak. Devam edilsin mi?")) return;
    try { await cloudKeepLocal(S); toast("Bu cihazın verisi buluta kaydedildi; önceki bulut sürümü yedeklendi"); refreshCloudPanel(); }
    catch (e) { toast(e.message || "Buluta gönderilemedi"); }
  };
  $("#cloud-download").onclick = useRemoteCloud;
  $("#cloud-use-remote").onclick = useRemoteCloud;
  $("#cloud-keep-local").onclick = async () => {
    if (!confirm("Bu cihazın verisi bulutun güncel sürümü olacak. Mevcut bulut sürümü yedek geçmişinde saklanacak. Devam edilsin mi?")) return;
    try { await cloudKeepLocal(S); toast("Bu cihazın verisi buluta kaydedildi"); refreshCloudPanel(); }
    catch (e) { toast(e.message || "Çakışma çözülemedi"); }
  };
  $("#bk").onclick = () => exportBackup(false);
  if ($("#bks")) $("#bks").onclick = () => exportBackup(true);
  $("#impbtn").onclick = () => $("#impfile").click();
  $("#impfile").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) importBackup(f, $("#impmode").value); };
  $("#sv").onclick = () => {
    const np = { sex: $("#sex").value, age: +$("#age").value, height: +$("#height").value, weight: +$("#weight").value, activity: $("#activity").value, goal: $("#goal").value };
    const mk = Math.round(+$("#mkcal").value);
    if ($("#mkcal").value.trim() !== "") { if (!(mk >= 1000 && mk <= 6000)) return toast("Kalori hedefi 1000–6000 arasında olmalı"); np.manualKcal = mk; }
    if (!np.age || !np.height || !np.weight) return toast("Tüm alanları doldur");
    if (np.age < 18 || np.age > 100 || np.height < 120 || np.height > 230 || np.weight < 30 || np.weight > 300) return toast("Yaş, boy veya kilo değerini kontrol et");
    S.profile = np; S.plan = { ...calcTargets(np), goal: np.goal }; save(); toast(np.manualKcal && np.manualKcal < Math.max(1200, S.plan.bmr) ? "Hedef güncellendi — bazal metabolizmanın altında, dikkatli ol" : "Hedefler güncellendi"); tab = "today";
    document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === "today")); render();
  };
}

render();
// Şifre sıfırlama e-postasındaki bağlantıyla gelindiyse yeni şifre sor
(() => {
  const tok = cloudRecoveryToken(); if (!tok) return;
  const dlg = document.createElement("dialog");
  dlg.innerHTML = `<form method="dialog" style="display:grid;gap:10px;min-width:260px"><b>Yeni şifre belirle</b><input type="password" name="pw" autocomplete="new-password" placeholder="En az 8 karakter" required minlength="8"><div class="row"><button value="ok">Kaydet</button><button class="sec" value="cancel" formnovalidate>Vazgeç</button></div></form>`;
  document.body.appendChild(dlg); dlg.showModal();
  dlg.querySelector("form").onsubmit = async ev => {
    if (ev.submitter && ev.submitter.value !== "ok") { history.replaceState(null, "", location.pathname); return; }
    ev.preventDefault();
    try { await cloudSetNewPassword(tok, dlg.querySelector("[name=pw]").value); dlg.close(); toast("Şifre değişti; şimdi giriş yapabilirsin"); }
    catch (e) { toast(e.message || "Şifre değiştirilemedi"); }
  };
})();
if ("serviceWorker" in navigator) {
  // Hareket görselleri eksik kaldıysa (indirme başarısız olduysa) bağlantı gelince yeniden denenir
  const retryImgs = () => navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage("precache-imgs")).catch(() => {});
  navigator.serviceWorker.register("sw.js").then(retryImgs).catch(() => {});
  addEventListener("online", retryImgs);
}

// Arka planda senkronizasyon çakışması çıkarsa hangi sekmede olursan ol uyar
function syncBanner() {
  const on = !!localStorage.getItem("diyetim-sync-conflict-v1") && !!localStorage.getItem("diyetim-auth-v1"); let el = document.getElementById("sync-banner");
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement("button"); el.id = "sync-banner"; el.type = "button";
  el.textContent = "⚠️ Bulut ile bu cihazdaki veri farklı. Çözmek için dokun";
  el.onclick = () => document.querySelector('[data-tab="profile"]')?.click();
  document.body.appendChild(el);
}
window.addEventListener("diyetim:sync-conflict", syncBanner);
setInterval(syncBanner, 3000); syncBanner();

// Klavye: ← / → ile günler arası geçiş (yazı yazmıyorsan)
document.addEventListener("keydown", ev => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey || document.querySelector("dialog[open]")) return;
  const el = document.activeElement; if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  if (ev.key === "ArrowLeft") $("#prevd")?.click(); else if (ev.key === "ArrowRight") $("#nextd")?.click();
});
// Etkin sekme ekran okuyuculara bildirilir
(() => { const nav = document.getElementById("tabs"); if (!nav) return;
  const mark = () => nav.querySelectorAll("button").forEach(b => { if (b.classList.contains("active")) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  new MutationObserver(mark).observe(nav, { attributes: true, subtree: true, attributeFilter: ["class"] }); mark(); })();
