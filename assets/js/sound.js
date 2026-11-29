(() => {
  'use strict';

  const button = document.querySelector('[data-sound-toggle]');
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!button || typeof AudioContext !== 'function') return;
  const label = button.querySelector('[data-sound-label]') || button;

  const root = document.documentElement;
  const chords = {
    arrival: [146.832, 220, 329.628],
    perception: [146.832, 184.997, 246.942],
    practice: [138.591, 184.997, 220],
    work: [146.832, 195.998, 246.942],
    contact: [146.832, 184.997, 220]
  };
  const peak = .042;
  const attack = .75;
  const hold = .5;
  const decay = 2.0;
  const duration = attack + hold + decay;
  const settleDelay = 180;
  const readScene = () => Object.prototype.hasOwnProperty.call(chords, root.dataset.scene) ? root.dataset.scene : 'arrival';
  let enabled = false;
  let context = null;
  let filter = null;
  let voices = [];
  let envelope = null;
  let generation = 0;
  let request = 0;
  let scene = readScene();
  let lastPlayed = null;
  let pendingScene = null;
  let settleTimer = 0;
  let endTimer = 0;

  const updateButton = () => {
    label.textContent = enabled ? 'Sound on' : 'Sound off';
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Turn scene sound off' : 'Turn on warm scene chords & chimes';
  };
  const clearPending = () => {
    clearTimeout(settleTimer);
    settleTimer = 0;
    pendingScene = null;
    request += 1;
  };
  const silence = () => {
    clearTimeout(endTimer);
    endTimer = 0;
    const now = context?.currentTime || 0;
    voices.forEach(({ osc, overtone, gain, overGain }) => {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(0, now);
        overGain.gain.cancelScheduledValues(now);
        overGain.gain.setValueAtTime(0, now);
        osc.stop();
        overtone.stop();
      } catch {}
      try { osc.disconnect(); overtone.disconnect(); gain.disconnect(); overGain.disconnect(); } catch {}
    });
    voices = [];
    envelope = null;
  };
  const disable = (failed = false) => {
    enabled = false;
    generation += 1;
    clearPending();
    silence();
    const previous = context;
    context = null;
    filter = null;
    try { Promise.resolve(previous?.close()).catch(() => {}); } catch {}
    updateButton();
    if (failed) button.title = 'Sound could not start. You can try again.';
  };
  const ensureFilter = () => {
    if (!context) return null;
    if (!filter) {
      filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, context.currentTime);
      filter.Q.setValueAtTime(.7, context.currentTime);
      filter.connect(context.destination);
    }
    return filter;
  };
  const levelAt = now => {
    if (!envelope) return 0;
    const elapsed = Math.max(0, now - envelope.start);
    if (elapsed < attack) return envelope.from + (peak - envelope.from) * elapsed / attack;
    if (elapsed < attack + hold) return peak;
    return Math.max(0, peak * (1 - (elapsed - attack - hold) / decay));
  };
  const frequencyAt = (voice, now) => {
    const progress = Math.min(1, Math.max(0, (now - voice.start) / attack));
    return voice.from + (voice.to - voice.from) * progress;
  };
  const play = name => {
    if (!enabled || document.hidden || context?.state !== 'running') return;
    const now = context.currentTime;
    const frequencies = chords[name];
    const from = levelAt(now);
    const bus = ensureFilter();
    clearTimeout(endTimer);

    if (!voices.length) {
      frequencies.forEach((frequency, idx) => {
        const osc = context.createOscillator();
        const overtone = context.createOscillator();
        const gain = context.createGain();
        const overGain = context.createGain();
        const voice = { osc, overtone, gain, overGain, from: frequency, to: frequency, start: now };
        voices.push(voice);
        osc.type = 'sine';
        overtone.type = 'triangle';
        overtone.detune.setValueAtTime(idx % 2 ? 2.4 : -2.4, now);
        osc.frequency.setValueAtTime(frequency, now);
        overtone.frequency.setValueAtTime(frequency * 2, now);
        gain.gain.setValueAtTime(0, now);
        overGain.gain.setValueAtTime(0, now);
        osc.connect(gain);
        overtone.connect(overGain);
        gain.connect(bus);
        overGain.connect(bus);
        osc.start(now);
        overtone.start(now);
      });
    }

    // Retune the same three warm voices so quick scene changes blend instead of stacking.
    voices.forEach((voice, index) => {
      const frequency = frequencyAt(voice, now);
      voice.osc.frequency.cancelScheduledValues(now);
      voice.osc.frequency.setValueAtTime(frequency, now);
      voice.osc.frequency.linearRampToValueAtTime(frequencies[index], now + attack);
      voice.overtone.frequency.cancelScheduledValues(now);
      voice.overtone.frequency.setValueAtTime(frequency * 2, now);
      voice.overtone.frequency.linearRampToValueAtTime(frequencies[index] * 2, now + attack);
      voice.from = frequency;
      voice.to = frequencies[index];
      voice.start = now;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(from, now);
      voice.gain.gain.linearRampToValueAtTime(peak, now + attack);
      voice.gain.gain.setValueAtTime(peak, now + attack + hold);
      voice.gain.gain.linearRampToValueAtTime(0, now + duration);
      voice.overGain.gain.cancelScheduledValues(now);
      voice.overGain.gain.setValueAtTime(from * .16, now);
      voice.overGain.gain.linearRampToValueAtTime(peak * .16, now + attack);
      voice.overGain.gain.setValueAtTime(peak * .16, now + attack + hold);
      voice.overGain.gain.linearRampToValueAtTime(0, now + duration);
    });
    envelope = { start: now, from };
    lastPlayed = name;
    endTimer = setTimeout(silence, duration * 1000 + 80);
  };

  // Tactile opt-in micro-chimes for UI interactions (alignment, drawers, copy).
  const chime = (notes, step = .065, vol = .032, decayTime = .42) => {
    if (!enabled || document.hidden || context?.state !== 'running') return;
    const bus = ensureFilter();
    const now = context.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * step;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + .018);
      gain.gain.exponentialRampToValueAtTime(.0001, t + decayTime);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + decayTime + .03);
      osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch {} };
    });
  };

  window.addEventListener('grok:sound', event => {
    const kind = event?.detail?.kind;
    if (kind === 'align') chime([440, 587.33, 659.25], .07, .034, .75);
    else if (kind === 'tick') chime([523.25], 0, .022, .16);
    else if (kind === 'copy') chime([587.33, 880], .06, .03, .28);
  });

  const playPending = async () => {
    const next = pendingScene;
    pendingScene = null;
    settleTimer = 0;
    if (!enabled || document.hidden || !next || next === lastPlayed) return;
    const token = generation;
    const attempt = ++request;
    const audio = context;
    try {
      if (audio?.state !== 'running') await audio?.resume();
      if (document.hidden) {
        try { await audio?.suspend(); } catch {}
        return;
      }
      if (!enabled || token !== generation || attempt !== request || next !== scene) return;
      if (audio?.state !== 'running') throw new Error('Audio did not resume');
      play(next);
    } catch {
      if (enabled && token === generation && attempt === request) disable(true);
    }
  };
  const schedule = () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(playPending, settleDelay);
  };
  const observeScene = () => {
    const next = readScene();
    if (next === scene) return;
    scene = next;
    clearPending();
    if (!enabled || document.hidden || next === lastPlayed) return;
    pendingScene = next;
    schedule();
  };

  button.hidden = false;
  updateButton();
  button.addEventListener('click', async () => {
    if (enabled) { disable(); return; }
    enabled = true;
    const token = ++generation;
    clearPending();
    const attempt = request;
    scene = readScene();
    lastPlayed = null;
    updateButton();
    try {
      const audio = new AudioContext();
      context = audio;
      filter = null;
      if (audio.state !== 'running') await audio.resume();
      if (document.hidden) {
        try { await audio.suspend(); } catch {}
        return;
      }
      if (!enabled || token !== generation || attempt !== request) return;
      if (audio.state !== 'running') throw new Error('Audio did not resume');
      clearPending();
      scene = readScene();
      play(scene);
    } catch {
      if (enabled && token === generation) disable(true);
    }
  });

  if (typeof MutationObserver === 'function') {
    new MutationObserver(observeScene).observe(root, { attributes: true, attributeFilter: ['data-scene'] });
  }
  window.addEventListener('scroll', () => {
    observeScene();
    if (enabled && pendingScene) schedule();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    clearPending();
    scene = readScene();
    lastPlayed = scene;
    if (!document.hidden) return;
    silence();
    try { Promise.resolve(context?.suspend()).catch(() => {}); } catch {}
  });
  window.addEventListener('pagehide', () => disable());
})();
