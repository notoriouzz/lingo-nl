// Alle geluiden worden live gesynthetiseerd met de Web Audio API (warm/houtachtig karakter).
let ctx, master;
let enabled = true, volume = 0.6;

/** Moet vanuit een klik/toets worden aangeroepen (autoplay-regels). */
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume(); // iOS kent ook 'interrupted' (na een telefoontje)
}
export function setVolume(v) { volume = v; if (master) master.gain.value = v; }
export function setEnabled(on) { enabled = on; }

const ready = () => enabled && ctx && ctx.state === 'running';

// Marimba-achtige toon: grondtoon + zachte 4e harmonische, snelle uitsterving.
function marimba(freq, t = 0, len = 0.5, gain = 0.5) {
  const now = ctx.currentTime + t;
  [[1, gain], [4, gain * 0.18], [10, gain * 0.05]].forEach(([mult, g]) => {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq * mult;
    a.gain.setValueAtTime(0.0001, now);
    a.gain.exponentialRampToValueAtTime(g, now + 0.006);
    a.gain.exponentialRampToValueAtTime(0.0001, now + len / mult ** 0.3);
    o.connect(a).connect(master);
    o.start(now);
    o.stop(now + len + 0.05);
  });
}

// Houtblok: korte ruisstoot door een bandfilter.
function knock(freq, t = 0, gain = 0.5, len = 0.06) {
  const now = ctx.currentTime + t;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  src.buffer = buf;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 6;
  a.gain.value = gain;
  src.connect(f).connect(a).connect(master);
  src.start(now);
}

function buzz(freq, t, len) {
  const now = ctx.currentTime + t;
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, now); o.frequency.linearRampToValueAtTime(freq * 0.9, now + len);
  f.type = 'lowpass'; f.frequency.value = 700;
  a.gain.setValueAtTime(0.0001, now);
  a.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
  a.gain.exponentialRampToValueAtTime(0.0001, now + len);
  o.connect(f).connect(a).connect(master);
  o.start(now); o.stop(now + len + 0.05);
}

const N = { C4: 261.6, E4: 329.6, G4: 392, A4: 440, C5: 523.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5 };

export const sfx = {
  key: () => ready() && knock(1800 + Math.random() * 300, 0, 0.6),
  back: () => ready() && knock(900, 0, 0.5),
  hit: () => ready() && marimba(N.C6, 0, 0.6, 0.45),
  near: () => ready() && marimba(N.G5, 0, 0.5, 0.35),
  miss: () => ready() && knock(320, 0, 0.9, 0.1),
  invalid: () => { if (ready()) { buzz(155, 0, 0.18); buzz(146, 0.2, 0.28); } },
  win: () => { if (ready()) [N.C5, N.E5, N.G5, N.C6, N.G5, N.C6].forEach((f, i) => marimba(f, i * 0.11 + (i > 3 ? 0.08 : 0), 0.7, 0.4)); },
  lose: () => { if (ready()) [N.A4, N.G4, N.E4, N.C4].forEach((f, i) => marimba(f, i * 0.2, 0.9, 0.38)); },
  hint: () => { if (ready()) { marimba(N.E5, 0, 0.4, 0.3); marimba(N.A5, 0.09, 0.5, 0.3); } },
};
