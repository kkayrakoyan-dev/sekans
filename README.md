# Sekans · Dizi & Film Takip

Kişisel dizi/film takip uygulaması. Bölüm bölüm işaretle, toplam izleme süreni gör, kendi listelerini oluştur.
Veriler TMDB'den gelir; izleme kaydın tarayıcında ve (istersen) GitHub hesabındaki gizli bir Gist'te saklanır.

## Kurulum (bir kerelik)

1. **Siteyi aç:** Bu depoda *Settings → Pages → Source: GitHub Actions* seç. Birkaç dakika sonra site
   `https://<kullanıcı-adın>.github.io/<depo-adı>/` adresinde yayında olur.
2. **TMDB anahtarı:** themoviedb.org'da ücretsiz hesap aç → Ayarlar → API → kişisel kullanım için anahtar iste.
   Uygulamada *Ayarlar* sayfasına "API Okuma Erişim Jetonu"nu yapıştır.
3. **Senkron (telefon + bilgisayar):** GitHub → Settings → Developer settings → Personal access tokens (classic) →
   yalnızca **gist** yetkili, süresiz bir anahtar oluştur. Uygulamanın *Ayarlar* sayfasına yapıştır.
   Aynı anahtarı her cihazda bir kez girmen yeterli.
4. **Telefona uygulama gibi ekle:** Safari'de Paylaş → *Ana Ekrana Ekle* (Android Chrome'da ⋮ → *Ana ekrana ekle*).

Anahtarlar yalnızca senin tarayıcında saklanır; bu depoya hiçbir zaman yazılmaz.

## Geliştirme

```bash
npm install
npm run dev     # yerel sunucu
npm test        # birim testleri
npm run build   # dist/ klasörüne derler
```

Bu ürün TMDB API'sini kullanır ancak TMDB tarafından onaylanmamış veya desteklenmemiştir.
