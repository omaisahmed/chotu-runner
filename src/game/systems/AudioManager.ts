// All audio is synthesised with the Web Audio API: no audio files to license or ship.
// Nothing plays (or even creates an AudioContext) until the player interacts with the page.

type Wave = OscillatorType;

class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noiseBuf: AudioBuffer | null = null;
  private sfxOn = true;
  private musicOn = true;
  private sfxVol = 0.8;
  private musicVol = 0.5;
  private timer: number | null = null;
  private nextTime = 0;
  private seq = 0;
  private playingMusic = false;

  /** Call from a user gesture. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.connect(this.master);
    this.applyVolumes();
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.playingMusic) this.startMusic();
  }

  get ready() {
    return !!this.ctx;
  }

  configure(o: { sfx: boolean; music: boolean; sfxVolume: number; musicVolume: number }) {
    this.sfxOn = o.sfx;
    this.musicOn = o.music;
    this.sfxVol = o.sfxVolume;
    this.musicVol = o.musicVolume;
    this.applyVolumes();
    if (this.ctx) {
      if (this.musicOn && this.playingMusic && this.timer === null) this.startMusic();
    }
  }
  private applyVolumes() {
    if (!this.ctx) return;
    this.sfxBus.gain.value = this.sfxOn ? this.sfxVol : 0;
    this.musicBus.gain.value = this.musicOn ? this.musicVol * 0.5 : 0;
  }

  private tone(freq: number, dur: number, type: Wave = "sine", vol = 0.3, slideTo?: number, delay = 0, bus?: GainNode) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  private noise(dur: number, vol = 0.2, freq = 1200, delay = 0, type: BiquadFilterType = "lowpass") {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  click() { this.tone(660, 0.07, "triangle", 0.18, 880); }
  confirm() { this.tone(520, 0.08, "triangle", 0.2); this.tone(780, 0.12, "triangle", 0.2, undefined, 0.07); }
  denied() { this.tone(200, 0.18, "square", 0.15, 120); }
  coin() { this.tone(988, 0.07, "square", 0.12); this.tone(1480, 0.16, "square", 0.12, undefined, 0.06); }
  milk() { [660, 830, 990, 1320].forEach((f, i) => this.tone(f, 0.12, "triangle", 0.2, undefined, i * 0.06)); }
  special() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.12, "triangle", 0.18, undefined, i * 0.05)); }
  jump() { this.tone(300, 0.2, "sine", 0.25, 700); }
  doubleJump() { this.tone(450, 0.2, "sine", 0.25, 1000); }
  land() { this.tone(110, 0.12, "sine", 0.3, 60); this.noise(0.08, 0.08, 500); }
  slide() { this.noise(0.4, 0.14, 1800, 0, "bandpass"); }
  step() { this.noise(0.04, 0.045, 700); }
  power() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.14, "square", 0.12, undefined, i * 0.06)); }
  powerEnd() { this.tone(500, 0.2, "triangle", 0.15, 250); }
  shieldBreak() { this.noise(0.3, 0.2, 2500, 0, "highpass"); this.tone(700, 0.25, "triangle", 0.2, 200); }
  hit() { this.noise(0.45, 0.35, 900); this.tone(140, 0.4, "sawtooth", 0.25, 50); }
  gameOver() { [440, 392, 330, 262].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.22, undefined, i * 0.2)); }
  record() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.16, "square", 0.12, undefined, i * 0.09)); }

  // ---- music: a cheerful looping C-major tune, scheduled with a short look-ahead
  startMusic() {
    this.playingMusic = true;
    if (!this.ctx || !this.musicOn || this.timer !== null) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }
  stopMusic() {
    this.playingMusic = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
  private schedule() {
    if (!this.ctx || !this.musicOn) return;
    if (this.ctx.state === "suspended") return;
    const spb = 60 / 128 / 2; // 8th notes at 128 bpm
    const mel = [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 7, 12, 9, 7, 9, 7, 5, 9, 12, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2, 0, -1];
    const bass = [0, 0, 5, 5, 7, 7, 0, 0];
    const C4 = 261.63;
    const hz = (s: number) => C4 * Math.pow(2, s / 12);
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      const i = this.seq % mel.length;
      const delay = Math.max(0, this.nextTime - this.ctx.currentTime);
      this.tone(hz(mel[i]), spb * 1.7, "triangle", 0.24, undefined, delay, this.musicBus);
      if (i % 4 === 0) this.tone(hz(bass[(i / 4) % bass.length] - 24), spb * 3.4, "sine", 0.4, undefined, delay, this.musicBus);
      if (i % 2 === 1) this.noiseAt(delay, spb * 0.4);
      this.seq++;
      this.nextTime += spb;
    }
  }
  private noiseAt(delay: number, dur: number) {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 6000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.musicBus);
    s.start(t);
    s.stop(t + dur + 0.02);
  }
}

export const audio = new AudioManager();
