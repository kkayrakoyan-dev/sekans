# Sekans aktarıcısı (Cloudflare Worker)

TMDB internet sağlayıcında engelliyse, uygulama TMDB'ye bu küçük sunucu üzerinden bağlanır. Ücretsizdir.

1. https://dash.cloudflare.com/sign-up adresinden ücretsiz hesap aç.
2. Soldaki menüden **Workers & Pages → Create → Create Worker** (Hello World şablonu), adını `sekans-aktarici` yap, **Deploy**.
3. **Edit code**'a bas, içindekini sil, bu klasördeki `worker.js` dosyasının tamamını yapıştır, **Deploy**.
4. (İsteğe bağlı ama önerilir) Worker → **Settings → Variables and Secrets → Add**: tür *Secret*, adı `TMDB_TOKEN`,
   değeri TMDB "API Okuma Erişim Jetonu". Böylece anahtarı uygulamaya girmen gerekmez.
5. Worker'ın adresini kopyala (`https://sekans-aktarici.<senin-adın>.workers.dev`) ve Sekans → Ayarlar → **Aktarıcı** alanına yapıştır.
