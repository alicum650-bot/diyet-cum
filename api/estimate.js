// Vercel serverless fonksiyonu: yemek metni veya fotoğrafından Gemini ile kalori/makro tahmini.
// Vercel > Settings > Environment Variables: GEMINI_API_KEY (zorunlu), GEMINI_MODEL (isteğe bağlı)
const API = "https://generativelanguage.googleapis.com/v1beta/models/";

// Model adı değişirse sıradaki denenir. GEMINI_MODEL tanımlıysa önce o denenir.
const models = () => [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-2.5-flash", "gemini-2.0-flash"]
  .filter(Boolean).filter((m, i, a) => a.indexOf(m) === i);

async function callModel(model, key, body) {
  const r = await fetch(`${API}${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body,
    signal: AbortSignal.timeout(15000)
  });
  const data = await r.json().catch(() => ({}));
  const raw = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
  const block = data?.promptFeedback?.blockReason ? "engellendi: " + data.promptFeedback.blockReason : "";
  return { raw, status: r.status, msg: data?.error?.message || block || (raw ? "" : "boş yanıt") };
}

function parseJson(raw) {
  const t = raw.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(t); } catch { const m = t.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST gerekli" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY tanımlı değil (ekledikten sonra yeniden dağıtmalısın)" });

  const { text, image, mime } = req.body || {};
  if (!text && !image) return res.status(400).json({ error: "text veya image gerekli" });
  if (image && String(image).length > 6_000_000) return res.status(413).json({ error: "Fotoğraf çok büyük" });

  const prompt =
    "Sen bir beslenme asistanısın. Kullanıcının yediği yemeği analiz et ve her bir besin kalemi için yaklaşık porsiyon, kalori (kcal), protein, karbonhidrat ve yağ (gram) tahmin et. " +
    "Türk mutfağını dikkate al. Sadece JSON döndür: " +
    '{"items":[{"name":"","desc":"porsiyon açıklaması","kcal":0,"p":0,"c":0,"f":0}]}. ' +
    (text ? "Yemek: " + String(text).slice(0, 500) : "Fotoğraftaki yemeği analiz et.");

  const parts = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: mime || "image/jpeg", data: image } });
  const body = JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } });

  const errors = [];
  try {
    for (const model of models()) {
      let out;
      try { out = await callModel(model, key, body); } catch (e) { out = { raw: "", status: 0, msg: e.name === "TimeoutError" ? "zaman aşımı" : String(e.message || e) }; }
      if (out.raw) {
        const parsed = parseJson(out.raw);
        if (parsed && Array.isArray(parsed.items)) {
          const items = parsed.items.map(i => ({
            name: String(i.name || "Yemek").slice(0, 100),
            desc: String(i.desc || "").slice(0, 100),
            kcal: Math.round(Number(i.kcal) || 0),
            p: +(Number(i.p) || 0).toFixed(1),
            c: +(Number(i.c) || 0).toFixed(1),
            f: +(Number(i.f) || 0).toFixed(1),
            ai: true
          }));
          return res.status(200).json({ items, model });
        }
        out.msg = "yanıt JSON formatında değil";
      }
      errors.push(`${model}: ${out.status || "?"} ${out.msg}`);
      // Anahtar geçersiz/yetkisizse diğer modelleri denemenin anlamı yok
      if ([401, 403].includes(out.status) || /API key/i.test(out.msg)) break;
    }
    return res.status(502).json({ error: "Gemini yanıt vermedi", detail: errors.join(" | ").slice(0, 400) });
  } catch (e) {
    return res.status(500).json({ error: "Tahmin yapılamadı", detail: String(e).slice(0, 300) });
  }
}
