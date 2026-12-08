/**
 * Procedural Web Audio API sound generator for authentic Loy Krathong ambiance
 * Completely offline, zero external audio asset files needed.
 */
export class AudioSynthesizer {
  private _ctx: AudioContext | null = null;
  private _isPlaying: boolean = false;
  private _musicInterval: number | null = null;
  private _waterNode: AudioNode | null = null;

  private _pentatonicScale: number[] = [
    523.25, 587.33, 659.25, 783.99, 880.0,
    1046.5, 1174.66, 1318.51, 1567.98, 1760.0
  ];

  constructor() {}

  private _initContext(): void {
    if (!this._ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this._ctx = new AudioCtx();
    }
    if (this._ctx.state === "suspended") {
      this._ctx.resume();
    }
  }

  public toggle(): boolean {
    this._initContext();
    if (this._isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  public start(): void {
    this._initContext();
    if (this._isPlaying || !this._ctx) return;
    this._isPlaying = true;
    this._startRiverWaterSound();
    this._startChimeMelody();
  }

  public stop(): void {
    this._isPlaying = false;
    if (this._musicInterval) {
      clearInterval(this._musicInterval);
      this._musicInterval = null;
    }
    if (this._waterNode && this._ctx) {
      this._waterNode.disconnect();
      this._waterNode = null;
    }
  }

  private _startRiverWaterSound(): void {
    if (!this._ctx) return;

    const bufferSize = this._ctx.sampleRate * 2;
    const noiseBuffer = this._ctx.createBuffer(1, bufferSize, this._ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const whiteNoise = this._ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = this._ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 380;
    filter.Q.value = 1.2;

    const gain = this._ctx.createGain();
    gain.gain.value = 0.22;

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this._ctx.destination);
    whiteNoise.start();

    this._waterNode = gain;
  }

  private _startChimeMelody(): void {
    this._musicInterval = window.setInterval(() => {
      if (!this._isPlaying || !this._ctx) return;
      if (Math.random() > 0.3) {
        const freq = this._pentatonicScale[Math.floor(Math.random() * this._pentatonicScale.length)];
        this.playChime(freq, 0.12, 1.8);
      }
    }, 1800);
  }

  public playChime(freq: number, volume: number = 0.15, duration: number = 1.5): void {
    if (!this._ctx || this._ctx.state !== "running") return;

    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, this._ctx.currentTime);

    gain.gain.setValueAtTime(volume, this._ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this._ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this._ctx.destination);

    osc.start();
    osc.stop(this._ctx.currentTime + duration);
  }

  public playExplosionSound(): void {
    if (!this._ctx || this._ctx.state !== "running") return;

    const bufferSize = this._ctx.sampleRate * 0.8;
    const noiseBuffer = this._ctx.createBuffer(1, bufferSize, this._ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this._ctx.sampleRate * 0.18));
    }

    const whiteNoise = this._ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = this._ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(220, this._ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(40, this._ctx.currentTime + 0.6);

    const gain = this._ctx.createGain();
    gain.gain.setValueAtTime(0.4, this._ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this._ctx.currentTime + 0.7);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this._ctx.destination);

    whiteNoise.start();
  }
}