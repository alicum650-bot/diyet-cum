# Diyetim (PWA)

Telefonda ve web'de çalışan kişisel kalori/diyet takip uygulaması. Derleme adımı yok; düz HTML/JS.

## Özellikler (v1)
- Profil (boy, kilo, yaş, aktivite, hedef) → günlük kalori + makro + su hedefi
- Yemek günlüğü: yazarak ("2 yumurta, 1 dilim ekmek"), fotoğrafla veya yapay zekâ tahminiyle
- Kalan kalori, makro çubukları, su takibi, günlük kilo
- Günlük profil kartı (PNG olarak indir)
- Elindeki ekipmana göre evde spor programı (dışarı yürüyemiyorsan iç mekân kardiyo ekler)

Veriler cihazda (localStorage) saklanır.

## Yayınlama (Vercel)
1. Klasörü GitHub'a yükle, Vercel'de içe aktar (Framework: Other, build yok).
2. Vercel > Settings > Environment Variables: `GEMINI_API_KEY`
3. Telefonda siteyi aç → Paylaş → "Ana Ekrana Ekle".

Yerelde denemek: `npx vercel dev` (API de çalışır) ya da `npx serve` (yapay zekâ tahmini hariç).

## Sonraki adımlar
Menü/tarif/alışveriş listesi, "buzdolabımdakiler", Supabase ile cihazlar arası senkron.
