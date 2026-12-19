# EARTHORIA — Tiga Bintang Sabuk Orion

Video astronomi 9:16 yang digambar langsung di browser (WebGL2), disinkronkan dengan narasi VEGA (MP3 eksternal) dan musik latar yang disintesis di browser. Tidak ada layanan berbayar, tidak ada instalasi, tidak ada API.

## Status jujur

- Sudah diuji: kode berjalan tanpa error di Chromium headless (render perangkat lunak), dan tangkapan layar tiap adegan diperiksa.
- **Belum diuji**: di HP Android sungguhan, kecepatan (fps) di GPU HP, perekaman/ekspor, serta sinkron suara VEGA saat benar-benar diputar.
- Tidak memakai Three.js: CDN Three.js tidak bisa diakses dari lingkungan pembuatan, jadi saya tulis renderer WebGL2 sendiri. Hasilnya tidak butuh internet sama sekali.
- File MP4 **belum dirender**. Anda merender-nya sendiri lewat tombol rekam (lihat di bawah).
- Hook dan adegan memakai naskah dari Anda, dipetakan ke jeda audio. Saya tidak bisa mendengarkan atau mentranskripsi suara, jadi waktu per kalimat adalah perkiraan (lihat `NASKAH.md`). Hook (selesai ±10,8 dtk) dan kata "EARTHORIA" (±180,5 dtk) terkonfirmasi kuat oleh jeda audio.

## Isi folder

```
index.html        halaman utama
css/style.css     tampilan & kontrol
js/config.js      pengaturan: teks hook, judul, volume, path audio
js/shaders.js     shader langit, bintang plasma, sinar cahaya
js/scene.js       data bintang, jalur kamera, renderer
js/audio.js       musik latar atmosfer (disintesis, bukan file)
js/main.js        pemutar, sinkron audio, teks, kontrol, perekam
audio/vega_narasi.mp3   narasi VEGA (file yang Anda lampirkan, durasi 181,6 dtk)
NASKAH.md         naskah + pembagian adegan
```

## Cara menjalankan dari HP Android (tanpa komputer)

File harus dibuka lewat alamat `http(s)://`, bukan langsung dari penyimpanan, karena Chrome Android biasanya menolak memuat file lokal beserta JavaScript dan audionya.

**Cara A — hosting statis gratis (paling mudah dan hasilnya tetap bisa dibuka lagi):**
1. Buat akun gratis di Cloudflare Pages, Netlify, atau GitHub Pages.
2. Unggah seluruh isi folder ini (atau file zip-nya, bila situs itu menerima zip) sebagai situs statis.
3. Buka alamat yang diberikan di Chrome, lalu tekan tombol ▶.

**Cara B — Termux (lokal, tanpa internet setelah instalasi):**
1. Pasang Termux dari F-Droid.
2. Ketik: `pkg install python`
3. Salin folder proyek ke penyimpanan Termux, masuk ke foldernya, lalu: `python -m http.server 8000`
4. Buka `http://localhost:8000` di Chrome.

Di komputer: `python3 -m http.server 8000` di dalam folder ini, lalu buka `http://localhost:8000`.

## Kontrol

▶/❚❚ putar/jeda · ↺ ulang dari awal · bilah geser untuk melompat · pilihan kualitas (405p–1080p) · ⏺ rekam dan unduh video · ⛶ layar penuh. Spasi = putar/jeda, R = ulang. Kontrol menghilang sendiri saat video berjalan; ketuk layar untuk memunculkannya.
Tambahkan `?clean=1` di alamat untuk menyembunyikan semua kontrol (untuk rekam layar).

## Membuat file video untuk TikTok

1. Pilih kualitas **720p** (1080p bisa berat di HP).
2. Tekan ⏺. Video akan diputar dari awal sambil direkam (sekitar 3 menit 8 detik). **Jangan tutup tab dan jangan kunci layar** sampai selesai.
3. Setelah selesai, file `.webm` atau `.mp4` terunduh otomatis. Jika TikTok menolak `.webm`, ubah ke MP4 dengan aplikasi konverter gratis, atau gunakan fitur perekam layar Android dengan `?clean=1`.
4. Perekaman memakai audio narasi dan musik sekaligus. Fitur ini mensyaratkan alamat `http(s)://` (bukan `file://`).

## Mengganti audio VEGA

Ganti `audio/vega_narasi.mp3` dengan file Anda (nama sama), atau ubah `narrationSrc` di `js/config.js`. Durasi video mengikuti durasi MP3 secara otomatis, dan adegan ditempatkan sebagai pecahan dari durasi tersebut. Jika file tidak ditemukan, halaman memberi peringatan dan video tetap berjalan tanpa suara; tidak ada audio palsu.

## Menyesuaikan hook dan waktu

- Hook: `hook.text`, `hook.start`, `hook.end` di `js/config.js`. Kata muncul bertahap sesuai jumlah huruf agar mengikuti ucapan. Teksnya harus **identik** dengan yang diucapkan VEGA.
- Waktu EARTHORIA: `titleLeadIn` (detik sebelum narasi selesai) dan `tail` (detik tambahan setelah narasi).
- Waktu adegan: daftar `KEYS` di `js/scene.js` (angka pertama = detik dalam audio).

## Keterbatasan

- Radius bintang dibesarkan secara artistik agar terlihat; jarak antarbintang dan arah di langit memakai koordinat nyata (perkiraan).
- Bintang di HP lama bisa patah-patah; turunkan kualitas ke 405p atau 540p.
- Musik latar adalah sintesis sederhana, bukan musik bermasterisasi profesional.
