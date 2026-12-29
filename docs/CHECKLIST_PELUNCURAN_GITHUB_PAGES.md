# Checklist Peluncuran — GitHub Pages

1. **Ekstrak ZIP** `main-browser-gratis-portal-v1.zip` ke komputer.
2. **Buat repository baru** di GitHub (contoh: `main-browser-gratis`, visibilitas *Public*).
3. **Upload seluruh isi folder** `main-browser-gratis/` ke root repo (pastikan `.nojekyll`, `index.html`, `css/`, `js/`, `games/`, `assets/`, `ads.txt`, `sitemap.xml` ada di root).
4. **Aktifkan GitHub Pages:**
   - Buka *Settings → Pages*
   - Source: *Deploy from a branch*
   - Branch: `main` / `/ (root)` → *Save*
5. **Uji di HP (Chrome/Safari Android & iOS):**
   - Buka semua 3 simulator 3D (`mbg-simulator`, `kopdes-simulator`, `nyelip-tol-jakarta`).
   - Uji suara, tombol sentuh, `localStorage` skor tertinggi, dan tombol `← Portal`.
6. **Ganti Placeholder Sebelum Promosi Luas:**
   - Ganti `contoh-domain-mbg.com` pada `robots.txt` dan `sitemap.xml` dengan URL asli Anda (atau URL `https://username.github.io/main-browser-gratis/`).
   - Isi email kontak anonim proyek di `about.html` dan `privacy.html`.
   - Saat akun iklan disetujui, perbarui `ads.txt` dan aktifkan integrasi di `MBG.showAdHook()`.
7. **Submit ke Google Search Console:**
   - Verifikasi domain → kirim `sitemap.xml`.
