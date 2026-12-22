// Vercel serverless: yemek metni/fotoğrafından yaklaşık kalori ve makro tahmini.
// Environment: GEMINI_API_KEY (zorunlu), GEMINI_MODEL (isteğe bağlı).
const API = "https://generativelanguage.googleapis.com/v1beta/models/";

// Güncel, hafif model önceliği. GEMINI_MODEL verilirse ilk sırada denenir.
const models = () => [process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"]
  .filter(Boolean).filter((m, i, a) => a.indexOf(m) === i);

const makeBody = (model, parts) => JSON.stringify({
  contents: [{ parts }],
  generationConfig: {
    responseMimeType: "application/json",
    ...(/^gemini-3/.test(model) ? { thinkingConfig: { thinkingLevel: "low" } } : {})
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
  catch {
    const m = t.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { return JSON.parse(m[0]); } catch { return null; }
  }
}

const bounded = (value, max) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST gerekli" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY tanımlı değil" });

  const { text, image, mime } = req.body || {};
  const foodText = typeof text === "string" ? text.trim() : "";
  const imageData = typeof image === "string" ? image : "";
  if (!foodText && !imageData) return res.status(400).json({ error: "text veya image gerekli" });
  if (foodText.length > 500) return res.status(413).json({ error: "Yemek açıklaması en fazla 500 karakter olabilir" });

  const parts = [];
  if (imageData) {
    const allowedMime = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedMime.includes(mime || "image/jpeg")) return res.status(400).json({ error: "Desteklenmeyen fotoğraf biçimi" });
    if (imageData.length > 6_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageData)) {
      return res.status(413).json({ error: "Fotoğraf verisi geçersiz veya çok büyük" });
    }
  }

  const prompt =
    "Sen bir beslenme tahmin asistanısın. Kullanıcının verdiği yemek açıklamasını veya fotoğrafını analiz et. " +
    "Her besin kalemi için yaklaşık porsiyon, kalori (kcal), protein, karbonhidrat ve yağ (gram) tahmin et. " +
    "Türk mutfağını dikkate al. Porsiyon belirsizse makul bir porsiyon varsay ve açıklamada belirt. " +
    "Tıbbi öneri verme. En fazla 20 kalem döndür. Sadece şu şemada JSON döndür: " +
    '{"items":[{"name":"","desc":"porsiyon açıklaması","kcal":0,"p":0,"c":0,"f":0}]}. ' +
    (foodText ? "Yemek: " + foodText : "Fotoğraftaki yemeği analiz et.");

  parts.push({ text: prompt });
  if (imageData) parts.push({ inline_data: { mime_type: mime || "image/jpeg", data: imageData } });

  const errors = [];
  try {
    for (const model of models()) {
      let out;
      try { out = await callModel(model, key, parts); }
      catch (e) { out = { raw: "", status: 0, msg: e.name === "TimeoutError" ? "zaman aşımı" : String(e.message || e) }; }

      if (out.raw) {
        const parsed = parseJson(out.raw);
        if (parsed && Array.isArray(parsed.items)) {
          const items = parsed.items.slice(0, 20).filter(i => i && typeof i === "object").map(i => ({
            name: String(i.name || "Yemek").slice(0, 100),
            desc: String(i.desc || "").slice(0, 120),
            kcal: Math.round(bounded(i.kcal, 5000)),
            p: +bounded(i.p, 500).toFixed(1),
            c: +bounded(i.c, 1000).toFixed(1),
            f: +bounded(i.f, 500).toFixed(1),
            ai: true
          }));
          if (items.length) return res.status(200).json({ items, model });
        }
        out.msg = "yanıt beklenen JSON biçiminde değil";
      }
      errors.push(`${model}: ${out.status || "?"} ${out.msg}`);
      if ([401, 403].includes(out.status) || /API key/i.test(out.msg)) break;
    }
    return res.status(502).json({ error: "Yapay zekâ tahmini alınamadı", detail: errors.join(" | ").slice(0, 400) });
  } catch (e) {
    return res.status(500).json({ error: "Tahmin yapılamadı", detail: String(e).slice(0, 300) });
  }
}
