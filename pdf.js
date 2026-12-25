// Rapor PDF'i: sayfalar tarayıcıda canvas ile çizilir (Türkçe karakterler sistem yazı tipiyle sorunsuz),
// JPEG olarak küçük bir PDF yazıcısıyla paketlenir. Harici kütüphane yok. A4, dikey.
import { fmtCmp } from "./report.js";
import { bmi as calcBmi } from "./body.js";

const W = 1240, H = 1754, M = 60, INK = "#242b29", MUTED = "#5a665f", BRAND = "#244b3d", SAGE = "#b6c7a8", SAND = "#d9a66f", LINE = "#e1dccd", SOFT = "#f4f1e8";
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const nf = (v, d = 0) => v == null ? "—" : (+v.toFixed(d)).toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
const dl = k => { const [y, m, d] = k.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }); };

function page() {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.textBaseline = "alphabetic";
  return { c, x };
}
const T = (x, s, px, y, { w = "", al = "left", col = INK, xx = M } = {}) => { x.font = `${w} ${px}px ${FONT}`.trim(); x.fillStyle = col; x.textAlign = al; x.fillText(s, xx, y); };
function wrap(x, s, px, y, maxW, lh, opt = {}) {
  x.font = `${opt.w || ""} ${px}px ${FONT}`.trim(); const words = s.split(" "); let line = "";
  for (const w of words) { const t = line ? line + " " + w : w; if (x.measureText(t).width > maxW && line) { T(x, line, px, y, opt); y += lh; line = w; } else line = t; }
  if (line) { T(x, line, px, y, opt); y += lh; } return y;
}
const rr = (x, px, py, w, h, r, fill, stroke) => { x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, r) : x.rect(px, py, w, h); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
const section = (x, title, y) => { T(x, title, 34, y, { w: "bold", col: BRAND }); x.fillStyle = LINE; x.fillRect(M, y + 14, W - 2 * M, 2); return y + 52; };

function tile(x, px, py, w, h, label, value, sub) {
  rr(x, px, py, w, h, 22, SOFT, LINE);
  T(x, label, 24, py + 36, { col: MUTED, xx: px + 22 }); T(x, value, 42, py + 84, { w: "bold", xx: px + 22 });
  if (sub) T(x, sub, 22, py + 114, { col: MUTED, xx: px + 22 });
}
function bars(x, rows, px, py, w, h, { goal, color = BRAND, fmt = v => nf(v) } = {}) {
  const vals = rows.map(r => r.v || 0), top = Math.max(goal || 0, ...vals, ...rows.map(r => r.tg || 0), 1) * 1.12, Y = v => py + h - v / top * h, bw = w / rows.length, gap = Math.min(6, bw * .2);
  x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py + h); x.lineTo(px + w, py + h); x.stroke();
  rows.forEach((r, i) => { if (!r.v) return; x.fillStyle = goal && r.v > goal * 1.1 && r.tg == null ? SAND : (r.over ? SAND : color); x.fillRect(px + i * bw + gap / 2, Y(r.v), Math.max(2, bw - gap), py + h - Y(r.v)); });
  if (rows.some(r => r.tg)) { x.strokeStyle = INK; x.lineWidth = 3; rows.forEach((r, i) => { if (!r.tg) return; x.beginPath(); x.moveTo(px + i * bw, Y(r.tg)); x.lineTo(px + (i + 1) * bw, Y(r.tg)); x.stroke(); }); }
  else if (goal) { x.setLineDash([10, 8]); x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(px, Y(goal)); x.lineTo(px + w, Y(goal)); x.stroke(); x.setLineDash([]); }
  T(x, "0", 20, py + h + 26, { col: MUTED, xx: px - 8, al: "right" }); T(x, fmt(top / 1.12), 20, py + 20, { col: MUTED, xx: px - 8, al: "right" });
  T(x, rows[0].label, 20, py + h + 30, { col: MUTED, xx: px }); T(x, rows[rows.length - 1].label, 20, py + h + 30, { col: MUTED, xx: px + w, al: "right" });
}
function line(x, pts, px, py, w, h) {
  const ys = pts.map(p => p.w), lo = Math.floor(Math.min(...ys) - .5), hi = Math.ceil(Math.max(...ys) + .5), t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const X = t => px + (t1 === t0 ? w / 2 : (t - t0) / (t1 - t0) * w), Y = v => py + h - (v - lo) / (hi - lo) * h;
  x.strokeStyle = LINE; x.lineWidth = 2; [lo, (lo + hi) / 2, hi].forEach(v => { x.beginPath(); x.moveTo(px, Y(v)); x.lineTo(px + w, Y(v)); x.stroke(); T(x, nf(v, 1), 20, Y(v) + 7, { col: MUTED, xx: px - 8, al: "right" }); });
  x.strokeStyle = BRAND; x.lineWidth = 4; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(p.t), Y(p.w)) : x.moveTo(X(p.t), Y(p.w))); x.stroke();
  x.fillStyle = BRAND; pts.forEach(p => { x.beginPath(); x.arc(X(p.t), Y(p.w), 6, 0, 7); x.fill(); });
  T(x, pts[0].label, 20, py + h + 30, { col: MUTED, xx: px }); T(x, pts[pts.length - 1].label, 20, py + h + 30, { col: MUTED, xx: px + w, al: "right" });
}

export function renderReportPages(r, profile) {
  const total = r.body && r.body.any ? 3 : 2;
  const c = r.cur, cm = r.cmp || {}, wk = r.mode === "week", pn = wk ? "geçen hafta" : "geçen ay", out = [];
  const cmpS = (k, d = 0, u = "") => cm[k] ? `${pn}: ${fmtCmp(cm[k], d, u)}` : "";
  // ---- Sayfa 1
  let { c: c1, x } = page();
  x.fillStyle = BRAND; x.fillRect(0, 0, W, 170);
  T(x, "Diyetim", 64, 90, { w: "bold", col: "#fff" }); T(x, `${wk ? "Haftalık" : "Aylık"} gelişim raporu · ${r.range.label}`, 32, 138, { col: "#e3ebdc" });
  if (r.range.partial) T(x, `Dönem devam ediyor (${r.range.keys.length}/${r.range.periodDays} gün)`, 24, 138, { col: "#e3ebdc", al: "right", xx: W - M });
  const tw = (W - 2 * M - 40) / 3;
  const tiles = [["Ort. kalori", c.logged ? nf(c.avg.kcal) + " kcal" : "—", cmpS("kcal", 0, " kcal")], ["Ort. protein", c.logged ? nf(c.avg.p) + " g" : "—", cmpS("p", 0, " g")], ["Kalori hedefi", c.hit.of ? `${c.hit.days}/${c.hit.of} gün` : "—", "hedefin %80–110'u"],
    ["Ort. karbonhidrat", c.logged ? nf(c.avg.c) + " g" : "—", cmpS("c", 0, " g")], ["Ort. yağ", c.logged ? nf(c.avg.f) + " g" : "—", cmpS("f", 0, " g")], ["Yemek kaydı", `${c.logged}/${c.elapsed} gün`, "kayıtsız günler hesaba katılmadı"]];
  tiles.forEach((t, i) => tile(x, M + (i % 3) * (tw + 20), 210 + Math.floor(i / 3) * 150, tw, 130, ...t));
  let y = section(x, "Günlük kalori", 560);
  if (c.logged) { bars(x, c.daily.map(d => ({ v: d.kcal || 0, tg: d.tg, over: d.kcal && d.kcal > d.tg * 1.1, label: dl(d.k) })), M + 60, y, W - 2 * M - 70, 300); y += 360; T(x, "Çubuk: günlük kalori (hedefi %110'dan fazla aşan günler kum rengi), çizgi: günün hedefi.", 22, y, { col: MUTED }); y += 60; }
  else { T(x, "Bu dönemde yemek kaydı yok; kalori grafiği üretilemedi.", 26, y + 20, { col: MUTED }); y += 80; }
  y = section(x, "Makro dağılımı (kalori payı)", y + 10);
  if (c.logged) {
    const p = c.avg.p * 4, cc = c.avg.c * 4, f = c.avg.f * 9, t = p + cc + f; let px = M;
    [["Protein", p, BRAND, c.avg.p], ["Karbonhidrat", cc, SAND, c.avg.c], ["Yağ", f, "#bf6f55", c.avg.f]].forEach(([n, v, col, g], i) => { const w = v / t * (W - 2 * M); x.fillStyle = col; x.fillRect(px, y, w, 40); px += w; T(x, `${n} %${Math.round(v / t * 100)} · ${nf(g)} g`, 26, y + 90, { xx: M + i * 400, col: INK }); x.fillStyle = col; x.fillRect(M + i * 400 - 0, y + 100, 120, 6); });
    y += 140;
  } else { T(x, "Yemek kaydı olmadığı için hesaplanamadı.", 26, y + 20, { col: MUTED }); y += 60; }
  y = section(x, "Kilo değişimi", y + 20);
  const wp = c.weight.points.map(p => ({ t: Date.parse(p.k + "T00:00:00Z"), w: p.w, label: dl(p.k) }));
  if (wp.length >= 2) { line(x, wp, M + 60, y, W - 2 * M - 70, 220); y += 280; T(x, `${nf(c.weight.first.w, 1)} kg (${dl(c.weight.first.k)}) → ${nf(c.weight.last.w, 1)} kg (${dl(c.weight.last.k)}) · fark ${c.weight.change > 0 ? "+" : ""}${nf(c.weight.change, 1)} kg · ${c.weight.count} ölçüm`, 26, y, { w: "bold" }); }
  else T(x, wp.length === 1 ? "Bu dönemde yalnızca 1 kilo kaydı var; değişim hesaplanamadı." : "Bu dönemde kilo kaydı yok.", 26, y + 20, { col: MUTED });
  T(x, `Diyetim · Sayfa 1/${total}`, 20, H - 40, { col: MUTED, al: "center", xx: W / 2 });
  out.push(c1);
  // ---- Sayfa 2
  ({ c: c1, x } = page()); out.push(c1); y = 80;
  T(x, "Diyetim", 44, y, { w: "bold", col: BRAND }); T(x, `${wk ? "Haftalık" : "Aylık"} rapor · ${r.range.label}`, 26, y, { col: MUTED, al: "right", xx: W - M }); y += 40;
  y = section(x, "Su", y + 20);
  if (c.water.recorded) { T(x, `Günlük ortalama ${nf(c.water.avg, 1)} L · hedefe ulaşılan gün ${c.water.goalDays}/${c.water.recorded} (hedef ${nf(c.water.goal, 1)} L)${cm.water ? " · " + pn + ": " + fmtCmp(cm.water, 1, " L") : ""}`, 24, y); y += 30;
    bars(x, c.daily.map(d => ({ v: d.water || 0, label: dl(d.k) })), M + 60, y, W - 2 * M - 70, 220, { goal: c.water.goal, color: SAGE, fmt: v => nf(v, 1) }); y += 290; }
  else { T(x, "Bu dönemde su kaydı yok.", 26, y + 10, { col: MUTED }); y += 60; }
  y = section(x, "Spor ve aktivite", y + 10);
  T(x, `Egzersiz yapılan gün: ${c.workout.days}${cm.workoutShare ? " (" + pn + " oranı: " + fmtCmp({ ...cm.workoutShare, pct: null }, 0, " puan") + ")" : ""}`, 26, y); y += 40;
  T(x, c.workout.minutesDays ? `Toplam süre: ${c.workout.minutes} dk${c.workout.minutesDays < c.workout.days ? ` (yalnızca süre girilen ${c.workout.minutesDays} gün)` : ""}` : (c.workout.days ? "Toplam süre: süre girilmediği için hesaplanamadı" : "Toplam süre: egzersiz kaydı yok"), 26, y); y += 40;
  T(x, `Ortalama adım: ${c.steps.recorded ? nf(c.steps.avg) : "kayıt yok"}${cm.steps ? " · " + pn + ": " + fmtCmp(cm.steps, 0) : ""}`, 26, y); y += 50;
  if (c.topEx.length) y = wrap(x, "En sık kaydedilen hareketler: " + c.topEx.map(e => `${e.name} (${e.count})`).join(", "), 24, y, W - 2 * M, 34, { col: MUTED }) + 6;
  if (!wk && c.weeks.length > 1) y = wrap(x, "Haftalık spor günü: " + c.weeks.map(w => `${w.label}: ${w.workoutDays}`).join(" · "), 22, y, W - 2 * M, 32, { col: MUTED }) + 6;
  y = section(x, "Öğün düzeni (kayıtlı günlerin payı)", y + 10);
  if (c.logged) [["kahvalti", "Kahvaltı"], ["ogle", "Öğle"], ["aksam", "Akşam"], ["ara", "Ara öğün"]].forEach(([id, n]) => { const pc = Math.round(c.meals[id] / c.logged * 100); T(x, n, 26, y); rr(x, 260, y - 22, 700, 24, 12, SOFT); rr(x, 260, y - 22, Math.max(6, 700 * pc / 100), 24, 12, BRAND); T(x, `%${pc}`, 26, y, { w: "bold", xx: 990 }); y += 46; });
  else { T(x, "Yemek kaydı yok.", 26, y, { col: MUTED }); y += 50; }
  y = section(x, "Gelişim yorumları", y + 20);
  if (r.comments.length) r.comments.forEach(cm2 => { T(x, "•", 26, y); y = wrap(x, cm2, 26, y, W - 2 * M - 40, 38, { xx: M + 30 }) + 10; });
  else { T(x, "Yorum üretmek için yeterli veri yok.", 26, y, { col: MUTED }); y += 50; }
  y += 10; r.notes.forEach(n => { y = wrap(x, n, 22, y, W - 2 * M, 32, { col: MUTED }); });
  T(x, "Bu rapor yalnızca girdiğin kayıtlardan hesaplanmıştır; genel bilgidir, tıbbi tavsiye değildir.", 20, H - 76, { col: MUTED, al: "center", xx: W / 2 });
  T(x, `Diyetim · Sayfa 2/${total}`, 20, H - 40, { col: MUTED, al: "center", xx: W / 2 });
  if (total === 3) out.push(bodyPage(r, profile, total));
  return out;
}

// ---- Sayfa 3: vücut ölçüleri (yalnızca dönemde gerçek kayıt varsa). Değişimler iyi/kötü diye yorumlanmaz.
function bodyPage(r, profile, total) {
  const { c, x } = page(), wk = r.mode === "week", b = r.body, bp = r.bodyPrev, f = b.fields;
  let y = 80;
  T(x, "Diyetim", 44, y, { w: "bold", col: BRAND }); T(x, `${wk ? "Haftalık" : "Aylık"} rapor · ${r.range.label}`, 26, y, { col: MUTED, al: "right", xx: W - M }); y += 40;
  y = section(x, "Vücut ölçüleri", y + 20);
  T(x, `Dönemde ölçüm yapılan gün: ${b.days}`, 24, y - 6, { col: MUTED }); y += 30;
  const cols = [M, 330, 520, 710, 920], head = wk ? ["Ölçü", "İlk", "Son", "Değişim", "Ölçüm sayısı"] : ["Ölçü", "İlk", "Son", "Değişim", "Önceki dönem değişimi"];
  rr(x, M, y - 30, W - 2 * M, 46, 12, SOFT);
  head.forEach((h, i) => T(x, h, 20, y, { w: "bold", col: BRAND, xx: cols[i] }));
  y += 44;
  const ids = Object.keys(f);
  ids.forEach(id => {
    const q = f[id], pv = bp && bp.fields[id];
    T(x, q.label, 24, y, { xx: cols[0] });
    T(x, `${nf(q.first.v, 1)} ${q.unit} · ${dl(q.first.k)}`.replace(" · ", "\u00A0"), 20, y, { xx: cols[1] });
    T(x, `${nf(q.last.v, 1)} ${q.unit} · ${dl(q.last.k)}`.replace(" · ", "\u00A0"), 20, y, { xx: cols[2] });
    T(x, q.change == null ? "tek ölçüm" : `${q.change > 0 ? "+" : q.change < 0 ? "−" : ""}${nf(Math.abs(q.change), 1)} ${q.unit}`, 24, y, { w: "bold", xx: cols[3] });
    T(x, wk ? String(q.count) : (pv && pv.change != null ? `${pv.change > 0 ? "+" : pv.change < 0 ? "−" : ""}${nf(Math.abs(pv.change), 1)} ${pv.unit}` : "veri yok"), 22, y, { col: MUTED, xx: cols[4] });
    x.fillStyle = LINE; x.fillRect(M, y + 14, W - 2 * M, 1); y += 46;
  });
  y += 10;
  const ch = (id, title) => {
    y = section(x, title, y + 10); const q = f[id];
    if (q && q.pts.length >= 2) { line(x, q.pts.map(p => ({ t: Date.parse(p.k + "T00:00:00Z"), w: p.v, label: dl(p.k) })), M + 60, y, W - 2 * M - 70, 170); y += 230; }
    else { T(x, q ? "Grafik için bu dönemde en az iki ölçüm gerekir." : "Bu dönemde bu ölçü için kayıt yok.", 24, y + 10, { col: MUTED }); y += 60; }
  };
  ch("weight", "Kilo grafiği (kg)"); ch("waist", "Bel çevresi grafiği (cm)"); ch("belly", "Karın çevresi grafiği (cm)");
  y = section(x, "Beden kitle indeksi (BKİ)", y + 10);
  const p = profile || {}, bm = f.weight ? calcBmi(f.weight.last.v, p.height, p.age) : { ok: false, reason: "missing" };
  if (bm.ok) y = wrap(x, `BKİ ${nf(bm.value, 1)} (son kilo ${nf(bm.weight, 1)} kg, profildeki boy ${bm.height} cm). BKİ tek başına bir sağlık değerlendirmesi değildir; yetişkinler için genel bir göstergedir.`, 24, y + 10, W - 2 * M, 34);
  else T(x, bm.reason === "adult" ? "BKİ yalnızca yetişkinler için hesaplanır." : "BKİ için dönemde kilo kaydı ve profilde boy bilgisi gerekir.", 24, y + 10, { col: MUTED });
  T(x, "Bu rapor yalnızca girdiğin kayıtlardan hesaplanmıştır; genel bilgidir, tıbbi tavsiye değildir.", 20, H - 76, { col: MUTED, al: "center", xx: W / 2 });
  T(x, `Diyetim · Sayfa 3/${total}`, 20, H - 40, { col: MUTED, al: "center", xx: W / 2 });
  return c;
}

// ---- Küçük PDF yazıcısı: her sayfa tam boy JPEG (A4 = 595.28 x 841.89 pt)
export function makePDF(jpegs, w = W, h = H) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = b => { const u = typeof b === "string" ? enc.encode(b) : b; parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); push(body); push("\nendobj\n"); };
  const n = jpegs.length, PW = 595.28, PH = 841.89;
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  jpegs.forEach((jpg, i) => {
    const p = 3 + i * 3, content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`);
    obj(p + 1, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    offs[p + 2] = len; push(`${p + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push("\nendstream\nendobj\n");
  });
  const total = 3 + n * 3, xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, "0") + " 00000 n \n");
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

export function downloadReportPDF(report, profile) {
  const jpegs = renderReportPages(report, profile).map(c => { const b = atob(c.toDataURL("image/jpeg", 0.9).split(",")[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; });
  const blob = new Blob([makePDF(jpegs)], { type: "application/pdf" }), url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = `diyetim-${report.mode === "week" ? "haftalik" : "aylik"}-rapor-${report.range.start}.pdf`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
