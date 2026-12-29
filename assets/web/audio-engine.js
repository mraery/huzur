/**
 * Huzur v3.0 - 8 Katmanlı Gerçek Zamanlı Web Audio API Ses Motoru
 * Harici ses dosyası indirmeden, %100 çevrimdışı olarak saf Web Audio API ile
 * kamp ateşi, cırcır böcekleri, akan su, orman rüzgarı, 432Hz piyano,
 * okyanus dalgaları, Tibet çanağı ve 6Hz Theta binaural dalgalar üretir.
 */

class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.isPlaying = false;
    this.masterVolume = 0.78;
    this.activePreset = null;

    this.channelOrder = [
      'campfire',
      'crickets',
      'water',
      'wind',
      'piano',
      'ocean',
      'bowl',
      'binaural'
    ];

    this.channelMultipliers = {
      campfire: 0.36,
      crickets: 0.24,
      water: 0.40,
      wind: 0.34,
      piano: 0.36,
      ocean: 0.48,
      bowl: 0.40,
      binaural: 0.16
    };

    // Kanal ses seviyeleri (0.0 - 1.0)
    this.volumes = {
      campfire: 0.6,
      crickets: 0.5,
      water: 0.5,
      wind: 0.45,
      piano: 0.5,
      ocean: 0.45,
      bowl: 0.35,
      binaural: 0.35
    };

    this.activeChannels = {
      campfire: false,
      crickets: false,
      water: false,
      wind: false,
      piano: false,
      ocean: false,
      bowl: false,
      binaural: false
    };

    this.nodes = {};
    this._sleepInterval = null;
    this._sleepRemainingSeconds = 0;
  }

  async initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.82;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  _createBrownNoiseBuffer(durationSec, scale = 3.0) {
    const bufferSize = this.ctx.sampleRate * durationSec;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= scale;
    }
    return buffer;
  }

  _createPinkNoiseBuffer(durationSec) {
    const bufferSize = this.ctx.sampleRate * durationSec;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // 1. KAMP ATEŞİ & SICAK ÇITIRTI
  _startCampfire() {
    if (!this.ctx || this.nodes.campfire) return;

    const fireNoise = this.ctx.createBufferSource();
    fireNoise.buffer = this._createBrownNoiseBuffer(4, 2.8);
    fireNoise.loop = true;

    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.setValueAtTime(260, this.ctx.currentTime);

    const fireRumbleGain = this.ctx.createGain();
    fireRumbleGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    fireRumbleGain.gain.linearRampToValueAtTime(
      this.volumes.campfire * this.channelMultipliers.campfire,
      this.ctx.currentTime + 0.5
    );

    fireNoise.connect(fireFilter);
    fireFilter.connect(fireRumbleGain);
    fireRumbleGain.connect(this.masterGain);
    fireNoise.start();

    const crackleInterval = setInterval(() => {
      if (!this.activeChannels.campfire || !this.ctx) return;
      this._playFireCrackle();
      if (Math.random() > 0.62) this._playFireCrackle();
    }, 185);

    this.nodes.campfire = {
      sources: [fireNoise],
      gain: fireRumbleGain,
      interval: crackleInterval
    };
  }

  _playFireCrackle() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + Math.random() * 0.08;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.035);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const crackle = this.ctx.createBufferSource();
    crackle.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800 + Math.random() * 3200, now);
    filter.Q.setValueAtTime(4.0, now);

    const gain = this.ctx.createGain();
    const isSnap = Math.random() > 0.85;
    const amp = (isSnap ? 0.34 : 0.12) * this.volumes.campfire;
    gain.gain.setValueAtTime(Math.max(0.0001, amp), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    crackle.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    crackle.start(now);
    crackle.stop(now + 0.04);
  }

  _stopCampfire() {
    if (this.nodes.campfire) {
      if (this.nodes.campfire.interval) clearInterval(this.nodes.campfire.interval);
      this.nodes.campfire.sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
      if (this.nodes.campfire.gain) this.nodes.campfire.gain.disconnect();
      this.nodes.campfire = null;
    }
  }

  // 2. CIRCIR BÖCEKLERİ (GECE ORMANI)
  _startCrickets() {
    if (!this.ctx || this.nodes.crickets) return;

    const cricketsGain = this.ctx.createGain();
    cricketsGain.gain.setValueAtTime(
      this.volumes.crickets * this.channelMultipliers.crickets,
      this.ctx.currentTime
    );
    cricketsGain.connect(this.masterGain);

    const chirpInterval = setInterval(() => {
      if (!this.activeChannels.crickets || !this.ctx) return;
      this._playCricketChirp(cricketsGain);
    }, 1250);

    this.nodes.crickets = {
      gain: cricketsGain,
      interval: chirpInterval
    };
  }

  _playCricketChirp(targetGainNode) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const count = 3 + Math.floor(Math.random() * 3);
    const baseFreq = 4500 + Math.random() * 320;

    for (let i = 0; i < count; i++) {
      const startTime = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq + Math.random() * 80, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.085, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);

      osc.connect(gain);
      gain.connect(targetGainNode);

      osc.start(startTime);
      osc.stop(startTime + 0.06);
    }
  }

  _stopCrickets() {
    if (this.nodes.crickets) {
      if (this.nodes.crickets.interval) clearInterval(this.nodes.crickets.interval);
      if (this.nodes.crickets.gain) this.nodes.crickets.gain.disconnect();
      this.nodes.crickets = null;
    }
  }

  // 3. YAĞMUR & AKAN DERE
  _startWater() {
    if (!this.ctx || this.nodes.water) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createBrownNoiseBuffer(5, 3.4);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.28, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(140, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(860, this.ctx.currentTime);
    bandpass.Q.setValueAtTime(1.8, this.ctx.currentTime);

    const waterGain = this.ctx.createGain();
    waterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    waterGain.gain.linearRampToValueAtTime(
      this.volumes.water * this.channelMultipliers.water,
      this.ctx.currentTime + 0.6
    );

    noise.connect(filter);
    filter.connect(bandpass);
    bandpass.connect(waterGain);
    filter.connect(waterGain);
    waterGain.connect(this.masterGain);

    noise.start();
    lfo.start();

    const dropInterval = setInterval(() => {
      if (!this.activeChannels.water || !this.ctx) return;
      if (Math.random() > 0.42) this._playWaterDrop();
    }, 1750);

    this.nodes.water = {
      sources: [noise, lfo],
      gain: waterGain,
      interval: dropInterval
    };
  }

  _playWaterDrop() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    const baseFreq = 900 + Math.random() * 800;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq + 380, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, this.volumes.water * 0.08), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.26);
  }

  _stopWater() {
    if (this.nodes.water) {
      if (this.nodes.water.interval) clearInterval(this.nodes.water.interval);
      this.nodes.water.sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
      if (this.nodes.water.gain) this.nodes.water.gain.disconnect();
      this.nodes.water = null;
    }
  }

  // 4. ORMAN RÜZGARI & YAPRAK HIŞIRTISI (YENİ)
  _startWind() {
    if (!this.ctx || this.nodes.wind) return;

    const pinkNoise = this.ctx.createBufferSource();
    pinkNoise.buffer = this._createPinkNoiseBuffer(6);
    pinkNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.4, this.ctx.currentTime);

    // Yavaş nefes gibi esen rüzgar modülasyonu (240 Hz - 800 Hz arası güvenli aralık)
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.085, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(260, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const windGain = this.ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    windGain.gain.linearRampToValueAtTime(
      this.volumes.wind * this.channelMultipliers.wind,
      this.ctx.currentTime + 0.8
    );

    pinkNoise.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.masterGain);

    pinkNoise.start();
    lfo.start();

    this.nodes.wind = {
      sources: [pinkNoise, lfo],
      gain: windGain
    };
  }

  _stopWind() {
    if (this.nodes.wind) {
      this.nodes.wind.sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
      if (this.nodes.wind.gain) this.nodes.wind.gain.disconnect();
      this.nodes.wind = null;
    }
  }

  // 5. MEDİTATİF 432Hz PİYANO
  _startPiano() {
    if (!this.ctx || this.nodes.piano) return;

    const delay = this.ctx.createDelay();
    delay.delayTime.setValueAtTime(0.5, this.ctx.currentTime);
    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.42, this.ctx.currentTime);
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1550, this.ctx.currentTime);

    delay.connect(feedback);
    feedback.connect(delayFilter);
    delayFilter.connect(delay);

    const pianoGain = this.ctx.createGain();
    pianoGain.gain.setValueAtTime(
      this.volumes.piano * this.channelMultipliers.piano,
      this.ctx.currentTime
    );

    delay.connect(pianoGain);
    pianoGain.connect(this.masterGain);

    const chordProgressions = [
      [256.87, 323.63, 384.87, 484.90], // Cmaj7 (432Hz akort)
      [216.00, 256.87, 323.63, 484.90], // Am9
      [171.43, 216.00, 256.87, 323.63], // Fmaj7
      [192.43, 256.87, 288.33, 384.87], // Gsus4
      [242.45, 305.47, 363.27, 432.00]  // Em7
    ];

    let chordIndex = 0;

    const playNextChord = () => {
      if (!this.activeChannels.piano || !this.ctx) return;
      const chord = chordProgressions[chordIndex % chordProgressions.length];
      chordIndex++;

      chord.forEach((freq, noteIdx) => {
        const offset = noteIdx * (0.18 + Math.random() * 0.08);
        this._playPianoNote(freq, offset, delay, pianoGain);
      });
    };

    playNextChord();
    const interval = setInterval(playNextChord, 5200);

    this.nodes.piano = {
      gain: pianoGain,
      delay: delay,
      interval: interval
    };
  }

  _playPianoNote(freq, delayOffset, delayNode, mainGainNode) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delayOffset;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.085, now + 0.08);
    noteGain.gain.exponentialRampToValueAtTime(0.02, now + 1.2);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);

    osc1.connect(noteGain);
    osc2.connect(noteGain);

    noteGain.connect(mainGainNode);
    noteGain.connect(delayNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 4.6);
    osc2.stop(now + 4.6);
  }

  _stopPiano() {
    if (this.nodes.piano) {
      if (this.nodes.piano.interval) clearInterval(this.nodes.piano.interval);
      if (this.nodes.piano.gain) this.nodes.piano.gain.disconnect();
      if (this.nodes.piano.delay) this.nodes.piano.delay.disconnect();
      this.nodes.piano = null;
    }
  }

  // 6. SAKİN OKYANUS DALGALARI (DÜZELTİLMİŞ GÜVENLİ FİLTRE MODÜLASYONU)
  _startOcean() {
    if (!this.ctx || this.nodes.ocean) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createPinkNoiseBuffer(6);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    // Güvenli merkez frekans (420 Hz ± 220 Hz => 200-640 Hz, asla negatif olmaz)
    filter.frequency.setValueAtTime(420, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.11, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(220, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const oceanGain = this.ctx.createGain();
    oceanGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    oceanGain.gain.linearRampToValueAtTime(
      this.volumes.ocean * this.channelMultipliers.ocean,
      this.ctx.currentTime + 0.8
    );

    noise.connect(filter);
    filter.connect(oceanGain);
    oceanGain.connect(this.masterGain);

    noise.start();
    lfo.start();

    this.nodes.ocean = {
      sources: [noise, lfo],
      gain: oceanGain
    };
  }

  _stopOcean() {
    if (this.nodes.ocean) {
      this.nodes.ocean.sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
      if (this.nodes.ocean.gain) this.nodes.ocean.gain.disconnect();
      this.nodes.ocean = null;
    }
  }

  // 7. TİBET ŞİFA ÇANAĞI (SINGING BOWL)
  _startBowl() {
    if (!this.ctx || this.nodes.bowl) return;

    const bowlGain = this.ctx.createGain();
    bowlGain.gain.setValueAtTime(
      this.volumes.bowl * this.channelMultipliers.bowl,
      this.ctx.currentTime
    );
    bowlGain.connect(this.masterGain);

    const playBowl = () => {
      if (!this.activeChannels.bowl || !this.ctx) return;
      this._strikeBowl(bowlGain);
    };

    playBowl();
    const interval = setInterval(playBowl, 9000);

    this.nodes.bowl = {
      gain: bowlGain,
      interval: interval
    };
  }

  _strikeBowl(targetGain) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs = [432.0, 434.2, 864.0, 1296.5];
    const amplitudes = [0.25, 0.22, 0.08, 0.04];

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amplitudes[idx], now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 8.5);

      osc.connect(gain);
      gain.connect(targetGain);

      osc.start(now);
      osc.stop(now + 8.8);
    });
  }

  _stopBowl() {
    if (this.nodes.bowl) {
      if (this.nodes.bowl.interval) clearInterval(this.nodes.bowl.interval);
      if (this.nodes.bowl.gain) this.nodes.bowl.gain.disconnect();
      this.nodes.bowl = null;
    }
  }

  // 8. 432Hz / 6Hz THETA BİNAURAL DALGALAR (YENİ - DERİN MEDİTASYON & UYKU)
  _startBinaural() {
    if (!this.ctx || this.nodes.binaural) return;

    const oscLeft = this.ctx.createOscillator();
    const oscRight = this.ctx.createOscillator();
    const merger = this.ctx.createChannelMerger(2);

    // Sol kulak 216 Hz, Sağ kulak 222 Hz => Beyinde 6 Hz Theta huzur ritmi
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(216.0, this.ctx.currentTime);

    oscRight.type = 'sine';
    oscRight.frequency.setValueAtTime(222.0, this.ctx.currentTime);

    const binauralGain = this.ctx.createGain();
    binauralGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    binauralGain.gain.linearRampToValueAtTime(
      this.volumes.binaural * this.channelMultipliers.binaural,
      this.ctx.currentTime + 1.2
    );

    oscLeft.connect(merger, 0, 0);
    oscRight.connect(merger, 0, 1);
    merger.connect(binauralGain);
    binauralGain.connect(this.masterGain);

    oscLeft.start();
    oscRight.start();

    this.nodes.binaural = {
      sources: [oscLeft, oscRight],
      gain: binauralGain,
      merger: merger
    };
  }

  _stopBinaural() {
    if (this.nodes.binaural) {
      this.nodes.binaural.sources.forEach(s => {
        try { s.stop(); s.disconnect(); } catch (e) {}
      });
      if (this.nodes.binaural.merger) this.nodes.binaural.merger.disconnect();
      if (this.nodes.binaural.gain) this.nodes.binaural.gain.disconnect();
      this.nodes.binaural = null;
    }
  }

  // Kanal Aç / Kapat
  async toggleChannel(channelName) {
    await this.initContext();
    this.activePreset = null;
    this.activeChannels[channelName] = !this.activeChannels[channelName];

    if (this.activeChannels[channelName]) {
      this._startChannel(channelName);
    } else {
      this._stopChannel(channelName);
    }

    this._updateOverallPlayingState();
    return this.activeChannels[channelName];
  }

  setChannelState(channelName, isActive) {
    if (this.activeChannels[channelName] === isActive) return;
    this.activeChannels[channelName] = isActive;
    if (isActive) {
      this._startChannel(channelName);
    } else {
      this._stopChannel(channelName);
    }
    this._updateOverallPlayingState();
  }

  _startChannel(name) {
    switch (name) {
      case 'campfire': this._startCampfire(); break;
      case 'crickets': this._startCrickets(); break;
      case 'water': this._startWater(); break;
      case 'wind': this._startWind(); break;
      case 'piano': this._startPiano(); break;
      case 'ocean': this._startOcean(); break;
      case 'bowl': this._startBowl(); break;
      case 'binaural': this._startBinaural(); break;
    }
  }

  _stopChannel(name) {
    switch (name) {
      case 'campfire': this._stopCampfire(); break;
      case 'crickets': this._stopCrickets(); break;
      case 'water': this._stopWater(); break;
      case 'wind': this._stopWind(); break;
      case 'piano': this._stopPiano(); break;
      case 'ocean': this._stopOcean(); break;
      case 'bowl': this._stopBowl(); break;
      case 'binaural': this._stopBinaural(); break;
    }
  }

  setChannelVolume(channelName, value) {
    const numVal = Math.max(0, Math.min(1, parseFloat(value) || 0));
    this.volumes[channelName] = numVal;
    if (this.nodes[channelName] && this.nodes[channelName].gain && this.ctx) {
      const multiplier = this.channelMultipliers[channelName] || 0.35;
      this.nodes[channelName].gain.gain.setTargetAtTime(
        numVal * multiplier,
        this.ctx.currentTime,
        0.06
      );
    }
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.06);
    }
  }

  // Hazır Ambiyans Şablonları (Presets)
  async applyPreset(presetName) {
    await this.initContext();
    const presets = {
      kamp: {
        campfire: 0.8, crickets: 0.45, water: 0.0, wind: 0.35, piano: 0.2, ocean: 0.0, bowl: 0.0, binaural: 0.0,
        active: ['campfire', 'crickets', 'wind']
      },
      gece: {
        campfire: 0.25, crickets: 0.75, water: 0.15, wind: 0.4, piano: 0.38, ocean: 0.0, bowl: 0.0, binaural: 0.3,
        active: ['crickets', 'wind', 'piano', 'binaural']
      },
      yagmur: {
        campfire: 0.0, crickets: 0.0, water: 0.85, wind: 0.45, piano: 0.48, ocean: 0.0, bowl: 0.0, binaural: 0.0,
        active: ['water', 'wind', 'piano']
      },
      piyano: {
        campfire: 0.0, crickets: 0.0, water: 0.2, wind: 0.25, piano: 0.85, ocean: 0.0, bowl: 0.0, binaural: 0.0,
        active: ['piano', 'wind']
      },
      okyanus: {
        campfire: 0.0, crickets: 0.0, water: 0.0, wind: 0.3, piano: 0.3, ocean: 0.82, bowl: 0.0, binaural: 0.0,
        active: ['ocean', 'wind', 'piano']
      },
      zen: {
        campfire: 0.0, crickets: 0.0, water: 0.35, wind: 0.2, piano: 0.35, ocean: 0.0, bowl: 0.7, binaural: 0.35,
        active: ['bowl', 'water', 'binaural']
      },
      theta: {
        campfire: 0.0, crickets: 0.0, water: 0.0, wind: 0.35, piano: 0.4, ocean: 0.0, bowl: 0.0, binaural: 0.7,
        active: ['binaural', 'piano', 'wind']
      },
      sessiz: {
        campfire: 0, crickets: 0, water: 0, wind: 0, piano: 0, ocean: 0, bowl: 0, binaural: 0,
        active: []
      }
    };

    const target = presets[presetName];
    if (!target) return;

    this.activePreset = presetName === 'sessiz' ? null : presetName;
    this.channelOrder.forEach(ch => {
      this.setChannelVolume(ch, target[ch]);
      this.setChannelState(ch, target.active.includes(ch));
    });
  }

  stopAll() {
    this.activePreset = null;
    this.channelOrder.forEach(ch => this.setChannelState(ch, false));
  }

  async toggleAll() {
    await this.initContext();
    if (this.isPlaying) {
      this.stopAll();
    } else {
      await this.applyPreset('kamp');
    }
  }

  getActiveChannelCount() {
    return this.channelOrder.filter(ch => this.activeChannels[ch]).length;
  }

  _updateOverallPlayingState() {
    this.isPlaying = Object.values(this.activeChannels).some(v => v === true);
  }

  // Meditasyon & Zamanlayıcı Çanı (Zen Gong)
  async strikeBell() {
    await this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [384.0, 432.0, 576.0, 864.0, 1152.0];
    const amplitudes = [0.32, 0.42, 0.22, 0.11, 0.05];

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amplitudes[idx], now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 6.2);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 6.5);
    });
  }

  // Adım geçişi için yumuşak kristal çan
  async playStepChime() {
    await this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(648.0, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 1.9);
  }

  // Nefes fazı geçişleri için yumuşak sesli işaret
  async playBreathCue(type) {
    await this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    if (type === 'inhale') {
      osc.frequency.setValueAtTime(324, now);
      osc.frequency.exponentialRampToValueAtTime(432, now + 0.45);
    } else if (type === 'hold') {
      osc.frequency.setValueAtTime(486, now);
    } else if (type === 'exhale') {
      osc.frequency.setValueAtTime(432, now);
      osc.frequency.exponentialRampToValueAtTime(288, now + 0.55);
    } else {
      osc.frequency.setValueAtTime(256, now);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.8);
  }

  // Canlı geri sayımlı Uyku Zamanlayıcısı (kademeli fade-out)
  setSleepTimer(minutes, onFinish, onTick) {
    this.cancelSleepTimer();
    if (!minutes || minutes <= 0) {
      if (onTick) onTick(0);
      return;
    }

    this._sleepRemainingSeconds = minutes * 60;
    if (onTick) onTick(this._sleepRemainingSeconds);

    this._sleepInterval = setInterval(() => {
      this._sleepRemainingSeconds--;
      if (onTick) onTick(Math.max(0, this._sleepRemainingSeconds));

      if (this._sleepRemainingSeconds <= 0) {
        this.cancelSleepTimer();
        if (this.masterGain && this.ctx) {
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
          this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 4.5);
        }
        setTimeout(() => {
          this.stopAll();
          if (this.masterGain && this.ctx) {
            this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
          }
          if (onFinish) onFinish();
        }, 4800);
      }
    }, 1000);
  }

  cancelSleepTimer() {
    if (this._sleepInterval) {
      clearInterval(this._sleepInterval);
      this._sleepInterval = null;
    }
    this._sleepRemainingSeconds = 0;
  }

  getVisualizerData() {
    if (!this.analyser) return new Uint8Array(0);
    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);
    return dataArray;
  }
}

window.audioEngine = new AmbientAudioEngine();
