# Main Browser Gratis (MBG) — Kopgab Merah Putih

Portal game web HTML5 ringan, gratis, tanpa login, dan siap di-hosting langsung di **GitHub Pages** tanpa proses build.

## Struktur Folder
- `index.html` — Beranda portal dengan filter kategori, pencarian, tombol Main Acak, dan skor lokal
- `css/portal.css` — Gaya responsif mobile-first
- `js/mbg-sdk.js` — SDK bersama (skor lokal, jumlah main, audio Web Audio API, haptics, topbar HUD, ad hook stub)
- `js/games-catalog.js` — Daftar metadata 12 game
- `js/portal.js` — Logika filter, pencarian, dan tampilan beranda
- `games/` — 12 game playable (+ alias redirect `jakarta-rush-3d/` → `nyelip-tol-jakarta/`):
  - **Simulator 3D (Three.js + Procedural CanvasTexture):** `mbg-simulator`, `kopdes-simulator`, `nyelip-tol-jakarta`
  - **Lokal 2D (Pure Canvas):** `gorengan-rush`, `parkir-gang-sempit`, `balap-karung-17an`
  - **Global Arcade (Pure Canvas):** `sling-orbit`, `flow-lock`, `slipstream-dash`, `burger-stack`, `wild-west-draw`, `tokyo-drift-slot`
- `about.html`, `privacy.html`, `terms.html` — Halaman informasi, privasi, dan disclaimer parodi
- `ads.txt`, `sitemap.xml`, `robots.txt`, `manifest.json`, `.nojekyll` — Konfigurasi deploy, SEO, dan kesiapan monetisasi
- `assets/` — Ikon aplikasi dan banner Open Graph SVG
- `docs/` — Rencana modal Rp 1 juta & monetisasi, naskah video anonim, checklist peluncuran GitHub Pages

## Cara Menjalankan Lokal
Cukup jalankan server statis sederhana di folder ini, misalnya:
```bash
python3 -m http.server 8080
```
lalu buka `http://localhost:8080`.

> Catatan: 3 simulator 3D memuat Three.js r160 dari CDN publik (`unpkg.com`), sehingga memerlukan koneksi internet saat pertama kali dibuka. 9 game 2D lainnya 100% offline.
