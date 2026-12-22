# Diyetim – kişisel beslenme ve antrenman takibi

Diyetim; günlük beslenme, su, adım, kilo, menü, alışveriş, egzersiz ve ilerleme takibi sunan kurulum gerektirmeyen bir PWA'dır.

## Özellikler
- Profil bilgilerine göre yaklaşık enerji ve makro hedefleri
- Metin/fotoğraf üzerinden yapay zekâ destekli öğün tahmini (`/api/estimate`)
- Günlük yemek, su, adım ve kilo kayıtları
- Haftalık menü, tarif, alışveriş listesi ve buzdolabı modülleri
- Ekipmana göre ev antrenmanı
- İlerleme grafikleri ve JSON dosya yedekleme
- Yerel kayıt + isteğe bağlı Supabase bulut yedekleme
- Mobil uyumlu, yüklenebilir PWA

## Yayınlama
1. Depoyu GitHub'a yükle ve Vercel'de içe aktar (Framework: Other, build komutu yok).
2. Vercel Environment Variables bölümünde `GEMINI_API_KEY` tanımla (AI tahmini için).
3. Bulut senkronizasyonu istiyorsan `config.js` dosyasına Supabase Project URL ve anon/publishable key gir.
4. Supabase SQL Editor'de `supabase/schema.sql` dosyasını çalıştır.
5. Vercel dağıtımını yenile.

Ayrıntılı kurulum ve güvenlik notları: `README-SETUP.md`.

## Yerelde çalıştırma
`npx vercel dev` ile API dahil çalıştırılabilir. Sadece statik sunucu kullanılırsa `/api/estimate` çalışmaz.

## Veri notu
Yerel veriler tarayıcının localStorage alanında tutulur. Bulut özelliği Supabase Auth ve RLS korumalı tek kullanıcı yedeği kullanır. Buluttan geri yükleme cihazdaki verilerin üzerine yazar; işlemden önce JSON yedeği alınması önerilir. Bulut depolama uçtan uca şifreli değildir.
