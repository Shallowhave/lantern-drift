// Lantern Drift — all sound is synthesized with WebAudio oscillators.
// No audio files, no network: every bleep is drawn from a few envelopes.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One short tone: frequency glides from `from` to `to` over `dur` seconds.
  function blip(from, to, dur, type, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    // Pickup pitch climbs with the combo, so a hot streak sounds hot.
    pickup(combo) {
      const base = 520 + Math.min(combo, 12) * 42;
      blip(base, base * 1.6, 0.12, 'sine', 0.16);
    },
    gold() {
      blip(660, 1320, 0.18, 'triangle', 0.2);
      blip(990, 1980, 0.22, 'sine', 0.12);
    },
    dash() {
      blip(300, 90, 0.16, 'sawtooth', 0.08);
    },
    hit() {
      blip(220, 55, 0.35, 'square', 0.18);
    },
    waveClear() {
      blip(523, 523, 0.1, 'triangle', 0.14);
      setTimeout(() => blip(659, 659, 0.1, 'triangle', 0.14), 90);
      setTimeout(() => blip(784, 784, 0.16, 'triangle', 0.16), 180);
    },
    gameOver() {
      blip(392, 392, 0.22, 'triangle', 0.16);
      setTimeout(() => blip(311, 311, 0.22, 'triangle', 0.16), 200);
      setTimeout(() => blip(233, 110, 0.5, 'triangle', 0.18), 400);
    },
    heart() {
      blip(440, 880, 0.25, 'sine', 0.16);
    },
  };
}
