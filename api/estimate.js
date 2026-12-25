// Vercel serverless function: estimates meal calories/macros with Gemini.
// Required Vercel environment variable: GEMINI_API_KEY
// Optional: GEMINI_MODEL (a model ID enabled for this Google API project)
const API = "https://generativelanguage.googleapis.com/v1beta/models/";

// Use current, generally available lightweight multimodal models as fallbacks.
const models = () => [process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.5-flash-lite"]
  .filter(Boolean).filter((m, i, a) => a.indexOf(m) === i);

const makeBody = (model, parts) => JSON.stringify({
  contents: [{ parts }],
  generationConfig: {
    responseMimeType: "application/json",
    ...( /^gemini-3/.test(model) ? { thinkingConfig: { thinkingLevel: "low" } } : {} )
  }
});

async function callModel(model, key, parts) {
  const r = await fetch(`${API}${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: makeBody(model, parts),
    signal: AbortSignal.timeout(25000)
  });
  const data = await r.json().catch(() => ({}));
  const raw = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
  const block = data?.promptFeedback?.blockReason ? `engellendi: ${data.promptFeedback.blockReason}` : "";
  return { raw, status: r.status, msg: data?.error?.message || block || (raw ? "" : "boş yanıt") };
}

function parseJson(raw) {
  const t = raw.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(t); }
  catch { const m = t.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; }
}

function cleanItems(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) return null;
  const out = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const n = Number(item.kcal), p = Number(item.p), c = Number(item.c), f = Number(item.f);
    // Reject malformed or implausibly large model output rather than silently saving it.
    if (![n, p, c, f].every(Number.isFinite) || n < 0 || n > 5000 || p < 0 || p > 500 || c < 0 || c > 500 || f < 0 || f > 500) continue;
    out.push({
      name: String(item.name || "Yemek").slice(0, 100),
      desc: String(item.desc || "").slice(0, 100),
      kcal: Math.round(n), p: +p.toFixed(1), c: +c.toFixed(1), f: +f.toFixed(1), ai: true
    });
  }
  return out.length ? out : null;
}

// Kötüye kullanım koruması: yalnızca kendi sitenden gelen istekler (Origin/Referer) ve IP başına sınırlı sayıda istek.
// ALLOWED_ORIGINS (isteğe bağlı): virgülle ayrılmış ek alan adları, ör. "diyet.example.com". Hız sınırı varsayılan olarak sıcak sunucu örneği başına geçerlidir; UPSTASH_REDIS_REST_URL ve UPSTASH_REDIS_REST_TOKEN tanımlanırsa tüm örnekler için ortak sayaç kullanılır.
const hits = new Map();
const RATE_MAX = 30, RATE_WINDOW = 10 * 60 * 1000;
export const ipOf = req => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
const hostOf = v => { try { return new URL(String(v)).host.toLowerCase(); } catch { return ""; } };
export function guard(req) {
  const allowed = new Set([String(req.headers.host || "").toLowerCase(), ...String(process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim().toLowerCase().replace(/^https?:\/\//, "")).filter(Boolean)]);
  const src = hostOf(req.headers.origin) || hostOf(req.headers.referer);
  if (!src || !allowed.has(src)) return { status: 403, error: "Bu istek kaynağına izin verilmiyor" };
  const site = req.headers["sec-fetch-site"];
  if (site && !["same-origin", "same-site"].includes(site)) return { status: 403, error: "Bu istek kaynağına izin verilmiyor" };
  const ip = ipOf(req);
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW);
  if (list.length >= RATE_MAX) return { status: 429, error: "Çok fazla istek; birkaç dakika sonra tekrar dene" };
  list.push(now); hits.set(ip, list);
  if (hits.size > 500) for (const [k, v] of hits) if (!v.some(t => now - t < RATE_WINDOW)) hits.delete(k);
  return null;
}

// Ortak (Redis) sayaç: Upstash REST; ayarlı değilse veya ulaşılamazsa bellek içi sınır yeterli sayılır
export async function sharedLimit(ip, env = process.env, fetchFn = fetch) {
  const url = env.UPSTASH_REDIS_REST_URL, token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const key = `diyetim:rl:${ip}`;
    const r = await fetchFn(`${url.replace(/\/$/, "")}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify([["INCR", key], ["EXPIRE", key, String(RATE_WINDOW / 1000), "NX"]]) });
    if (!r.ok) return null;
    const out = await r.json(), n = Number(out?.[0]?.result);
    if (n > RATE_MAX) return { status: 429, error: "Çok fazla istek; birkaç dakika sonra tekrar dene" };
  } catch {}
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST gerekli" });
  const blocked = guard(req) || await sharedLimit(ipOf(req));
  if (blocked) return res.status(blocked.status).json({ error: blocked.error });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY tanımlı değil" });

  const body = req.body || {};
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const image = typeof body.image === "string" ? body.image : "";
  const mime = typeof body.mime === "string" ? body.mime.toLowerCase() : "image/jpeg";
  if (!text && !image) return res.status(400).json({ error: "text veya image gerekli" });
  if (text.length > 500) return res.status(400).json({ error: "Yemek açıklaması çok uzun (en fazla 500 karakter)" });
  if (image) {
    if (!/^image\/(jpeg|png|webp)$/.test(mime)) return res.status(400).json({ error: "Yalnızca JPEG, PNG veya WebP fotoğraf kabul edilir" });
    if (image.length > 3_800_000) return res.status(413).json({ error: "Fotoğraf çok büyük; daha küçük bir fotoğraf dene" });
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image)) return res.status(400).json({ error: "Fotoğraf verisi geçersiz" });
  }

  const prompt =
    "Sen bir beslenme asistanısın. Kullanıcının yediği yemeği analiz et ve her besin kalemi için yaklaşık porsiyon, kalori (kcal), protein, karbonhidrat ve yağ (gram) tahmin et. Türk mutfağını dikkate al. Porsiyon belirsizse makul bir porsiyon varsay ve açıklamada belirt. Sadece JSON döndür: " +
    '{"items":[{"name":"","desc":"porsiyon açıklaması","kcal":0,"p":0,"c":0,"f":0}]}. ' +
    (text ? `Yemek: ${text}` : "Fotoğraftaki yemeği analiz et.");
  const parts = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: mime, data: image } });

  const errors = [];
  try {
    for (const model of models()) {
      let out;
      try { out = await callModel(model, key, parts); }
      catch (e) { out = { raw: "", status: 0, msg: e.name === "TimeoutError" ? "zaman aşımı" : String(e.message || e) }; }
      if (out.raw) {
        const parsed = parseJson(out.raw);
        const items = cleanItems(parsed?.items);
        if (items) return res.status(200).json({ items, model });
        out.msg = "yanıt geçerli besin verisi içermiyor";
      }
      errors.push(`${model}: ${out.status || "?"} ${out.msg}`);
      if ([401, 403].includes(out.status) || /API key/i.test(out.msg)) break;
    }
    return res.status(502).json({ error: "Gemini yanıt vermedi", detail: errors.join(" | ").slice(0, 400) });
  } catch (e) {
    return res.status(500).json({ error: "Tahmin yapılamadı", detail: String(e).slice(0, 300) });
  }
}
