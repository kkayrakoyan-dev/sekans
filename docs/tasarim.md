# Dizi & Film Takip — Tasarım (2026-12-12)

## Amaç
Eski TV Time'ın iyi halindeki gibi kişisel bir dizi/film takip uygulaması; tek kullanıcı (sahibi), reklamsız, kendi kontrolünde. Görünüm bize özgü, TV Time kopyası değil.

## Hedefler
- Dizi/film arama (afişli), popüler/trend keşfet
- Dizide sezon sezon, bölüm bölüm izlendi işaretleme; "sezonu bitir", "buraya kadar izledim"
- Sıradaki bölümler (ana ekran), yaklaşan bölümler takvimi
- Film: izlendi / izlenecek
- Profil: toplam dizi saati, film saati, bölüm/film sayısı, türler, aylık grafik
- Özel listeler (izlenecekler, favoriler, istenen kadar)
- Puan (1–5) ve kısa not
- Telefon ve bilgisayarda aynı veri

## Hedef dışı
- Çok kullanıcı, sosyal özellikler, yorum akışı
- Film/dizi içeriğini kendimiz depolamak

## Kısıtlar
- claude.ai sayfaları dış siteye bağlanamıyor → bağımsız site
- Ücretsiz olmalı

## Yaklaşımlar
1. **GitHub Pages + TMDB + GitHub Gist senkron (SEÇİLDİ)** — ücretsiz, tek hesap, veri kullanıcıda.
2. Pages + Supabase — sağlam ama ek hesap/kurulum, tek kişi için fazla.
3. Sadece cihazda (localStorage) — cihazlar arası yok, veri kaybı riski.

## Nasıl
- Vite + React + TypeScript, tek sayfa uygulama, hash tabanlı yönlendirme (Pages uyumlu)
- Veri kaynağı: TMDB API v3 (tr-TR dil, en-US yedek), afişler image.tmdb.org
- Durum: localStorage'da tek JSON; değişince birkaç saniye sonra gizli Gist'e yazılır; açılışta Gist'ten çekilir; birleştirme: öğe bazında son değişiklik kazanır
- Kullanıcı ayarlar ekranından TMDB anahtarı ve GitHub token girer (yalnızca kendi tarayıcısında saklanır)
- İstatistik: TMDB'den gelen bölüm/film süreleri izleme kaydıyla birlikte saklanır (sonradan API'ye gerek kalmadan hesaplanır)
- Koyu, afiş odaklı, sinema havası; alt sekme çubuğu: Ana sayfa · Keşfet · Takvim · Listeler · Profil
- Dağıtım: GitHub Actions ile Pages'e

## Kurucuya bırakılan
Bileşen yapısı, stil detayları, test kapsamı (saf mantık: istatistik, birleştirme, sıradaki bölüm hesabı birim testli).
