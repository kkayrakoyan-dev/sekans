# Dizi & Film Takip Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tek kullanıcılı, TMDB destekli, bölüm bölüm dizi/film takip SPA'sı; GitHub Pages'te yayınlanır, veriyi gizli Gist'e senkronlar.
**Architecture:** Vite+React+TS. Saf mantık `src/core/` (state, istatistik, birleştirme, sıradaki bölüm) birim testli; `src/api/` TMDB ve Gist istemcileri; `src/ui/` sayfalar. Hash yönlendirme.
**Tech Stack:** Vite 6, React 18, TypeScript, Vitest.
**Spec:** docs/tasarim.md

## Global Constraints
- Arayüz dili Türkçe; TMDB `language=tr-TR`, boş özet/başlıkta en-US yedeği yok sayılmaz (orijinal başlık gösterilir)
- Anahtarlar sadece localStorage'da; repoya asla yazılmaz
- Mobil öncelikli; alt sekme çubuğu: Ana sayfa · Keşfet · Takvim · Listeler · Profil
- Vite `base: './'`

## Review Focus
- Süresi bilinmeyen bölüm/film (runtime null/0) → istatistikte dizinin ortalama süresi, o da yoksa 45 dk (dizi) / 100 dk (film)
- Özel bölümler (Sezon 0) → sıradaki bölüm ve "buraya kadar izledim" hesabına girmez
- Gist yokken / token hatalıyken uygulama yerel çalışmaya devam eder, hata ayarlarda görünür
- İki cihaz çakışması → öğe bazında `updatedAt` büyük olan kazanır; silmeler mezar taşı (tombstone) ile korunur
- Yayınlanmamış (air_date gelecekte/boş) bölümler sıradaki bölüm sayılmaz, takvimde görünür

---

### Task 1: İskelet + çekirdek veri modeli
**Files:** package.json, vite.config.ts, index.html, src/core/types.ts, src/core/store.ts, src/core/store.test.ts
**Produces:**
- `AppState { version:1; shows: Record<string, TrackedShow>; movies: Record<string, TrackedMovie>; lists: Record<string, UserList>; updatedAt:number }`
- `TrackedShow { id:number; name; poster; genres:string[]; status; avgRuntime:number; addedAt; updatedAt; deleted?:boolean; rating?; note?; watched: Record<string /* "s-e" */, {at:number; runtime:number; deleted?:boolean}>; seasons: SeasonInfo[] }`
- `TrackedMovie { id; title; poster; genres; runtime; status:'watched'|'watchlist'; watchedAt?; addedAt; updatedAt; deleted?; rating?; note? }`
- `UserList { id; name; items: {type:'tv'|'movie'; id:number; addedAt}[]; updatedAt; deleted? }`
- store fonksiyonları (saf, yeni state döner): `markEpisode(state, showId, s, e, runtime, watched)`, `markSeason`, `markUpTo(state, showId, s, e)`, `setMovie`, `upsertShow`, `removeShow`, `createList/addToList/removeFromList/deleteList`, `setRating`
- Test: markUpTo Sezon 0'ı atlar; unmark tombstone bırakır.

### Task 2: İstatistik + sıradaki bölüm
**Files:** src/core/stats.ts, src/core/next.ts (+ testler)
- `computeStats(state) -> {tvMinutes, movieMinutes, episodes, movies, shows, genres: [name,count][], monthly: {month:'YYYY-MM', minutes}[]}` — runtime fallback Review Focus'taki gibi
- `nextEpisode(show, today) -> Episode|null` — yayınlanmış, izlenmemiş, sezon>0 ilk bölüm
- `formatDuration(min) -> "3 ay 4 gün 2 sa"` benzeri Türkçe

### Task 3: Senkron birleştirme + Gist istemcisi
**Files:** src/core/merge.ts (+test), src/api/gist.ts
- `mergeStates(a,b) -> AppState` öğe/bölüm bazında updatedAt/at büyük olan
- Gist: `findOrCreateGist(token)`, `pull(token,id)`, `push(token,id,state)`; dosya adı `dizi-takip.json`, açıklama `dizi-takip-veri`, private

### Task 4: TMDB istemcisi
**Files:** src/api/tmdb.ts
- `search(q)`, `trending()`, `popular(type)`, `tvDetails(id)`, `season(id,n)`, `movieDetails(id)`, `img(path,size)`; bellek+sessionStorage önbelleği

### Task 5: Arayüz
**Files:** src/ui/* — App (hash router, alt çubuk), Home (sıradaki bölümler + izlenecek filmler), Discover (arama, trend), ShowPage (sezon sekmeleri, bölüm onay kutuları, sezonu bitir, buraya kadar, puan/not, listeye ekle), MoviePage, Calendar (takip edilen dizilerin önümüzdeki 60 gün bölümleri), Lists, Profile (istatistik kartları, tür çubukları, aylık grafik), Settings (TMDB anahtarı, GitHub token, senkron durumu, JSON yedek dışa/içe aktar)
- Doğrulama: `npm run build` hatasız; Playwright ile sahte TMDB yanıtlarıyla ekran görüntüsü

### Task 6: Dağıtım
- `.github/workflows/pages.yml` (build + deploy-pages), README Türkçe kurulum adımları (TMDB anahtarı, GitHub token yalnızca "gist" yetkisi)
