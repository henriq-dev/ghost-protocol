// Âncora: som 100% sintetizado (Web Audio) — sem arquivos, funciona offline
export const Som = {
  vozes: new Set(), ctx: null, mudo: false, volume: 0.8, saida: null, chiado: null, amb: null,

  ligar() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try { this.ctx = new C(); } catch { return; }
      const comp = this.ctx.createDynamicsCompressor();
      this.saida = this.ctx.createGain();
      this.saida.connect(comp).connect(this.ctx.destination);
      // Ruído branco reutilizado em passos, estática e impactos
      const n = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.chiado = buf;
      this.ambiente();
    }
    this.ctx.resume().catch(() => {});
    this.aplicarVolume();
  },
  aplicarVolume() { if (this.saida) this.saida.gain.setTargetAtTime(this.mudo ? 0 : this.volume, this.ctx.currentTime, 0.05); },
  reset() { for (const v of this.vozes) { try { v.stop(); } catch {} } this.vozes.clear(); this.tensao(0); },
  suspender() { this.ctx?.suspend().catch(() => {}); },
  desligar() { this.reset(); this.ctx?.close().catch(() => {}); this.ctx = null; this.saida = null; this.amb = null; this.chiado = null; },

  // Zumbido grave do complexo + camada de tensão que cresce com a detecção
  ambiente() {
    const c = this.ctx, filtro = c.createBiquadFilter(), base = c.createGain(), tensao = c.createGain(), lfo = c.createOscillator(), lfoG = c.createGain();
    filtro.type = 'lowpass'; filtro.frequency.value = 180; base.gain.value = 0.05; tensao.gain.value = 0;
    [55, 55.6, 82.4].forEach((f) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(filtro); o.start(); });
    lfo.frequency.value = 0.13; lfoG.gain.value = 60; lfo.connect(lfoG).connect(filtro.frequency); lfo.start();
    filtro.connect(base).connect(this.saida);
    const fT = c.createBiquadFilter(); fT.type = 'bandpass'; fT.frequency.value = 420; fT.Q.value = 6;
    [110, 116.5].forEach((f) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(fT); o.start(); });
    fT.connect(tensao).connect(this.saida);
    this.amb = { tensao, filtro };
  },
  // nivel de 0 a 1
  tensao(nivel) { if (this.amb) this.amb.tensao.gain.setTargetAtTime(nivel * 0.035, this.ctx.currentTime, 0.4); },

  // freq em Hz, dur em segundos, lado de -1 (esquerda) a 1 (direita)
  tom(freq, dur = 0.1, tipo = 'sine', vol = 0.1, lado = 0, fim = freq, atraso = 0) {
    if (!this.ctx || this.ctx.state !== 'running' || vol <= 0 || this.vozes.size >= 40) return;
    const t = this.ctx.currentTime + atraso;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain(), pan = this.ctx.createStereoPanner();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, fim), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    pan.pan.value = Math.max(-1, Math.min(1, lado));
    osc.connect(g).connect(pan).connect(this.saida);
    this.vozes.add(osc); osc.onended = () => { osc.disconnect(); g.disconnect(); pan.disconnect(); this.vozes.delete(osc); };
    osc.start(t); osc.stop(t + dur + 0.02);
  },
  // Rajada de ruído filtrado
  sopro(freq, dur = 0.08, vol = 0.1, tipo = 'bandpass', lado = 0, q = 1.2) {
    if (!this.ctx || this.ctx.state !== 'running' || vol <= 0 || this.vozes.size >= 40) return;
    const t = this.ctx.currentTime, src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(), pan = this.ctx.createStereoPanner();
    src.buffer = this.chiado; f.type = tipo; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    pan.pan.value = Math.max(-1, Math.min(1, lado));
    src.connect(f).connect(g).connect(pan).connect(this.saida);
    this.vozes.add(src); src.onended = () => { src.disconnect(); f.disconnect(); g.disconnect(); pan.disconnect(); this.vozes.delete(src); };
    src.start(t, Math.random() * 0.5, dur + 0.02);
  },

  passo(corre) { this.sopro(corre ? 520 : 380, 0.07, corre ? 0.16 : 0.1, 'lowpass'); this.tom(corre ? 95 : 80, 0.06, 'sine', 0.07, 0, 42); },
  passoGuarda(vol, lado) { this.tom(120, 0.09, 'triangle', vol * 1.4, lado, 55); this.sopro(900, 0.05, vol * 0.9, 'bandpass', lado); },
  alerta(nivel) { this.tom(330 + nivel * 160, 0.25, 'sawtooth', 0.07, 0, 220 + nivel * 160); this.tom(660 + nivel * 320, 0.2, 'square', 0.025, 0, 440, 0.05); },
  detectado() { this.tom(880, 0.12, 'square', 0.05, 0, 1320); this.sopro(3000, 0.12, 0.05, 'highpass'); },
  sirene() { this.tom(520, 0.45, 'sawtooth', 0.06, 0, 900); },
  hack() { [0, 1, 2, 3, 4].forEach((i) => this.tom(520 * 1.26 ** i, 0.09, 'square', 0.045, 0, 540 * 1.26 ** i, i * 0.045)); this.sopro(5200, 0.3, 0.05, 'highpass'); },
  acesso() { [523, 659, 784, 1047].forEach((f, i) => this.tom(f, 0.35, 'triangle', 0.09, 0, f, i * 0.09)); },
  erro() { this.tom(180, 0.28, 'sawtooth', 0.09, 0, 90); this.sopro(300, 0.2, 0.06); },
  nota(n) { this.tom([392, 494, 587, 784][n], 0.3, 'sine', 0.15); this.tom([392, 494, 587, 784][n] * 2, 0.2, 'triangle', 0.03); },
  net(ligou) { this.tom(ligou ? 240 : 1400, 0.22, 'sine', 0.06, 0, ligou ? 1400 : 240); this.sopro(4000, 0.18, 0.03, 'highpass'); },
  agachar(baixo) { this.sopro(baixo ? 240 : 420, 0.12, 0.07, 'lowpass'); },
  drone(lancou) { this.tom(lancou ? 140 : 520, 0.4, 'sawtooth', 0.04, 0, lancou ? 520 : 140); },
  isca() { this.sopro(1800, 0.1, 0.08); this.tom(1500, 0.5, 'sine', 0.05, 0, 700, 0.25); },
  blecaute() { this.tom(220, 1.1, 'sawtooth', 0.09, 0, 28); this.sopro(120, 0.9, 0.12, 'lowpass'); },
  laser() { this.tom(1900, 0.1, 'square', 0.035, 0, 1700); },
  extraido() { [784, 988, 1175].forEach((f, i) => this.tom(f, 0.3, 'sine', 0.08, 0, f, i * 0.07)); },
  vitoria() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tom(f, 0.6, 'triangle', 0.09, 0, f, i * 0.12)); },
  derrota() { [392, 330, 262, 196].forEach((f, i) => this.tom(f, 0.5, 'sawtooth', 0.07, 0, f * 0.97, i * 0.16)); },
  // Âncora: sons de combate
  golpe(tipo) {
    if (tipo === 'rapido') { this.sopro(2600, 0.09, 0.07, 'bandpass', 0, 0.8); this.tom(700, 0.06, 'square', 0.02, 0, 300); }
    else if (tipo === 'pesado') { this.sopro(900, 0.22, 0.1, 'bandpass', 0, 0.6); this.tom(160, 0.25, 'sawtooth', 0.06, 0, 60); }
    else if (tipo === 'disparo') { this.tom(2400, 0.14, 'square', 0.05, 0, 400); this.sopro(6000, 0.08, 0.05, 'highpass'); }
    else { this.tom(90, 0.6, 'sawtooth', 0.09, 0, 30); this.tom(1800, 0.4, 'sine', 0.05, 0, 200); this.sopro(4000, 0.5, 0.07, 'highpass'); }
  },
  acerto(critico, morto) {
    this.sopro(critico ? 700 : 1200, 0.09, 0.14, 'bandpass', 0, 1.5); this.tom(critico ? 110 : 180, 0.1, 'triangle', 0.1, 0, 50);
    this.tom(3200, 0.05, 'square', 0.025, 0, 2200);
    if (morto) { this.tom(240, 0.5, 'sawtooth', 0.06, 0, 40, 0.05); this.sopro(300, 0.35, 0.08, 'lowpass'); }
  },
  coleta() { [880, 1320].forEach((f, i) => this.tom(f, 0.12, 'sine', 0.06, 0, f * 1.02, i * 0.06)); },
  recarga() { this.tom(240, 0.06, 'square', 0.025, 0, 200); },
  clique() { this.tom(1200, 0.04, 'square', 0.03, 0, 900); },
  foco() { this.tom(2100, 0.025, 'sine', 0.02); }
};
