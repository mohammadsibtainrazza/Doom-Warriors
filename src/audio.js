/**
 * DOOM WARRIORS Audio Engine
 * Wraps Web Audio API synthesis for zero-latency UI/combat/ambient layers
 * alongside existing Three.js Audio buffers, respecting browser autoplay rules
 * and user volume/mute settings.
 */
export class DoomAudioEngine {
  constructor(listener, initialSettings) {
    this.listener = listener;
    this.ctx = listener.context;
    this.muted = false;
    this.masterVol = initialSettings.master;
    this.musicVol = initialSettings.music;
    this.sfxVol = initialSettings.sfx;
    this.droneRunning = false;
    this.droneNodes = null;
    this.unlocked = false;

    this.applyMasterGain();
  }

  unlock() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.startAmbientDrone();
  }

  setVolumes(master, music, sfx) {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyMasterGain();
    if (this.droneNodes && this.ctx) {
      const target = this.muted ? 0 : this.masterVol * this.musicVol * 0.14;
      this.droneNodes.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.1);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    this.applyMasterGain();
    if (this.droneNodes && this.ctx) {
      const target = this.muted ? 0 : this.masterVol * this.musicVol * 0.14;
      this.droneNodes.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  applyMasterGain() {
    if (this.listener && this.listener.gain) {
      const val = this.muted ? 0 : this.masterVol;
      this.listener.setMasterVolume(val);
    }
  }

  getSfxLevel(mult = 1) {
    if (this.muted || !this.unlocked || !this.ctx) return 0;
    return this.masterVol * this.sfxVol * mult;
  }

  startAmbientDrone() {
    if (this.droneRunning || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.muted ? 0 : this.masterVol * this.musicVol * 0.14, now);
      gain.connect(this.ctx.destination);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);
      filter.connect(gain);

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(41.2, now); // low E1 rumble
      osc1.connect(filter);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(61.7, now); // eerie fifth drone
      osc2.connect(filter);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(55, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.start();
      osc2.start();
      lfo.start();

      this.droneNodes = { gain, filter, osc1, osc2, lfo };
      this.droneRunning = true;
    } catch {
      // Ignore if audio context blocked
    }
  }

  playUiHover() {
    const level = this.getSfxLevel(0.08);
    if (!level) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.04);
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playUiClick() {
    const level = this.getSfxLevel(0.18);
    if (!level) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
    g.gain.setValueAtTime(level * 0.7, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playShotPunch() {
    const level = this.getSfxLevel(0.16);
    if (!level) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.105);
  }

  playHitmarker(isKill = false) {
    const level = this.getSfxLevel(isKill ? 0.2 : 0.11);
    if (!level) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isKill ? 'sawtooth' : 'triangle';
    if (isKill) {
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(990, now + 0.045);
      g.gain.setValueAtTime(level, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } else {
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.035);
      g.gain.setValueAtTime(level, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }

  playExplosion(scale = 1) {
    const level = this.getSfxLevel(Math.min(0.28, 0.14 * scale));
    if (!level) return;
    const now = this.ctx.currentTime;
    const dur = Math.min(0.75, 0.35 * scale);
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    noise.start(now);
  }

  playBossSiren() {
    const level = this.getSfxLevel(0.24);
    if (!level) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.42;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185, t);
      osc.frequency.linearRampToValueAtTime(295, t + 0.18);
      osc.frequency.linearRampToValueAtTime(160, t + 0.38);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, t);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(level, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.41);
    }
  }

  playVictory() {
    const level = this.getSfxLevel(0.2);
    if (!level) return;
    const notes = [261.6, 329.6, 392.0, 523.3];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(level, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.66);
    });
  }

  playDefeat() {
    const level = this.getSfxLevel(0.22);
    if (!level) return;
    const notes = [196.0, 174.6, 130.8, 98.0];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);

      g.gain.setValueAtTime(level, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.56);
    });
  }
}
