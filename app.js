import { parseMeal } from "./foods.js";
import { EQUIPMENT, buildPlan } from "./workouts.js";
import { MENUS, macros, amountText, DAYS, SLOTS, dietOk, autoWeek, dayKcal, shoppingList, menuKcal, ALL_ING, CAT_ORDER, catOf, plainName, fridgeMatches, reviseDay } from "./menus.js";

const $ = s => document.querySelector(s);
const KEY = "diyetim-v1";
const MEALS = [["kahvalti", "Kahvaltı"], ["ogle", "Öğle"], ["aksam", "Akşam"], ["ara", "Ara öğün"]];
const dkey = n => `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
const todayStr = () => dkey(new Date());

// ---------- Durum ----------
const defaults = { profile: null, plan: null, equipment: ["dumbbell"], days: {}, workout: { days: 3, level: "beginner", walkOutside: false }, stepCredit: 50, week: null, weekScale: 1, checked: {}, fridge: [], supps: [] };
let S = (() => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...defaults }; } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const day = (d = todayStr()) => (S.days[d] ||= { meals: { kahvalti: [], ogle: [], aksam: [], ara: [] }, water: 0, weight: null, steps: 0 });

// ---------- Hesaplama ----------
export function calcTargets(p) {
  // Mifflin-St Jeor
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "m" ? 5 : -161);
  const tdee = bmr * Number(p.activity);
  let kcal = tdee;
  if (p.goal === "lose") kcal = tdee - 400;
  if (p.goal === "gain") kcal = tdee + 300;
  const floor = p.sex === "m" ? 1500 : 1200; // güvenli alt sınır
  kcal = Math.round(Math.max(kcal, floor));
  const protein = Math.round(p.weight * (p.goal === "lose" ? 1.8 : 1.6));
  const fat = Math.round((kcal * 0.27) / 9);
  const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const bmi = p.weight / Math.pow(p.height / 100, 2);
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, fat, carb, water: Math.round(p.weight * 0.033 * 10) / 10, bmi: +bmi.toFixed(1) };
}
// Adım -> yakılan kalori (kabaca: 70 kg için adım başına ~0.04 kcal, kiloyla orantılı)
const stepKcal = (steps, kg) => Math.round(steps * kg * 0.00057);
const sum = (items) => items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
const dayTotals = d => sum(Object.values(d.meals).flat());

function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2200); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- Sekmeler ----------
let tab = "today";
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => {
  tab = b.dataset.tab;
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x === b));
  render();
});

function render() {
  if (!S.profile && tab !== "profile") { tab = "profile"; document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === "profile")); toast("Önce profilini oluştur"); }
  ({ today: renderToday, menu: renderMenu, workout: renderWorkout, profile: renderProfile })[tab]();
}

// ---------- Bugün ----------
function renderToday() {
  const d = day(), t = dayTotals(d), g = S.plan;
  const burned = stepKcal(d.steps || 0, S.profile.weight);
  const bonus = Math.round(burned * S.stepCredit / 100);
  const budget = g.kcal + bonus;
  const left = Math.round(budget - t.kcal), pct = Math.min(100, Math.round((t.kcal / budget) * 100));
  const pm = (v, goal, lbl, col) => `<div><b style="color:${col}">${Math.round(v)} / ${goal} g</b>${lbl}</div>`;
  const glasses = Math.ceil((g.water * 1000) / 250);
  $("#app").innerHTML = `
  <h1>Bugün · ${new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}</h1>
  <div class="card" id="profilecard">
    <div class="row sp"><div><div class="mu">Kalan kalori</div><div class="big" style="color:${left < 0 ? "var(--f)" : "var(--g)"}">${left}</div></div>
    <div style="text-align:right"><div class="mu">Bütçe ${budget} kcal${bonus ? ` (${g.kcal} + ${bonus} adım)` : ""}</div><div class="mu">Yenen ${Math.round(t.kcal)} kcal</div></div></div>
    <div class="bar ${left < 0 ? "over" : ""}"><i style="width:${pct}%"></i></div>
    <div class="macros">${pm(t.p, g.protein, "Protein", "var(--p)")}${pm(t.c, g.carb, "Karbonhidrat", "var(--c)")}${pm(t.f, g.fat, "Yağ", "var(--f)")}</div>
  </div>
  <div class="card">
    <div class="row sp"><b>👟 Adım</b><span class="mu">${burned} kcal yakıldı · bütçeye +${bonus}</span></div>
    <div class="row" style="margin-top:8px"><input id="steps" type="number" inputmode="numeric" value="${d.steps || ""}" placeholder="Bugünkü adım sayısı"><button id="stepsave">Kaydet</button></div>
    <label>Adımdan yakılan kalorinin ne kadarı bütçeme eklensin?</label>
    <select id="credit">${[[0, "Hiç ekleme"], [50, "Yarısı (önerilen)"], [100, "Tamamı"]].map(([v, l]) => `<option value="${v}" ${S.stepCredit === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <div class="mu" style="margin-top:6px">Günlük hedefin aktivite seviyeni zaten içerdiği için yarısı önerilir; adımlar iki kez sayılmasın.</div>
  </div>
  <div class="card">
    <div class="row sp"><b>💧 Su</b><span class="mu">${d.water} / ${glasses} bardak (250 ml)</span></div>
    ${waterHint(d, glasses)}<div class="water">${Array.from({ length: glasses }, (_, i) => `<span class="${i < d.water ? "on" : ""}" data-w="${i + 1}">🥛</span>`).join("")}</div>
  </div>
  ${suppCard(d)}
  ${balanceCard(d, left)}
  ${MEALS.map(([id, name]) => {
    const items = d.meals[id], mt = sum(items);
    return `<div class="card meal"><h3><span>${name}</span><span class="mu">${Math.round(mt.kcal)} kcal</span></h3>
      ${items.map((it, i) => `<div class="item"><div>${esc(it.name)}${it.ai ? " ✨" : ""}<small>${esc(it.desc)} · P${it.p} K${it.c} Y${it.f}</small></div><div>${it.kcal} <button class="del" data-del="${id}:${i}">✕</button></div></div>`).join("")}
      ${(d.skipped || {})[id] ? `<div class="mu" style="margin-top:8px">⏭ Bu öğün atlandı <button class="del" data-unskip="${id}" style="color:var(--g)">Geri al</button></div>`
        : `<div class="row" style="margin-top:8px"><button class="sec" data-add="${id}">+ Ekle</button>${items.length ? "" : `<button class="sec" data-skip="${id}" style="color:var(--mu);border-color:var(--bd)">Atla</button>`}</div>`}</div>`;
  }).join("")}
  <div class="card"><label>Bugünkü kilo (kg)</label><div class="row"><input id="wt" type="number" step="0.1" value="${d.weight ?? ""}" placeholder="${S.profile.weight}"><button id="wtsave">Kaydet</button></div></div>
  <button class="sec" id="shot" style="width:100%">📸 Günlük kartı indir</button>`;

  document.querySelectorAll("[data-w]").forEach(el => el.onclick = () => { const n = +el.dataset.w; d.water = d.water === n ? n - 1 : n; save(); renderToday(); });
  document.querySelectorAll("[data-del]").forEach(el => el.onclick = () => { const [m, i] = el.dataset.del.split(":"); d.meals[m].splice(+i, 1); save(); renderToday(); });
  document.querySelectorAll("[data-add]").forEach(el => el.onclick = () => openAdd(el.dataset.add));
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
    d.weight = v; S.profile.weight = v; S.plan = { ...S.plan, ...calcTargets(S.profile), goal: S.profile.goal }; save(); toast("Kilo kaydedildi, hedefler güncellendi"); renderToday();
  };
  $("#shot").onclick = dailyCard;
}

function waterHint(d, glasses) {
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
  const due = list.filter(x => !d.supps[x.id] && toMin(x.time) <= nowMin());
  return `<div class="card"><div class="row sp"><b>💊 Takviyeler</b><span class="mu">${list.length ? `${doneN}/${list.length} alındı` : ""}</span></div>
  ${due.length ? `<div class="note" style="margin-top:8px">⏰ Zamanı geldi: ${due.map(x => esc(x.name)).join(", ")}</div>` : ""}
  ${list.map(x => `<div class="item"><div data-sp="${x.id}" style="cursor:pointer;flex:1;${d.supps[x.id] ? "opacity:.5;text-decoration:line-through" : ""}">${d.supps[x.id] ? "✅" : "⬜"} ${esc(x.name)} <span class="mu">· ${x.time}</span></div><button class="del" data-spdel="${x.id}">✕</button></div>`).join("")}
  <details style="margin-top:8px"${list.length ? "" : " open"}><summary class="mu" style="cursor:pointer">+ Takviye / vitamin ekle</summary>
    <div class="row" style="margin-top:8px"><input id="spn" placeholder="Örn. D vitamini" style="flex:2"><input id="spt" type="time" value="09:00" style="flex:1"></div>
    <button id="spadd" class="sec" style="width:100%;margin-top:8px">Ekle</button></details>
  <div class="mu" style="margin-top:8px">Tarayıcı uygulaması kapalıyken bildirim gönderemez; uygulamayı açtığında zamanı gelenler burada görünür. Takviyeleri doktorunun önerisine göre kullan.</div></div>`;
}

// ---------- Kaçamak / günü dengele ----------
function balanceCard(d, left) {
  d.skipped ||= {};
  const empty = MEALS.map(m => m[0]).filter(id => !d.meals[id].length && !d.skipped[id]);
  const rv = reviseDay({ remaining: left, slots: empty, diet: menuF.planDiet });
  const eaten = MEALS.some(([id]) => d.meals[id].length);
  const skipped = Object.keys(d.skipped).length;
  const sorry = `<div class="row" style="margin-top:8px;flex-wrap:wrap"><input id="qkn" placeholder="Ne yedin? (örn. döner)" style="flex:2;min-width:120px"><input id="qkc" type="number" inputmode="numeric" placeholder="kcal" style="flex:1;min-width:70px"><select id="qkm" style="flex:1;min-width:90px">${MEALS.map(([id, n]) => `<option value="${id}">${n}</option>`).join("")}</select></div><button id="qk" style="width:100%;margin-top:8px">Dışarıda yedim, ekle</button>`;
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

// ---------- Yemek ekleme ----------
function openAdd(mealId) {
  const name = MEALS.find(m => m[0] === mealId)[1];
  $("#app").innerHTML = `<h1>${name} ekle</h1>
  <div class="card">
    <label>Ne yedin? (örn: 2 yumurta, 150 g tavuk, 1 dilim ekmek)</label>
    <textarea id="txt" rows="3" placeholder="2 yumurta, 1 dilim ekmek, 5 zeytin"></textarea>
    <div class="row" style="margin-top:10px"><button id="go">Hesapla</button><button class="sec" id="photoBtn">📷 Fotoğraf</button><input id="photo" type="file" accept="image/*" capture="environment" hidden></div>
    <div class="mu" style="margin-top:8px">Listede olanlar anında hesaplanır; bulunamayanlar için yapay zekâ tahmini (✨) kullanılır.</div>
  </div>
  <div id="res"></div><button class="sec" id="back" style="width:100%">← Geri</button>`;
  $("#back").onclick = renderToday;
  let pending = [];
  const showRes = (items, note = "") => {
    pending = items;
    const t = sum(items);
    $("#res").innerHTML = `<div class="card"><b>Sonuç</b>${note}
      ${items.map(it => `<div class="item"><div>${esc(it.name)}${it.ai ? " ✨" : ""}<small>${esc(it.desc)} · P${it.p} K${it.c} Y${it.f}</small></div><div>${it.kcal} kcal</div></div>`).join("")}
      <div class="row sp" style="margin-top:10px"><b>Toplam ${Math.round(t.kcal)} kcal</b><button id="ok">Günlüğe ekle</button></div></div>`;
    $("#ok").onclick = () => { day().meals[mealId].push(...pending); save(); toast("Eklendi"); renderToday(); };
  };
  $("#go").onclick = async () => {
    const text = $("#txt").value.trim(); if (!text) return;
    const { found, missing } = parseMeal(text);
    let items = [...found], note = "";
    if (missing.length) {
      $("#go").disabled = true; $("#go").textContent = "Tahmin ediliyor…";
      try {
        const r = await fetch("/api/estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: missing.join(", ") }) });
        const j = await r.json();
        if (j.items) items.push(...j.items); else throw new Error(j.error || "hata");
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
      const b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result.split(",")[1]); fr.readAsDataURL(f); });
      const r = await fetch("/api/estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: b64, mime: f.type }) });
      const j = await r.json();
      if (!j.items) throw new Error(j.error || "hata");
      showRes(j.items, `<div class="note">Fotoğraftan tahmin; porsiyonları kontrol et.</div>`);
    } catch (err) { $("#res").innerHTML = `<div class="note">Analiz başarısız: ${esc(err.message)}</div>`; }
  };
}

// ---------- Günlük profil kartı (PNG) ----------
function dailyCard() {
  const g = S.plan, d = day(), t = dayTotals(d);
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d");
  x.fillStyle = "#16a34a"; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = "#fff"; x.font = "bold 64px system-ui"; x.fillText("Günlük Kart", 70, 120);
  x.font = "36px system-ui"; x.fillText(new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }), 70, 175);
  x.font = "bold 150px system-ui"; x.fillText(String(g.kcal), 70, 380);
  x.font = "40px system-ui"; x.fillText("kcal bugünkü hedef", 70, 440);
  const rows = [["Protein", g.protein + " g"], ["Karbonhidrat", g.carb + " g"], ["Yağ", g.fat + " g"], ["Su", g.water + " L"]];
  rows.forEach(([k, v], i) => { x.font = "42px system-ui"; x.fillText(k, 70, 560 + i * 90); x.font = "bold 46px system-ui"; x.textAlign = "right"; x.fillText(v, 1010, 560 + i * 90); x.textAlign = "left"; });
  x.font = "38px system-ui"; const bn = Math.round(stepKcal(d.steps || 0, S.profile.weight) * S.stepCredit / 100);
  x.fillText(`Yenen: ${Math.round(t.kcal)} · Kalan: ${g.kcal + bn - Math.round(t.kcal)} kcal`, 70, 1000);
  x.font = "34px system-ui"; x.fillText(`Adım: ${d.steps || 0} (+${bn} kcal bütçe)`, 70, 1130);
  x.font = "34px system-ui"; x.fillText(`Kilo: ${S.profile.weight} kg · Hedef: ${{ lose: "Kilo ver", keep: "Koru", gain: "Kilo al" }[S.profile.goal]}`, 70, 1070);
  const a = document.createElement("a"); a.download = `gunluk-kart-${todayStr()}.png`; a.href = c.toDataURL("image/png"); a.click();
}

// ---------- Menü ----------
let menuF = { meal: "all", diet: "all", view: "list", planDiet: "all", snacks: true };
const DIETS = [["all", "Hepsi"], ["vegan", "Vegan"], ["vejetaryen", "Vejetaryen"], ["glutensiz", "Glütensiz"], ["laktozsuz", "Laktozsuz"], ["keto", "Ketojenik"], ["akdeniz", "Akdeniz"]];
const mealName = id => MEALS.find(m => m[0] === id)[1];
const viewBar = () => `<div class="chips" style="margin-bottom:12px">${[["list", "Menüler"], ["week", "Haftalık plan"], ["shop", "🛒 Alışveriş"], ["fridge", "🧊 Buzdolabı"]].map(([v, l]) => `<button class="chip ${menuF.view === v ? "on" : ""}" data-view="${v}">${l}</button>`).join("")}</div>`;
const bindViews = () => document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { menuF.view = b.dataset.view; renderMenu(); });

function renderWeek() {
  const w = S.week, tgt = S.plan.kcal;
  const opts = (slot, cur) => `<option value="">—</option>` + MENUS.filter(m => m.meal === slot).map(m => `<option value="${m.id}" ${cur === m.id ? "selected" : ""}>${m.name} (${Math.round(menuKcal(m.id) * S.weekScale)})</option>`).join("");
  $("#app").innerHTML = `<h1>Menüler</h1>${viewBar()}
  <div class="card"><b>Haftalık plan oluştur</b>
    <div class="grid2"><div><label>Diyet tipi</label><select id="pd">${DIETS.map(([v, l]) => `<option value="${v}" ${menuF.planDiet === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <div><label>Ara öğün</label><select id="ps"><option value="1" ${menuF.snacks ? "selected" : ""}>Olsun</option><option value="0" ${menuF.snacks ? "" : "selected"}>Olmasın</option></select></div></div>
    <button id="gen" style="width:100%;margin-top:12px">${w ? "Haftayı yeniden oluştur" : "Haftayı oluştur"}</button>
    <div class="mu" style="margin-top:6px">Günlük hedefin (${tgt} kcal) ve diyet tipine göre menüleri seçer, tekrarı azaltır. Aşağıdan istediğin öğünü değiştirebilirsin.</div></div>
  ${w ? `<div class="card"><div class="row sp"><b>Porsiyon çarpanı</b><select id="sc" style="width:auto">${[0.75, 1, 1.25, 1.5].map(v => `<option value="${v}" ${S.weekScale === v ? "selected" : ""}>×${v}</option>`).join("")}</select></div>
    <div class="mu" style="margin-top:6px">Menüler sabit porsiyondur; hedefine yaklaşmak için çarpan seçildi. Kalori ve alışveriş listesi buna göre hesaplanır.</div></div>
  ${w.map((d, i) => { const k = dayKcal(d, S.weekScale); return `<div class="card"><div class="row sp"><b>${DAYS[i]}</b><span class="mu" style="${Math.abs(k - tgt) > tgt * 0.15 ? "color:var(--c)" : ""}">≈ ${k} / ${tgt} kcal</span></div>
    ${SLOTS.map(sl => `<label>${mealName(sl)}</label><select data-ds="${i}:${sl}">${opts(sl, d[sl])}</select>`).join("")}</div>`; }).join("")}` : ""}`;
  bindViews();
  $("#pd").onchange = e => { menuF.planDiet = e.target.value; };
  $("#ps").onchange = e => { menuF.snacks = e.target.value === "1"; };
  $("#gen").onclick = () => {
    const r = autoWeek({ target: tgt, diet: menuF.planDiet, snacks: menuF.snacks });
    S.week = r.week; S.weekScale = r.scale; S.checked = {}; save();
    const missing = SLOTS.filter(sl => r.week.every(d => !d[sl]) && (sl !== "ara" || menuF.snacks)).map(mealName);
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
    <div class="row" style="margin-top:8px"><button class="sec" data-log="${m.id}">+ Bugünkü günlüğe ekle</button></div></div>`; }).join("")}
  ${own.length && !res.length ? `<div class="note">Seçtiğin malzemelerle eşleşen menü yok.</div>` : ""}`;
  bindViews();
  document.querySelectorAll("[data-fr]").forEach(b => b.onclick = () => { const n = b.dataset.fr; S.fridge = S.fridge.includes(n) ? S.fridge.filter(x => x !== n) : [...S.fridge, n]; save(); const y = window.scrollY; renderFridge(); window.scrollTo(0, y); });
  if ($("#frclear")) $("#frclear").onclick = () => { S.fridge = []; save(); renderFridge(); };
  document.querySelectorAll("[data-log]").forEach(b => b.onclick = () => {
    const m = MENUS.find(x => x.id === b.dataset.log), mc = macros(m);
    day().meals[m.meal].push({ name: m.name, desc: "1 porsiyon", kcal: mc.kcal, p: mc.p, c: mc.c, f: mc.f });
    save(); toast(`${m.name} günlüğe eklendi`);
  });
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
  <div class="card"><div class="chips">${mealChips.map(([v, l]) => `<button class="chip ${menuF.meal === v ? "on" : ""}" data-mf="${v}">${l}</button>`).join("")}</div>
  <div class="chips" style="margin-top:8px">${dietChips.map(([v, l]) => `<button class="chip ${menuF.diet === v ? "on" : ""}" data-df="${v}">${l}</button>`).join("")}</div></div>
  ${list.length ? list.map(m => { const mc = macros(m); return `<div class="card meal"><h3><span>${m.name}</span><span class="mu">${mc.kcal} kcal</span></h3>
    <div class="mu">${MEALS.find(x => x[0] === m.meal)[1]} · ${m.type} · ⏱ ${m.time} dk</div>
    <div class="macros"><div><b style="color:var(--p)">${mc.p} g</b>Protein</div><div><b style="color:var(--c)">${mc.c} g</b>Karbonhidrat</div><div><b style="color:var(--f)">${mc.f} g</b>Yağ</div></div>
    <details style="margin-top:10px"><summary class="mu" style="cursor:pointer">Malzemeler ve tarif</summary>
      ${m.ing.map(i => `<div class="item"><span>${i.n}</span><span>${amountText(i)}</span></div>`).join("")}
      <ol style="padding-left:18px;font-size:14px">${m.steps.map(s => `<li>${s}</li>`).join("")}</ol></details>
    <div class="row" style="margin-top:8px"><button class="sec" data-log="${m.id}">+ Bugünkü günlüğe ekle</button></div></div>`; }).join("") : `<div class="note">Bu filtreye uyan menü yok.</div>`}`;
  bindViews();
  document.querySelectorAll("[data-mf]").forEach(b => b.onclick = () => { menuF.meal = b.dataset.mf; renderMenu(); });
  document.querySelectorAll("[data-df]").forEach(b => b.onclick = () => { menuF.diet = b.dataset.df; renderMenu(); });
  document.querySelectorAll("[data-log]").forEach(b => b.onclick = () => {
    const m = MENUS.find(x => x.id === b.dataset.log), mc = macros(m);
    day().meals[m.meal].push({ name: m.name, desc: "1 porsiyon", kcal: mc.kcal, p: mc.p, c: mc.c, f: mc.f });
    save(); toast(`${m.name} günlüğe eklendi`);
  });
}

// ---------- Spor ----------
function renderWorkout() {
  const w = S.workout, plan = buildPlan({ equipment: S.equipment, days: w.days, level: w.level, walkOutside: w.walkOutside, goal: S.profile.goal });
  $("#app").innerHTML = `<h1>Evde spor programı</h1>
  <div class="card"><b>Elindeki ekipman</b>
    <div class="chips" style="margin-top:8px">${EQUIPMENT.map(e => `<button class="chip ${S.equipment.includes(e.id) ? "on" : ""}" data-eq="${e.id}">${e.label}</button>`).join("")}</div>
    <div class="grid2"><div><label>Haftada gün</label><select id="wd">${[2, 3, 4, 5].map(n => `<option ${w.days === n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
    <div><label>Seviye</label><select id="wl">${[["beginner", "Başlangıç"], ["intermediate", "Orta"], ["advanced", "İleri"]].map(([v, l]) => `<option value="${v}" ${w.level === v ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <label><input type="checkbox" id="wo" ${w.walkOutside ? "checked" : ""} style="width:auto"> Dışarı çıkıp yürüyebiliyorum</label>
  </div>
  ${plan.map(p => `<div class="card"><b>Gün ${p.day} · ${p.title}</b>${p.exercises.map(e => `<div class="ex"><b>${e.n}</b><span class="mu">${e.d}</span></div>`).join("")}<div class="mu" style="margin-top:8px">${p.note}</div></div>`).join("")}
  <div class="note">Ağrı, baş dönmesi veya sağlık sorunun varsa programa başlamadan önce doktoruna danış.</div>`;
  document.querySelectorAll("[data-eq]").forEach(b => b.onclick = () => { const id = b.dataset.eq; S.equipment = S.equipment.includes(id) ? S.equipment.filter(x => x !== id) : [...S.equipment, id]; save(); renderWorkout(); });
  $("#wd").onchange = e => { w.days = +e.target.value; save(); renderWorkout(); };
  $("#wl").onchange = e => { w.level = e.target.value; save(); renderWorkout(); };
  $("#wo").onchange = e => { w.walkOutside = e.target.checked; save(); renderWorkout(); };
}

// ---------- İlerleme: kilo grafiği + haftalık özet ----------
function weightChart(pts) {
  const W = 320, H = 150, pl = 34, pr = 10, pt = 12, pb = 24;
  const ys = pts.map(p => p.w), lo = Math.floor(Math.min(...ys) - 0.5), hi = Math.ceil(Math.max(...ys) + 0.5);
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = t => pl + (t1 === t0 ? (W - pl - pr) / 2 : ((t - t0) / (t1 - t0)) * (W - pl - pr));
  const Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  const fmt = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  const line = pts.length > 1 ? `<polyline fill="none" stroke="var(--g)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => `${X(p.t).toFixed(1)},${Y(p.w).toFixed(1)}`).join(" ")}"/>` : "";
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Kilo grafiği" style="display:block;color:var(--mu)">
    <line x1="${pl}" x2="${W - pr}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="var(--bd)"/><line x1="${pl}" x2="${W - pr}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="var(--bd)"/>
    <text x="${pl - 5}" y="${Y(hi) + 4}" font-size="11" text-anchor="end" fill="currentColor">${hi}</text><text x="${pl - 5}" y="${Y(lo) + 4}" font-size="11" text-anchor="end" fill="currentColor">${lo}</text>
    ${line}${pts.map(p => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.w).toFixed(1)}" r="3.5" fill="var(--g)"/>`).join("")}
    <text x="${X(t0)}" y="${H - 6}" font-size="11" text-anchor="${pts.length > 1 ? "start" : "middle"}" fill="currentColor">${fmt(t0)}</text>${pts.length > 1 ? `<text x="${X(t1)}" y="${H - 6}" font-size="11" text-anchor="end" fill="currentColor">${fmt(t1)}</text>` : ""}</svg>`;
}
function progressCard() {
  if (!S.plan) return "";
  const pts = Object.entries(S.days).filter(([, v]) => v.weight).map(([k, v]) => ({ k, t: new Date(k + "T12:00:00").getTime(), w: v.weight })).sort((a, b) => a.t - b.t);
  let wBlock;
  if (!pts.length) wBlock = `<div class="mu" style="margin-top:8px">Henüz kilo kaydın yok. Bugün sekmesinde "Bugünkü kilo" alanından kaydedince grafik burada görünür.</div>`;
  else {
    const first = pts[0], last = pts[pts.length - 1], diff = +(last.w - first.w).toFixed(1);
    const wk = pts.filter(p => last.t - p.t >= 6 * 864e5).pop(); // ≥6 gün önceki en yakın kayıt
    const wkd = wk ? +(last.w - wk.w).toFixed(1) : null;
    const warn = wkd !== null && wkd < 0 && -wkd > S.profile.weight * 0.01 ? `<div class="note">Son bir haftada ${-wkd} kg verdin; bu hızlı olabilir (haftada vücut ağırlığının ~%1'i bir üst sınır olarak kabul edilir). Yorgunluk veya baş dönmesi varsa kalorini artır ve bir uzmana danış.</div>` : "";
    wBlock = `<div class="macros"><div><b>${first.w} kg</b>İlk kayıt</div><div><b>${last.w} kg</b>Son kayıt</div><div><b style="color:${diff > 0 ? "var(--c)" : "var(--g)"}">${diff > 0 ? "+" : ""}${diff} kg</b>Toplam</div></div>
    ${wkd !== null ? `<div class="mu" style="margin-top:8px;text-align:center">Son 7 gün: ${wkd > 0 ? "+" : ""}${wkd} kg</div>` : ""}
    <div style="margin-top:10px">${weightChart(pts.slice(-30))}</div>${warn}`;
  }
  // Son 7 gün özeti (bugün dahil)
  const rows = [];
  for (let i = 0; i < 7; i++) { const n = new Date(); n.setDate(n.getDate() - i); const d = S.days[dkey(n)]; if (d) rows.push(d); }
  const logged = rows.filter(d => Object.values(d.meals).some(m => m.length));
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const tot = logged.map(dayTotals);
  const sumBlock = logged.length ? `<div class="macros"><div><b>${logged.length}/7</b>Kayıt günü</div><div><b>${Math.round(avg(tot.map(t => t.kcal)))}</b>Ort. kcal</div><div><b>${Math.round(avg(tot.map(t => t.p)))} g</b>Ort. protein</div>
    <div><b>${Math.round(avg(rows.map(d => d.steps || 0)))}</b>Ort. adım</div><div><b>${(avg(rows.map(d => d.water || 0)) * 0.25).toFixed(1)} L</b>Ort. su</div><div><b>${Math.round(avg(tot.map(t => t.kcal)) / S.plan.kcal * 100)}%</b>Hedefe oran</div></div>
    <div class="mu" style="margin-top:8px">Ortalamalar sadece yemek kaydettiğin günler üzerinden hesaplanır (adım ve su: kayıt açılan tüm günler).</div>` : `<div class="mu" style="margin-top:8px">Son 7 günde yemek kaydı yok.</div>`;
  return `<div class="card"><b>📈 Kilo takibi</b>${wBlock}</div><div class="card"><b>📅 Son 7 gün</b>${sumBlock}</div>`;
}

// ---------- Profil ----------
function renderProfile() {
  const p = S.profile || { sex: "m", age: "", height: "", weight: "", activity: "1.375", goal: "lose" };
  const g = S.plan;
  $("#app").innerHTML = `<h1>Profil</h1>
  ${progressCard()}
  <div class="card">
    <div class="grid2"><div><label>Cinsiyet</label><select id="sex"><option value="m" ${p.sex === "m" ? "selected" : ""}>Erkek</option><option value="f" ${p.sex === "f" ? "selected" : ""}>Kadın</option></select></div>
    <div><label>Yaş</label><input id="age" type="number" value="${p.age}"></div>
    <div><label>Boy (cm)</label><input id="height" type="number" value="${p.height}"></div>
    <div><label>Kilo (kg)</label><input id="weight" type="number" step="0.1" value="${p.weight}"></div></div>
    <label>Aktivite</label><select id="activity">${[["1.2", "Hareketsiz (masa başı)"], ["1.375", "Hafif aktif (haftada 1-3 gün spor)"], ["1.55", "Orta aktif (haftada 3-5 gün)"], ["1.725", "Çok aktif"]].map(([v, l]) => `<option value="${v}" ${String(p.activity) === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label>Hedef</label><select id="goal">${[["lose", "Kilo vermek"], ["keep", "Kiloyu korumak"], ["gain", "Kilo almak"]].map(([v, l]) => `<option value="${v}" ${p.goal === v ? "selected" : ""}>${l}</option>`).join("")}</select>
    <button id="sv" style="width:100%;margin-top:14px">Planı oluştur</button>
  </div>
  ${g ? `<div class="card"><b>Günlük hedeflerin</b><div class="macros"><div><b>${g.kcal}</b>kcal</div><div><b>${g.protein} g</b>Protein</div><div><b>${g.carb} g</b>Karbonhidrat</div><div><b>${g.fat} g</b>Yağ</div><div><b>${g.water} L</b>Su</div><div><b>${g.bmi}</b>VKİ</div></div>
  <div class="mu" style="margin-top:10px">Bazal metabolizma ${g.bmr} kcal, günlük harcama ~${g.tdee} kcal.</div>
  <div class="note">Bu hesaplamalar genel tahmindir, tıbbi tavsiye değildir. Sağlık sorunun varsa diyetisyen/doktora danış.</div></div>` : ""}`;
  $("#sv").onclick = () => {
    const np = { sex: $("#sex").value, age: +$("#age").value, height: +$("#height").value, weight: +$("#weight").value, activity: $("#activity").value, goal: $("#goal").value };
    if (!np.age || !np.height || !np.weight) return toast("Tüm alanları doldur");
    S.profile = np; S.plan = { ...calcTargets(np), goal: np.goal }; save(); toast("Plan hazır"); tab = "today";
    document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("active", x.dataset.tab === "today")); render();
  };
}

render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
