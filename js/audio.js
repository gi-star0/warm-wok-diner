(function () {
  window.WokDiner = window.WokDiner || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxBus = null;
      this.bgmBus = null;
      this.radioFilter = null;
      this.sfxMuted = false;
      this.bgmEnabled = true;
      this.bgmVolume = 0.65;
      this.sfxVolume = 0.85;
      this.station = 'fm1988'; // 'fm1988' | 'am720'
      this.noiseBuffer = null;

      this.flameGain = null;
      this.flameFilter = null;
      this.sizzleGain = null;
      this.sizzleFilter = null;
      this.crackleGain = null;
      this.bgmTimer = null;
      this.bgmStep = 0;
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      // 獨立 SFX 與復古收音機 BGM 匯流排
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxMuted ? 0 : this.sfxVolume * 0.78;
      this.sfxBus.connect(this.ctx.destination);

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = this.bgmEnabled ? this.bgmVolume * 0.36 : 0;

      // 台味復古收音機濾波鏈：微暖中頻帶通＋軟飽和
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 320;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2750;
      lp.Q.value = 0.85;

      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this._makeWarmTubeCurve(16);

      this.bgmBus.connect(hp).connect(lp).connect(shaper).connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(2.5);
      this._initLoops();
      this._startRadioLoop();
      return true;
    }

    _makeWarmTubeCurve(amount) {
      const n = 256;
      const curve = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
      }
      return curve;
    }

    _createNoiseBuffer(seconds) {
      const len = Math.floor(this.ctx.sampleRate * seconds);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.12) * 0.55;
      }
      return buf;
    }

    _initLoops() {
      // 爐火低頻呼呼聲
      const flameSrc = this.ctx.createBufferSource();
      flameSrc.buffer = this.noiseBuffer;
      flameSrc.loop = true;
      this.flameFilter = this.ctx.createBiquadFilter();
      this.flameFilter.type = 'lowpass';
      this.flameFilter.frequency.value = 260;
      this.flameGain = this.ctx.createGain();
      this.flameGain.gain.value = 0;
      flameSrc.connect(this.flameFilter).connect(this.flameGain).connect(this.sfxBus);
      flameSrc.start();

      // 油鍋滋啦高頻聲
      const sizzleSrc = this.ctx.createBufferSource();
      sizzleSrc.buffer = this.noiseBuffer;
      sizzleSrc.loop = true;
      this.sizzleFilter = this.ctx.createBiquadFilter();
      this.sizzleFilter.type = 'bandpass';
      this.sizzleFilter.frequency.value = 4200;
      this.sizzleFilter.Q.value = 0.9;
      this.sizzleGain = this.ctx.createGain();
      this.sizzleGain.gain.value = 0;
      sizzleSrc.connect(this.sizzleFilter).connect(this.sizzleGain).connect(this.sfxBus);
      sizzleSrc.start();

      // 復古收音機極輕微砂砂暖底噪
      const crackleSrc = this.ctx.createBufferSource();
      crackleSrc.buffer = this.noiseBuffer;
      crackleSrc.loop = true;
      const crackleFilter = this.ctx.createBiquadFilter();
      crackleFilter.type = 'bandpass';
      crackleFilter.frequency.value = 1650;
      crackleFilter.Q.value = 1.4;
      this.crackleGain = this.ctx.createGain();
      this.crackleGain.gain.value = 0.012;
      crackleSrc.connect(crackleFilter).connect(this.crackleGain).connect(this.bgmBus);
      crackleSrc.start();
    }

    updateCookingLoop(fireLevel, oilTemp, activityLevel, isKitchenActive) {
      if (!this.ctx || !this.flameGain) return;
      const now = this.ctx.currentTime;
      const factor = isKitchenActive && !this.sfxMuted ? 1 : 0.14;
      const targetFlame = fireLevel > 0 ? (0.025 + fireLevel * 0.03) * factor : 0;
      const targetFlameFreq = 180 + fireLevel * 115;
      const sizzleStrength = Math.max(0, (oilTemp - 0.24)) * (0.02 + activityLevel * 0.1) * factor;
      const targetSizzleFreq = 3200 + oilTemp * 2200 + activityLevel * 1400;

      this.flameGain.gain.setTargetAtTime(targetFlame, now, 0.08);
      this.flameFilter.frequency.setTargetAtTime(targetFlameFreq, now, 0.08);
      this.sizzleGain.gain.setTargetAtTime(Math.min(0.2, sizzleStrength), now, 0.07);
      this.sizzleFilter.frequency.setTargetAtTime(targetSizzleFreq, now, 0.08);
    }

    setSfxMuted(muted) {
      this.sfxMuted = muted;
      this._syncBusGains();
    }

    setSfxVolume(vol) {
      this.sfxVolume = Math.max(0, Math.min(1, vol));
      this._syncBusGains();
    }

    setBgmEnabled(enabled) {
      this.bgmEnabled = enabled;
      this._syncBusGains();
    }

    setBgmVolume(vol) {
      this.bgmVolume = Math.max(0, Math.min(1, vol));
      this._syncBusGains();
    }

    setRadioStation(st) {
      this.station = st === 'am720' ? 'am720' : 'fm1988';
      this.bgmStep = 0;
      // 轉台微沙聲
      this._radioStaticBlip();
    }

    _syncBusGains() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.sfxBus) {
        this.sfxBus.gain.setTargetAtTime(this.sfxMuted ? 0 : this.sfxVolume * 0.78, now, 0.05);
      }
      if (this.bgmBus) {
        this.bgmBus.gain.setTargetAtTime(this.bgmEnabled ? this.bgmVolume * 0.36 : 0, now, 0.08);
      }
    }

    _radioStaticBlip() {
      if (!this.ctx || !this.bgmEnabled) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      src.connect(bp).connect(g).connect(this.bgmBus);
      src.start(now);
      src.stop(now + 0.25);
    }

    _startRadioLoop() {
      if (this.bgmTimer) return;
      // 台味懷舊五聲音階老歌旋律（FM 1988 深夜老歌台：C大調五聲那卡西風）
      const fmMelody = [
        523.25, 659.25, 587.33, 523.25,
        440.00, 523.25, 440.00, 392.00,
        329.63, 392.00, 440.00, 523.25,
        587.33, 523.25, 440.00, 392.00
      ];
      const fmBass = [130.81, 164.81, 110.00, 130.81, 87.31, 110.00, 98.00, 123.47];
      const fmChords = [
        [261.63, 329.63, 392.00], // C
        [220.00, 261.63, 329.63], // Am
        [174.61, 220.00, 261.63], // F
        [196.00, 246.94, 293.66]  // G
      ];

      // AM 720 巷口吉他台：木吉他分解和弦
      const amArp = [
        196.00, 246.94, 293.66, 392.00,
        164.81, 196.00, 246.94, 329.63,
        130.81, 164.81, 196.00, 261.63,
        146.83, 196.00, 220.00, 293.66
      ];

      this.bgmTimer = window.setInterval(() => {
        if (!this.ctx || !this.bgmEnabled || this.ctx.state !== 'running') return;
        const step = this.bgmStep++;
        const now = this.ctx.currentTime;

        if (this.station === 'fm1988') {
          // 復古顫音風琴／電鋼琴主旋律
          const melFreq = fmMelody[step % fmMelody.length];
          this._playBgmNote(melFreq, 'triangle', 0.42, 0.085, true, now);

          // 兩拍一次低音＋輕爵士和弦＋柔和刷鼓
          if (step % 2 === 0) {
            const bassFreq = fmBass[(step / 2) % fmBass.length];
            this._playBgmNote(bassFreq, 'sine', 0.72, 0.09, false, now);
            const chord = fmChords[Math.floor(step / 4) % fmChords.length];
            chord.forEach((f, idx) => {
              this._playBgmNote(f, 'sine', 0.9, 0.028, false, now + idx * 0.03);
            });
          } else {
            // 輕柔懷舊刷鈸節奏
            this._playBrushTick(now);
          }
        } else {
          // AM 720 暖夜木吉他分解音
          const gFreq = amArp[step % amArp.length];
          this._playBgmNote(gFreq, 'triangle', 0.55, 0.08, false, now);
          if (step % 4 === 0) {
            this._playBgmNote(gFreq * 0.5, 'sine', 1.2, 0.085, false, now);
          }
        }
      }, 480);
    }

    _playBgmNote(freq, type, dur, vol, vibrato, start) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      if (vibrato) {
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.value = 5.2;
        lfoGain.gain.value = 2.6;
        lfo.connect(lfoGain).connect(osc.frequency);
        lfo.start(start);
        lfo.stop(start + dur + 0.05);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(this.bgmBus);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    }

    _playBrushTick(start) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.025, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
      src.connect(hp).connect(g).connect(this.bgmBus);
      src.start(start);
      src.stop(start + 0.12);
    }

    _noiseBurst(duration, filterType, freqStart, freqEnd, volume) {
      if (!this.ensureContext() || this.sfxMuted) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter).connect(gain).connect(this.sfxBus);
      src.start(now);
      src.stop(now + duration + 0.03);
    }

    _tone(freq, freqEnd, duration, type, volume, delay = 0) {
      if (!this.ensureContext() || this.sfxMuted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd && freqEnd !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain).connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    testAudio() {
      this.ensureContext();
      this.delighted();
    }

    doorChime() {
      this._tone(880, 880, 0.38, 'triangle', 0.12, 0);
      this._tone(1174.66, 1174.66, 0.52, 'sine', 0.11, 0.11);
    }

    ignite() {
      this._tone(140, 75, 0.08, 'square', 0.09, 0);
      this._noiseBurst(0.24, 'lowpass', 900, 280, 0.2);
    }

    dropIngredient() {
      this._tone(160, 85, 0.12, 'sine', 0.15, 0);
      this._noiseBurst(0.4, 'bandpass', 4200, 2800, 0.24);
    }

    sauceSizzle() {
      this._noiseBurst(0.88, 'highpass', 2400, 5600, 0.3);
      this._tone(210, 130, 0.16, 'triangle', 0.09, 0);
    }

    wokToss() {
      this._tone(520, 390, 0.09, 'triangle', 0.1, 0);
      this._noiseBurst(0.38, 'bandpass', 1800, 4800, 0.26);
    }

    plateServe() {
      this._tone(740, 620, 0.12, 'sine', 0.14, 0);
      this._tone(1480, 1320, 0.08, 'triangle', 0.06, 0.01);
      this._noiseBurst(0.22, 'highpass', 3000, 3800, 0.08);
    }

    chopsticks() {
      this._tone(960, 780, 0.05, 'triangle', 0.08, 0);
      this._tone(1120, 880, 0.05, 'triangle', 0.07, 0.08);
    }

    delighted() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, f, 0.42, 'sine', 0.09, i * 0.07);
      });
    }

    coinTip() {
      this._tone(1568, 1568, 0.18, 'sine', 0.11, 0);
      this._tone(2093, 2093, 0.26, 'sine', 0.1, 0.06);
    }

    dumpTrash() {
      this._tone(120, 55, 0.18, 'sawtooth', 0.11, 0);
      this._noiseBurst(0.22, 'lowpass', 700, 220, 0.15);
    }

    shutterClose() {
      this._noiseBurst(0.65, 'lowpass', 420, 140, 0.24);
      this._tone(95, 58, 0.55, 'sawtooth', 0.07, 0.04);
    }

    shutterOpen() {
      this._noiseBurst(0.55, 'lowpass', 180, 520, 0.2);
      this._tone(293.66, 440, 0.32, 'triangle', 0.08, 0.12);
    }

    notebookFlip() {
      this._noiseBurst(0.14, 'bandpass', 1800, 2600, 0.12);
    }

    stampUnlock() {
      this._tone(220, 110, 0.14, 'triangle', 0.16, 0);
      this._tone(587.33, 880, 0.32, 'sine', 0.11, 0.09);
    }
  }

  window.WokDiner.Audio = new SoundEngine();
})();
