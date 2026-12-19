/* EARTHORIA — Sabuk Orion
 * Semua pengaturan yang perlu Anda ubah ada di file ini.
 */
window.EARTHORIA = window.EARTHORIA || {};

EARTHORIA.CONFIG = {
  // Judul akhir (satu-satunya teks selain hook)
  title: 'EARTHORIA',

  // File narasi VEGA (MP3 eksternal). Ganti file di folder audio/ dengan nama yang sama,
  // atau ubah path ini.
  narrationSrc: 'audio/vega_narasi.mp3',

  // Dipakai hanya jika MP3 gagal dimuat (video berjalan tanpa suara).
  fallbackDuration: 181.66,

  // Detik tambahan setelah narasi selesai (agar tulisan EARTHORIA tampil tenang).
  tail: 6,

  // HOOK: teks ini harus SAMA dengan kalimat pembuka yang diucapkan VEGA.
  // start/end = detik di audio saat kalimat hook mulai dan selesai diucapkan.
  // (Dari analisis jeda audio, hook selesai diucapkan sekitar detik 10,8.)
  hook: {
    text: 'Di langit malam, ada tiga bintang yang tampak berbaris sempurna. Tapi tahukah kamu, ketiganya sebenarnya adalah bintang raksasa yang menyimpan rahasia luar biasa?',
    start: 0.2,
    end: 10.8
  },

  // EARTHORIA mulai muncul sekian detik SEBELUM narasi selesai.
  titleLeadIn: 1.8,

  // Volume (0..1). Narasi selalu dominan, musik dibuat pelan.
  narrationVolume: 1.0,
  musicVolume: 0.17,

  // Resolusi render internal (lebar x tinggi, selalu 9:16).
  quality: {
    low:  [405, 720],
    mid:  [540, 960],
    high: [720, 1280],
    full: [1080, 1920]
  },
  defaultQuality: 'mid'
};
