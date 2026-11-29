// Musique générative et bruitages : tout est synthétisé, rien n'est chargé.
const SCALE = [0, 2, 3, 5, 7, 10];            // ré mineur pentatonique + seconde
let ROOT = 38;                                 // tonique (MIDI), change d'une boîte à l'autre
const KEYS = [38, 36, 41, 39, 34, 43, 37, 40, 35, 38];
const MODES = [[0, 2, 3, 5, 7, 10], [0, 2, 3, 7, 8], [0, 3, 5, 7, 10], [0, 1, 5, 7, 8], [0, 2, 5, 7, 9], [0, 2, 3, 6, 7, 10]];
let SCALE_NOW = MODES[0];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  constructor() { this.ctx = null; this.vol = 0.8; this.musicVol = 0.8; this.state = { mass: 0, combat: 0, danger: 0, will: 0, draw: 0, phage: 0, dark: false, lab: false, rain: false, soil: false, rivals: [0, 0, 0], menu: true }; }

  start() {
    if (this.muted) return;
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = this.ctx = new AC({ latencyHint: 'interactive' });
    this.master = ctx.createGain(); this.master.gain.value = this.vol;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.25;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.an = ctx.createAnalyser(); this.an.fftSize = 2048; comp.connect(this.an);   // mesure du niveau (outil de test)
    // réverbération : réponse impulsionnelle fabriquée
    const len = ctx.sampleRate * 4.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * (0.6 + 0.4 * Math.sin(i * 0.0007 + c)); } }
    this.reverb = ctx.createConvolver(); this.reverb.buffer = ir;
    this.wet = ctx.createGain(); this.wet.gain.value = 0.55; this.reverb.connect(this.wet); this.wet.connect(this.master);
    this.music = ctx.createGain(); this.music.gain.value = this.musicVol; this.music.connect(this.master);
    this.musicSend = ctx.createGain(); this.musicSend.gain.value = 0.9; this.music.connect(this.musicSend); this.musicSend.connect(this.reverb);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    this.sfxSend = ctx.createGain(); this.sfxSend.gain.value = 0.45; this.sfx.connect(this.sfxSend); this.sfxSend.connect(this.reverb);

    // bourdon : trois voix désaccordées dans un filtre qui respire
    this.droneF = ctx.createBiquadFilter(); this.droneF.type = 'lowpass'; this.droneF.frequency.value = 220; this.droneF.Q.value = 0.8;
    this.droneG = ctx.createGain(); this.droneG.gain.value = 0.0;
    this.droneF.connect(this.droneG); this.droneG.connect(this.music);
    this.drones = [];
    for (const [semi, det, type, g] of [[0, -6, 'sawtooth', 0.22], [0, 7, 'sawtooth', 0.22], [7, 0, 'triangle', 0.2], [-12, 0, 'sine', 0.5], [15, 4, 'triangle', 0.08]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(ROOT + semi); o.detune.value = det;
      const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(this.droneF); o.start();
      this.drones.push({ o, og, semi });
    }
    // voix de tension (dissonance) quand le joueur est menacé
    this.tense = ctx.createOscillator(); this.tense.type = 'sawtooth'; this.tense.frequency.value = mtof(ROOT + 13);
    this.tenseG = ctx.createGain(); this.tenseG.gain.value = 0; const tf = ctx.createBiquadFilter(); tf.type = 'bandpass'; tf.frequency.value = 600; tf.Q.value = 2;
    this.tense.connect(tf); tf.connect(this.tenseG); this.tenseG.connect(this.music); this.tense.start();
    // bruit de fond pour les combats
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
    this.fightF = ctx.createBiquadFilter(); this.fightF.type = 'bandpass'; this.fightF.frequency.value = 2400; this.fightF.Q.value = 0.7;
    this.fightG = ctx.createGain(); this.fightG.gain.value = 0;
    ns.connect(this.fightF); this.fightF.connect(this.fightG); this.fightG.connect(this.sfx); ns.start();
    // frottement du tracé : un souffle filtré, d'autant plus présent que la souris va vite
    const ds = ctx.createBufferSource(); ds.buffer = nb; ds.loop = true;
    this.drawF = ctx.createBiquadFilter(); this.drawF.type = 'bandpass'; this.drawF.frequency.value = 900; this.drawF.Q.value = 1.4;
    this.drawG = ctx.createGain(); this.drawG.gain.value = 0;
    ds.connect(this.drawF); this.drawF.connect(this.drawG); this.drawG.connect(this.sfx); ds.start();
    // ronflement du laboratoire : le secteur et sa première harmonique, à peine audibles
    this.humG = ctx.createGain(); this.humG.gain.value = 0; this.humG.connect(this.music);
    for (const [f, g] of [[50, 0.6], [100, 0.3], [150, 0.1]]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(this.humG); o.start(); }
    // la pluie sur la rue : un souffle aigu qui respire, et le grondement sourd de la ville derrière
    const rs = ctx.createBufferSource(); rs.buffer = nb; rs.loop = true;
    this.rainF = ctx.createBiquadFilter(); this.rainF.type = 'highpass'; this.rainF.frequency.value = 4200; this.rainF.Q.value = 0.4;
    this.rainG = ctx.createGain(); this.rainG.gain.value = 0;
    rs.connect(this.rainF); this.rainF.connect(this.rainG); this.rainG.connect(this.music); rs.start(0, 0.7);
    // le sous-sol : un grondement très bas, celui de la terre (fourmilière) ou de la ville (rue)
    const us = ctx.createBufferSource(); us.buffer = nb; us.loop = true;
    this.underF = ctx.createBiquadFilter(); this.underF.type = 'lowpass'; this.underF.frequency.value = 95; this.underF.Q.value = 1.2;
    this.underG = ctx.createGain(); this.underG.gain.value = 0;
    us.connect(this.underF); this.underF.connect(this.underG); this.underG.connect(this.music); us.start(0, 1.3);
    // grésillement du phage
    const ps = ctx.createBufferSource(); ps.buffer = nb; ps.loop = true;
    this.phageF = ctx.createBiquadFilter(); this.phageF.type = 'highpass'; this.phageF.frequency.value = 5200; this.phageF.Q.value = 3;
    this.phageG = ctx.createGain(); this.phageG.gain.value = 0;
    ps.connect(this.phageF); this.phageF.connect(this.phageG); this.phageG.connect(this.sfx); ps.start();
    // souffle de la volonté
    this.willO = ctx.createOscillator(); this.willO.type = 'sine'; this.willO.frequency.value = mtof(ROOT + 24);
    this.willG = ctx.createGain(); this.willG.gain.value = 0; this.willO.connect(this.willG); this.willG.connect(this.music); this.willO.start();

    this.nextBeat = ctx.currentTime + 0.5; this.beat = 0; this.nextNote = [0, 0, 0, 0].map(() => ctx.currentTime + 1 + Math.random() * 2);
    this.chord = 0;
    this.timer = setInterval(() => this.schedule(), 60);
  }

  // chaque boîte a sa tonalité et son mode
  setKey(i) {
    ROOT = KEYS[((i % KEYS.length) + KEYS.length) % KEYS.length]; SCALE_NOW = MODES[((i % MODES.length) + MODES.length) % MODES.length];
    if (!this.ctx) return;
    const now = this.ctx.currentTime, sh = this.shift || 0;
    for (const d of this.drones) d.o.frequency.setTargetAtTime(mtof(ROOT + sh + d.semi), now, 1.5);
    this.tense.frequency.setTargetAtTime(mtof(ROOT + sh + 13), now, 1.5);
  }
  level() {
    if (!this.an) return null;
    const d = new Float32Array(this.an.fftSize); this.an.getFloatTimeDomainData(d);
    let pk = 0, sq = 0; for (const x of d) { pk = Math.max(pk, Math.abs(x)); sq += x * x; }
    return { peak: +pk.toFixed(3), rms: +Math.sqrt(sq / d.length).toFixed(3), state: this.ctx.state };
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  setMusic(v) { this.musicVol = v; if (this.music) this.music.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  // appelé à chaque image avec l'état du jeu
  update(st) { Object.assign(this.state, st); }

  schedule() {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, s = this.state;
    const mass = Math.min(1, s.mass);
    // le bourdon s'ouvre avec la masse
    this.droneG.gain.setTargetAtTime(s.menu ? 0.22 : 0.16 + 0.16 * mass, now, 0.8);
    // dans le noir, le bourdon se referme ; le phage grésille d'autant plus qu'il est nombreux
    this.droneF.frequency.setTargetAtTime((s.dark ? 0.45 : 1) * (160 + 900 * mass * mass + 500 * s.combat), now, 0.6);
    this.humG.gain.setTargetAtTime(s.lab ? 0.05 : 0, now, 1.2);
    this.rainG.gain.setTargetAtTime(s.rain ? 0.030 + 0.012 * Math.sin(now * 0.37) + 0.006 * Math.sin(now * 1.9) : 0, now, 0.9);
    this.underG.gain.setTargetAtTime(s.soil ? 0.30 : s.rain ? 0.16 : 0, now, 1.5);
    this.underF.frequency.setTargetAtTime(s.soil ? 80 + 25 * Math.sin(now * 0.21) : 120, now, 1.0);
    // sous terre, de loin en loin, quelque chose gratte
    if (s.soil && !s.menu && Math.random() < 0.004) { const t0 = now + 0.02; for (let i = 0; i < 2 + Math.floor(Math.random() * 4); i++) this.noise(t0 + i * (0.05 + Math.random() * 0.05), 0.02, 0.018 + 0.02 * Math.random(), 5200 + 2000 * Math.random(), 2600, 7); }
    // sur la rue, une goutte tombe d'une gouttière
    if (s.rain && !s.menu && Math.random() < 0.006) this.tone(now + 0.02, 1400 + 900 * Math.random(), 0.09, 0.018, 'sine', 700 + 300 * Math.random());
    const pk = Math.min(1, s.phage || 0);
    this.phageG.gain.setTargetAtTime(0.11 * Math.sqrt(pk) * (0.7 + 0.3 * Math.sin(now * 23)), now, 0.1);
    this.tenseG.gain.setTargetAtTime(0.10 * s.danger, now, 0.5);
    this.fightG.gain.setTargetAtTime(Math.min(0.20, 0.26 * s.combat), now, 0.15);
    this.fightF.frequency.setTargetAtTime(1500 + 2500 * s.combat + 600 * Math.sin(now * 3.1), now, 0.1);
    this.willG.gain.setTargetAtTime(0.016 * Math.abs(s.will), now, 0.12);
    const dv = Math.min(1, (s.draw || 0) / 700);
    this.drawG.gain.setTargetAtTime(0.085 * dv, now, 0.08);
    this.drawF.frequency.setTargetAtTime(500 + 1900 * dv, now, 0.08);
    this.willO.frequency.setTargetAtTime(mtof(ROOT + (s.will >= 0 ? 24 : 17)) * (1 + 0.01 * Math.sin(now * 5)), now, 0.08);

    // battement du cœur, calé sur la pulsation des veines (2π / 3.3 s)
    const period = 6.2832 / 3.3;
    while (this.nextBeat < now + 0.15) {
      const t = this.nextBeat; this.beat++;
      if (!s.menu) {
        this.thump(t, 0.5 + 0.5 * mass); this.thump(t + 0.21, 0.28 + 0.3 * mass, 0.8);
      }
      if (this.beat % 8 === 0) {
        // changement d'accord lent : ré, si bémol, fa, do
        this.chord = (this.chord + 1) % 4;
        const shift = [0, -4, 3, -2][this.chord];
        for (const d of this.drones) d.o.frequency.setTargetAtTime(mtof(ROOT + shift + d.semi), t, 1.2);
        this.tense.frequency.setTargetAtTime(mtof(ROOT + shift + 13), t, 1.2);
        this.shift = shift;
      }
      this.nextBeat += period;
    }
    // notes égrenées : une voix par colonie, d'autant plus bavarde qu'elle est massive
    const voices = [s.mass, s.rivals[0], s.rivals[1], s.rivals[2]];
    for (let v = 0; v < 4; v++) {
      const m = Math.min(1, voices[v] || 0);
      if (m <= 0.01) { this.nextNote[v] = now + 1; continue; }
      if (this.nextNote[v] < now + 0.1) {
        const t = Math.max(now, this.nextNote[v]);
        const oct = [2, 3, 1, 2][v] + (Math.random() < 0.3 ? 1 : 0);
        const deg = SCALE_NOW[Math.floor(Math.random() * SCALE_NOW.length)];
        const note = ROOT + (this.shift || 0) + 12 * oct + deg;
        this.pluck(t, note, v, (v === 0 ? 0.10 : 0.055) * (0.5 + 0.5 * m));
        const q = period / 4;
        const gap = (v === 0 ? 2.2 : 3.2) / (0.35 + 1.6 * m);
        this.nextNote[v] = t + Math.max(q, Math.round((gap * (0.6 + 0.8 * Math.random())) / q) * q);
      }
    }
  }

  env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

  thump(t, vol, pitch = 1) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(92 * pitch, t); o.frequency.exponentialRampToValueAtTime(38 * pitch, t + 0.22);
    this.env(g, t, 0.008, 0.34, 0.5 * vol);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.5);
  }

  pluck(t, note, voice, vol) {
    const ctx = this.ctx, f = mtof(note);
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    const ratio = [2.0, 3.01, 1.41, 0.5][voice], depth = [1.2, 2.2, 3.5, 0.8][voice], dur = [1.6, 1.1, 0.6, 2.2][voice];
    car.type = voice === 3 ? 'triangle' : 'sine'; car.frequency.value = f;
    mod.frequency.value = f * ratio; mg.gain.setValueAtTime(f * depth, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + dur * 0.7);
    mod.connect(mg); mg.connect(car.frequency);
    this.env(g, t, 0.006, dur, vol);
    pan.pan.value = [0, 0.5, 0.2, -0.5][voice] + (Math.random() - 0.5) * 0.5;
    car.connect(g); g.connect(pan); pan.connect(this.music);
    car.start(t); mod.start(t); car.stop(t + dur + 0.1); mod.stop(t + dur + 0.1);
  }

  tone(t, f, dur, vol, type = 'sine', slideTo = 0) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    this.env(g, t, 0.01, dur, vol); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + dur + 0.1);
  }
  noise(t, dur, vol, f0, f1, q = 1, type = 'bandpass') {
    const ctx = this.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, 0.02, dur, vol); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }

  // ---- bruitages ----
  play(name, a = {}) {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.01, sh = this.shift || 0;
    const n = d => mtof(ROOT + sh + d);
    switch (name) {
      case 'capture': [24, 31, 34, 36].forEach((d, i) => this.pluck(t + i * 0.07, ROOT + sh + d, 0, 0.16)); this.tone(t, n(12), 0.5, 0.12, 'triangle'); break;
      case 'rivalCapture': [27, 24].forEach((d, i) => this.pluck(t + i * 0.09, ROOT + sh + d, 1, 0.07)); break;
      case 'lost': [22, 19, 15, 12].forEach((d, i) => this.tone(t + i * 0.09, n(d), 0.5, 0.11, 'triangle')); this.noise(t, 0.5, 0.12, 900, 200); break;
      case 'sever': this.noise(t, 0.12, 0.3, 3000, 600, 2); this.tone(t, 220, 0.6, 0.2, 'sine', 55); break;
      case 'cut': this.noise(t, 0.1, 0.22, 4000, 900, 3); [31, 36].forEach((d, i) => this.pluck(t + 0.04 + i * 0.07, ROOT + sh + d, 0, 0.13)); break;
      case 'bud': this.tone(t, n(12), 0.5, 0.14, 'sine', n(24)); [24, 28, 31].forEach((d, i) => this.pluck(t + i * 0.05, ROOT + sh + d, 3, 0.12)); break;
      case 'sugar': [36, 31, 28, 24, 31, 36].forEach((d, i) => this.pluck(t + i * 0.08, ROOT + sh + d, 1, 0.13)); this.tone(t, n(36), 0.7, 0.1, 'sine', n(24)); break;
      case 'warn': [0, 0.28, 0.56].forEach(dt => { this.tone(t + dt, n(30), 0.16, 0.1, 'square'); this.tone(t + dt, n(31), 0.16, 0.06, 'square'); }); break;
      case 'outbreak': this.noise(t, 1.4, 0.2, 5000, 300, 3, 'bandpass'); [25, 24, 19, 13].forEach((d, i) => this.tone(t + i * 0.12, n(d), 0.5, 0.1, 'sawtooth')); this.tone(t, n(1), 1.6, 0.14, 'sine', n(-11)); break;
      case 'organ': this.tone(t, n(0), 0.9, 0.16, 'triangle', n(7)); [7, 12, 16, 19].forEach((d, i) => this.pluck(t + 0.1 + i * 0.09, ROOT + sh + 12 + d, 3, 0.11)); break;
      case 'spore': this.noise(t, 0.35, 0.16, 800, 4200, 2.5); this.tone(t, n(24), 0.3, 0.07, 'sine', n(31)); break;
      case 'sporeLand': this.noise(t, 0.25, 0.14, 2600, 500, 1.2); this.thump(t, 0.5, 1.3); break;
      case 'step': this.thump(t, 1.5, 0.55); this.noise(t, 0.12, 0.10, 220, 90, 1, 'lowpass'); break;
      case 'spraying': this.noise(t, 2.6, 0.22, 3200, 6500, 0.9, 'bandpass'); this.noise(t, 0.2, 0.2, 900, 3000, 2); break;
      case 'reconnect': this.tone(t, n(19), 0.25, 0.08, 'sine', n(24)); break;
      case 'surge': this.noise(t, 0.9, 0.22, 300, 5000, 1.5); this.tone(t, n(0), 0.8, 0.2, 'sawtooth', n(12)); [12, 19, 24].forEach((d, i) => this.pluck(t + 0.05 * i, ROOT + sh + d, 2, 0.1)); break;
      case 'toxin': this.noise(t, 1.6, 0.25, 6000, 500, 0.8, 'highpass'); this.tone(t, n(13), 1.2, 0.1, 'sawtooth', n(1)); break;
      case 'eliminated': [0, 7, 12, 15, 19, 24].forEach((d, i) => { this.tone(t + i * 0.05, n(d), 2.6, 0.12, 'triangle'); }); this.noise(t, 2.0, 0.2, 200, 4000, 0.6); this.thump(t, 1.6, 0.7); break;
      case 'won': [0, 7, 12, 16, 19, 24, 28, 31].forEach((d, i) => this.pluck(t + i * 0.11, ROOT + sh + 12 + d, 0, 0.18)); this.tone(t, n(0), 3.5, 0.18, 'triangle'); this.tone(t, n(7), 3.5, 0.12, 'triangle'); this.tone(t, n(16), 3.5, 0.1, 'sine'); break;
      case 'dead': [12, 11, 7, 3, 0].forEach((d, i) => this.tone(t + i * 0.22, n(d), 1.6, 0.14, 'sawtooth')); this.tone(t, 110, 3, 0.3, 'sine', 30); this.noise(t, 3, 0.2, 2000, 80, 0.7, 'lowpass'); break;
      case 'hover': this.tone(t, n(36), 0.06, 0.03, 'sine'); break;
      case 'bite': this.noise(t, 0.05, 0.16, 5200, 1800, 4); this.tone(t, 180, 0.08, 0.07, 'square', 90); break;
      case 'tick': this.noise(t, 0.014, 0.03 + 0.02 * Math.random(), 7000, 3800, 8); break;
      case 'chitter': for (let i = 0; i < 6; i++) this.noise(t + i * 0.045, 0.03, 0.11, 6200, 3000, 6); break;
      case 'infect': this.tone(t, n(0), 0.9, 0.15, 'sine', n(12)); [12, 15, 19, 24].forEach((d, i) => this.pluck(t + 0.08 + i * 0.07, ROOT + sh + d, 3, 0.13)); this.noise(t, 0.6, 0.09, 300, 2400, 1.5, 'bandpass'); break;
      case 'click': this.pluck(t, ROOT + sh + 24, 0, 0.14); this.tone(t, n(12), 0.12, 0.06, 'triangle'); break;
      case 'mutate': [12, 19, 24, 26, 31, 36].forEach((d, i) => this.pluck(t + i * 0.06, ROOT + sh + d, 3, 0.14)); this.noise(t, 1.2, 0.1, 400, 6000, 2); break;
      case 'deny': this.tone(t, 140, 0.14, 0.1, 'square', 100); break;
      case 'alarm': this.tone(t, n(25), 0.18, 0.09, 'square'); this.tone(t + 0.2, n(25), 0.18, 0.09, 'square'); break;
      case 'start': this.tone(t, n(-12), 2.5, 0.3, 'sine', n(0)); this.noise(t, 2.2, 0.12, 100, 3000, 0.8, 'lowpass'); break;
    }
  }
}
