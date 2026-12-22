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
- Otomatik aktarım tek yönlüdür (cihazdan buluta). Diğer cihazdan indirme bilinçli ve manuel yapılır; böylece sessizce üzerine yazma riski azaltılır.
- E-posta doğrulama ve şifre sıfırlama akışları Supabase panelindeki Auth ayarlarına bağlıdır. Bu sürümde şifre sıfırlama ekranı eklenmedi.
- Yayına almadan önce iki ayrı tarayıcı/cihazda hesap, RLS, yükleme, geri yükleme ve çevrimdışı kullanım testleri yapılmalıdır.
