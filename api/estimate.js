// Vercel serverless fonksiyonu: yemek metni veya fotoğrafından Gemini ile kalori/makro tahmini.
// GEMINI_API_KEY ortam değişkenini Vercel > Settings > Environment Variables'a ekle.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST gerekli" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY tanımlı değil" });

  const { text, image, mime } = req.body || {};
  if (!text && !image) return res.status(400).json({ error: "text veya image gerekli" });

  const prompt =
    "Sen bir beslenme asistanısın. Kullanıcının yediği yemeği analiz et ve her bir besin kalemi için yaklaşık porsiyon, kalori (kcal), protein, karbonhidrat ve yağ (gram) tahmin et. " +
    "Türk mutfağını dikkate al. Sadece JSON döndür: " +
    '{"items":[{"name":"","desc":"porsiyon açıklaması","kcal":0,"p":0,"c":0,"f":0}]}. ' +
    (text ? "Yemek: " + text : "Fotoğraftaki yemeği analiz et.");

  const parts = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: mime || "image/jpeg", data: image } });

  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + key,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
        })
      }
    );
    const data = await r.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return res.status(502).json({ error: "Gemini yanıt vermedi", detail: data?.error?.message });
    const parsed = JSON.parse(raw);
    const items = (parsed.items || []).map(i => ({
      name: String(i.name || "Yemek"),
      desc: String(i.desc || ""),
      kcal: Math.round(Number(i.kcal) || 0),
      p: +(Number(i.p) || 0).toFixed(1),
      c: +(Number(i.c) || 0).toFixed(1),
      f: +(Number(i.f) || 0).toFixed(1),
      ai: true
    }));
    return res.status(200).json({ items });
  } catch (e) {
    return res.status(500).json({ error: "Tahmin yapılamadı", detail: String(e) });
  }
}
