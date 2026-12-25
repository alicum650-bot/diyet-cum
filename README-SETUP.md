# Diyetim – kişisel premium + bulut yedekleme güncellemesi

## Neler değişti?
- Premium görsel katman ve daha belirgin tipografi/kart düzeni.
- Supabase e-posta/şifre ile kişisel hesap açma ve giriş.
- Yerel `localStorage` kayıtları korunur.
- Oturum açıkken yeni değişiklikler kısa gecikmeyle buluta gönderilir.
- Diğer cihazda "Buluttan geri yükle" işlemi kullanıcı onayıyla yapılır.
- RLS politikaları kullanıcıların yalnızca kendi yedeklerine erişmesini sağlar.
- Profil yaş/boy/kilo girişlerine temel sınır doğrulaması eklendi.

## 1. Supabase kurulumu
1. Supabase'te yeni bir proje oluştur.
2. SQL Editor ekranında `supabase/schema.sql` dosyasının tamamını çalıştır.
3. Project Settings > API bölümünden Project URL ve `anon` / publishable key değerlerini al.
4. `config.js` dosyasındaki `SUPABASE_URL` ve `SUPABASE_ANON_KEY` alanlarını doldur.
5. `service_role` anahtarını hiçbir zaman `config.js` içine koyma.
6. Authentication > URL Configuration bölümüne yayın adresini ekle. E-posta doğrulaması açıksa doğrulama bağlantısının yönleneceği adresi de ayarla.

## 2. GitHub'a yükleme
Bu paketteki dosyaları mevcut depo kök dizinine kopyala ve aynı isimli dosyaların üzerine yaz:
- `app.js`
- `style.css`
- `index.html`
- `manifest.json`
- `sw.js`
- `config.js`
- `sync.js`
- `supabase/schema.sql`

`foods.js`, `menus.js`, `workouts.js`, `api/estimate.js` ve `icon.svg` korunur.

## 3. Kullanım
1. Uygulamayı açıp Profil > Bulut senkronizasyonu bölümüne gir.
2. Hesap oluştur veya giriş yap.
3. Bu cihazdaki ilk verileri "Bu cihazdan buluta gönder" ile aktar.
4. Diğer cihazda aynı hesapla giriş yap ve "Buluttan geri yükle" seçeneğini kullan.
5. Sonraki değişiklikler, oturum açık ve internet erişilebilir olduğunda otomatik yüklenir.

## Veri güvenliği ve sınırlar
- Bu sürüm bulut verisini JSONB biçiminde saklar; uçtan uca şifreleme sağlamaz.
- Supabase RLS, oturum açmış kullanıcının yalnızca kendi satırına erişmesini sınırlar.
- Tarayıcıdaki oturum belirteçleri localStorage'da tutulur. Ortak veya güvenilmeyen cihazlarda oturumu kapat.
- Buluttan geri yükleme mevcut cihaz verilerinin üzerine yazar. İşlem öncesi JSON yedeği indirmen önerilir.
- Senkronizasyon iki yönlüdür ve güvenli koşullarla sınırlıdır: bu cihazda bulut kaydından sonra değişiklik yoksa, uygulama açıkken yaklaşık 20 saniyede bir (ve sekmeye dönünce) buluttaki yeni veriyi otomatik indirir. Kullanıcı bir alana yazı yazıyorsa indirme ertelenir.
- Hem bu cihazda hem bulutta değişiklik varsa otomatik üzerine yazılmaz; ekranda uyarı çıkar ve Profil → Bulut bölümünden "Buluttaki sürümü kullan" veya "Bu cihazdakini koru" seçilir.
- `/api/estimate` yalnızca kendi sitenden gelen isteği kabul eder ve IP başına 10 dakikada 30 istekle sınırlıdır. Ek alan adı gerekirse Vercel'de `ALLOWED_ORIGINS` ortam değişkenine virgülle yaz.
- E-posta doğrulama ve şifre sıfırlama akışları Supabase panelindeki Auth ayarlarına bağlıdır. Bu sürümde şifre sıfırlama ekranı eklenmedi.
- Yayına almadan önce iki ayrı tarayıcı/cihazda hesap, RLS, yükleme, geri yükleme ve çevrimdışı kullanım testleri yapılmalıdır.

## Testler

Veri bütünlüğü testleri (besin/menü/antrenman verisi): proje klasöründe `node --test` çalıştırın (Node 20+).

## Ortak istek sınırı (isteğe bağlı)

`api/estimate.js` varsayılan olarak her sunucu örneğinde ayrı sayaç tutar. Tüm örnekler için ortak sınır istersen Upstash Redis (ücretsiz katman yeterli) oluşturup Vercel ortam değişkenlerine `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` ekle. Ayarlı değilse veya Redis'e ulaşılamazsa uygulama bellek içi sınırla çalışmaya devam eder.
