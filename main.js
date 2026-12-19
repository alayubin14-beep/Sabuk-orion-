/* Pemutar EARTHORIA: jam utama, sinkron narasi VEGA, teks hook, judul akhir, kontrol, ekspor */
(function () {
  const E = window.EARTHORIA, C = E.CONFIG;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  const screen = $('screen'), ctx2d = screen.getContext('2d');
  const glCanvas = document.createElement('canvas');
  let scene;
  try { scene = new E.Scene(glCanvas); }
  catch (e) { $('status').textContent = 'Gagal memulai WebGL2: ' + e.message; console.error(e); return; }

  // ---------- status ----------
  const st = {
    t: 0, playing: false, ended: false,
    narr: C.fallbackDuration, audioOK: false, audioTried: false,
    quality: params.get('q') || C.defaultQuality, recording: false
  };
  const total = () => st.narr + C.tail;

  // ---------- narasi (MP3 eksternal) ----------
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = C.narrationVolume;
  audio.src = C.narrationSrc;
  audio.addEventListener('loadedmetadata', () => {
    if (isFinite(audio.duration) && audio.duration > 1) { st.narr = audio.duration; st.audioOK = true; updateStatus(); }
  });
  audio.addEventListener('error', () => { st.audioOK = false; st.audioTried = true; updateStatus(); });
  audio.addEventListener('canplay', () => { st.audioTried = true; updateStatus(); });

  function updateStatus() {
    const s = $('status');
    if (params.get('clean') === '1') { s.textContent = ''; return; }
    if (st.recording) return;
    if (!st.audioOK && st.audioTried) {
      s.textContent = 'File narasi tidak ditemukan: ' + C.narrationSrc + ' — video berjalan tanpa suara VEGA.';
      s.classList.add('warn');
    } else if (st.audioOK) {
      s.textContent = 'Narasi VEGA terpasang (' + st.narr.toFixed(1) + ' dtk)';
      s.classList.remove('warn');
    } else s.textContent = 'Memuat audio…';
  }

  const music = new E.Music(C.musicVolume);

  // ---------- ukuran ----------
  function applyQuality(q) {
    st.quality = q;
    const [w, h] = C.quality[q] || C.quality.mid;
    screen.width = w; screen.height = h;
    scene.resize(w, h);
    draw();
  }

  // ---------- teks ----------
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  function drawHook(W, H, t) {
    const h = C.hook;
    if (t < h.start || t > h.end + 0.9) return;
    const words = h.text.split(/\s+/);
    const fs = Math.round(W * 0.054);
    ctx2d.font = '500 ' + fs + 'px "Segoe UI","Helvetica Neue",Roboto,Arial,sans-serif';
    ctx2d.textBaseline = 'middle';
    const maxW = W * 0.8, space = ctx2d.measureText(' ').width;
    const lines = []; let cur = [], curW = 0;
    words.forEach((w, i) => {
      const ww = ctx2d.measureText(w).width;
      if (cur.length && curW + space + ww > maxW) { lines.push(cur); cur = []; curW = 0; }
      cur.push({ w, ww, i }); curW += (cur.length > 1 ? space : 0) + ww;
    });
    lines.push(cur);
    // waktu kemunculan tiap kata sebanding dengan jumlah huruf => selaras dengan ucapan
    const totalChars = words.join('').length, span = Math.max(0.5, h.end - h.start - 0.35);
    const startAt = []; let acc = 0;
    words.forEach((w) => { startAt.push(h.start + (acc / totalChars) * span); acc += w.length; });
    const fadeOut = 1 - smooth((t - h.end) / 0.8);
    const lh = fs * 1.5, y0 = H * 0.27 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, li) => {
      const lw = ln.reduce((a, o, k) => a + o.ww + (k ? space : 0), 0);
      let x = (W - lw) / 2;
      ln.forEach((o) => {
        const a = smooth((t - startAt[o.i]) / 0.28) * fadeOut;
        if (a > 0.002) {
          ctx2d.save();
          ctx2d.globalAlpha = a;
          ctx2d.shadowColor = 'rgba(120,170,255,0.75)'; ctx2d.shadowBlur = fs * 0.5;
          ctx2d.fillStyle = '#f3f7ff';
          ctx2d.fillText(o.w, x, y0 + li * lh + (1 - a) * fs * 0.25);
          ctx2d.restore();
        }
        x += o.ww + space;
      });
    });
  }

  function drawTitle(W, H, t) {
    const t0 = st.narr - C.titleLeadIn;
    if (t < t0) return;
    const word = C.title, fs = Math.round(W * 0.088), gap = fs * 0.3;
    ctx2d.font = '300 ' + fs + 'px "Segoe UI","Helvetica Neue",Roboto,Arial,sans-serif';
    ctx2d.textBaseline = 'middle';
    const ws = [...word].map((c) => ctx2d.measureText(c).width);
    const tw = ws.reduce((a, b) => a + b, 0) + gap * (word.length - 1);
    let x = (W - tw) / 2; const y = H * 0.72;
    [...word].forEach((c, i) => {
      const a = smooth((t - t0 - i * 0.13) / 1.5);
      if (a > 0.002) {
        ctx2d.save();
        ctx2d.globalAlpha = a;
        ctx2d.shadowColor = 'rgba(130,180,255,0.9)'; ctx2d.shadowBlur = fs * 0.55 * a;
        ctx2d.fillStyle = '#ffffff';
        ctx2d.fillText(c, x, y + (1 - a) * fs * 0.18);
        ctx2d.restore();
      }
      x += ws[i] + gap;
    });
    // garis tipis yang melebar
    const la = smooth((t - t0 - 1.0) / 2.2);
    if (la > 0) {
      ctx2d.save();
      const half = tw * 0.5 * la;
      const g = ctx2d.createLinearGradient(W / 2 - half, 0, W / 2 + half, 0);
      g.addColorStop(0, 'rgba(160,200,255,0)'); g.addColorStop(0.5, 'rgba(190,220,255,0.85)'); g.addColorStop(1, 'rgba(160,200,255,0)');
      ctx2d.fillStyle = g; ctx2d.fillRect(W / 2 - half, y + fs * 0.78, half * 2, Math.max(1, W * 0.0016));
      ctx2d.restore();
    }
  }

  // ---------- gambar satu frame ----------
  function draw() {
    const W = screen.width, H = screen.height;
    scene.render(st.t, st.narr);
    ctx2d.drawImage(glCanvas, 0, 0, W, H);
    drawHook(W, H, st.t);
    drawTitle(W, H, st.t);
    // fade-out halus di akhir
    const fo = smooth((st.t - (total() - 0.9)) / 0.9);
    if (fo > 0) { ctx2d.fillStyle = 'rgba(0,0,0,' + fo + ')'; ctx2d.fillRect(0, 0, W, H); }
    // UI
    $('seek').value = Math.round((st.t / total()) * 1000);
    $('time').textContent = fmt(st.t) + ' / ' + fmt(total());
  }
  const fmt = (s) => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };

  // ---------- jam ----------
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (st.playing) {
      st.t += dt;
      if (st.audioOK && !audio.paused && !audio.ended && st.t < st.narr) {
        const drift = audio.currentTime - st.t;
        if (Math.abs(drift) > 0.15) st.t = audio.currentTime; else st.t += drift * 0.06;
      }
      if (st.t >= st.narr && !audio.paused) audio.pause();
      if (st.t >= total()) { st.t = total(); finish(); }
    }
    draw();
  }

  function finish() {
    st.playing = false; st.ended = true;
    audio.pause(); music.fadeOut(1.0);
    setPlayIcon(); showUI(true);
    if (st.recording) stopRecording();
  }

  function play() {
    if (st.ended || st.t >= total() - 0.05) { st.t = 0; st.ended = false; }
    st.playing = true;
    music.start(); music.resume();
    if (st.audioOK && st.t < st.narr) {
      try { audio.currentTime = st.t; } catch (e) {}
      const p = audio.play(); if (p && p.catch) p.catch(() => { st.audioOK = false; updateStatus(); });
    }
    $('splash').classList.add('hide');
    setPlayIcon(); scheduleHide();
  }
  function pause() {
    st.playing = false; audio.pause(); music.pause(); setPlayIcon(); showUI(true);
  }
  function restart() {
    audio.pause(); st.t = 0; st.ended = false;
    if (st.audioOK) { try { audio.currentTime = 0; } catch (e) {} }
    music.fadeOut(0.05); play();
  }
  function seekTo(t) {
    st.t = Math.min(Math.max(0, t), total()); st.ended = false;
    if (st.audioOK && st.t < st.narr) { try { audio.currentTime = st.t; } catch (e) {} }
    if (st.playing && st.audioOK && st.t < st.narr && audio.paused) audio.play().catch(() => {});
    if (!st.playing) draw();
  }

  // ---------- UI ----------
  function setPlayIcon() { $('btnPlay').textContent = st.playing ? '❚❚' : '▶'; $('btnPlay').setAttribute('aria-label', st.playing ? 'Jeda' : 'Putar'); }
  let hideTimer = null;
  function showUI(stay) { $('controls').classList.remove('hide'); clearTimeout(hideTimer); if (!stay) scheduleHide(); }
  function scheduleHide() { clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (st.playing && !st.recording) $('controls').classList.add('hide'); }, 3200); }

  $('btnStart').addEventListener('click', play);
  $('btnPlay').addEventListener('click', () => (st.playing ? pause() : play()));
  $('btnRestart').addEventListener('click', restart);
  $('seek').addEventListener('input', (e) => seekTo((e.target.value / 1000) * total()));
  $('btnFull').addEventListener('click', () => {
    const el = $('app');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  });
  $('quality').value = st.quality;
  $('quality').addEventListener('change', (e) => applyQuality(e.target.value));
  screen.addEventListener('click', () => { if (st.playing) showUI(); });
  ['mousemove'].forEach((ev) => document.addEventListener(ev, () => { if (st.playing) showUI(); }, { passive: true }));
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); st.playing ? pause() : play(); }
    if (e.key === 'r' || e.key === 'R') restart();
  });

  // ---------- ekspor (rekam ke berkas video) ----------
  let rec = null, chunks = [], routed = false;
  function pickMime() {
    const c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return c.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  }
  function startRecording() {
    if (!window.MediaRecorder) { $('status').textContent = 'Browser ini tidak mendukung perekaman.'; return; }
    if (location.protocol === 'file:') {
      $('status').textContent = 'Ekspor butuh server lokal (http://). Lihat README, bagian "Ekspor video".'; $('status').classList.add('warn'); return;
    }
    music.init();
    const actx = music.ctx;
    const dest = actx.createMediaStreamDestination();
    music.out.connect(dest);
    if (st.audioOK) {
      if (!routed) { audio._src = actx.createMediaElementSource(audio); routed = true; audio._src.connect(actx.destination); }
      audio._src.connect(dest);
    }
    const stream = screen.captureStream(30);
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    const mime = pickMime();
    chunks = [];
    rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 9e6, audioBitsPerSecond: 160000 } : {});
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const type = rec.mimeType || 'video/webm';
      const blob = new Blob(chunks, { type });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'EARTHORIA-sabuk-orion.' + (type.includes('mp4') ? 'mp4' : 'webm');
      document.body.appendChild(a); a.click(); a.remove();
      st.recording = false; $('btnRec').classList.remove('on');
      $('status').textContent = 'Video tersimpan: ' + a.download; $('status').classList.remove('warn');
    };
    st.recording = true; $('btnRec').classList.add('on');
    $('status').textContent = 'Merekam… biarkan sampai selesai (' + fmt(total()) + ').';
    st.t = 0; st.ended = false; audio.pause();
    if (st.audioOK) { try { audio.currentTime = 0; } catch (e) {} }
    rec.start(1000);
    play();
  }
  function stopRecording() { if (rec && rec.state !== 'inactive') setTimeout(() => rec.stop(), 400); }
  $('btnRec').addEventListener('click', () => { st.recording ? (rec.stop(), (st.recording = false), pause()) : startRecording(); });

  // ---------- alat uji / mode bersih ----------
  window.__earthoria = { st, scene, seek: (t) => { st.t = t; draw(); }, draw, applyQuality, play, pause };
  if (params.get('clean') === '1') document.body.classList.add('clean');
  if (params.get('t')) st.t = parseFloat(params.get('t'));
  if (params.get('nosplash') === '1') $('splash').classList.add('hide');

  applyQuality(st.quality);
  setPlayIcon();
  requestAnimationFrame(frame);
})();
