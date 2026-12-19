/* Musik latar atmosfer luar angkasa — disintesis langsung di browser (tanpa file musik).
 * Pad lembut + gema panjang. Volume dijaga rendah agar tidak menutupi narasi VEGA. */
(function () {
  const E = window.EARTHORIA;

  E.Music = function (volume) {
    this.volume = volume;
    this.ctx = null;
    this.master = null;
    this.started = false;
    this.nodes = [];
  };

  E.Music.prototype.init = function () {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.out = ctx.createGain();           // keluaran gabungan (speaker + rekaman)
    this.master.connect(this.out);
    this.out.connect(ctx.destination);

    // gema buatan (impuls noise yang meluruh)
    const sec = 4.5, rate = ctx.sampleRate, n = Math.floor(sec * rate);
    const ir = ctx.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    this.verbGain = ctx.createGain(); this.verbGain.gain.value = 0.9;
    this.dry = ctx.createGain(); this.dry.gain.value = 0.55;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.4;
    this.bus = ctx.createGain();
    this.bus.connect(lp);
    lp.connect(this.dry); this.dry.connect(this.master);
    lp.connect(this.verb); this.verb.connect(this.verbGain); this.verbGain.connect(this.master);

    // akor D minor melayang: D2 A2 D3 F3 A3 C4 E4
    const notes = [73.42, 110.0, 146.83, 174.61, 220.0, 261.63, 329.63];
    notes.forEach((f, i) => {
      [-6, 5].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = i < 2 ? 'sine' : 'triangle';
        o.frequency.value = f; o.detune.value = det;
        const g = ctx.createGain();
        const base = i < 2 ? 0.20 : 0.075;
        g.gain.value = base;
        // modulasi lambat: tiap nada "bernapas" dengan fase berbeda
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.03 + i * 0.011;
        const lg = ctx.createGain(); lg.gain.value = base * 0.8;
        lfo.connect(lg); lg.connect(g.gain);
        o.connect(g); g.connect(this.bus);
        o.start(); lfo.start();
        this.nodes.push(o, lfo);
      });
    });
    // tekstur angin angkasa (noise disaring)
    const nb = ctx.createBuffer(1, rate * 4, rate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.8;
    const sweep = ctx.createOscillator(); sweep.frequency.value = 0.045;
    const sg = ctx.createGain(); sg.gain.value = 260;
    sweep.connect(sg); sg.connect(bp.frequency);
    const ng = ctx.createGain(); ng.gain.value = 0.035;
    ns.connect(bp); bp.connect(ng); ng.connect(this.bus);
    ns.start(); sweep.start();
    this.nodes.push(ns, sweep);
    this.shimmerTimer = null;
  };

  // kilau lembut nada tinggi sesekali
  E.Music.prototype._shimmer = function () {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx, now = ctx.currentTime;
    const f = [880, 987.77, 1174.66, 1318.51, 1760][Math.floor(Math.random() * 5)];
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.018, now + 1.6);
    g.gain.linearRampToValueAtTime(0, now + 5.5);
    o.connect(g); g.connect(this.bus);
    o.start(now); o.stop(now + 6);
  };

  E.Music.prototype.start = function () {
    this.init();
    const ctx = this.ctx;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(this.volume, now + 3);
    if (!this.shimmerTimer) this.shimmerTimer = setInterval(() => this._shimmer(), 3800);
    this.started = true;
  };

  E.Music.prototype.setVolume = function (v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2);
  };

  E.Music.prototype.fadeOut = function (sec) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + sec);
  };

  E.Music.prototype.pause = function () {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  };
  E.Music.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  };
})();
