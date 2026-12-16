// Tiny synthesized soundscape (no audio files). Muted by default.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Ambient drone: two detuned low sines through a slow-moving lowpass.
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.7;
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.16;
  filter.connect(droneGain).connect(master);
  [55, 82.4, 110.3].forEach((f, i) => {
    const o = ctx!.createOscillator();
    o.type = i === 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    o.detune.value = i * 4 - 4;
    const g = ctx!.createGain();
    g.gain.value = i === 2 ? 0.25 : 0.5;
    o.connect(g).connect(filter);
    o.start();
  });
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  return ctx;
}

export function setSound(on: boolean) {
  enabled = on;
  const c = ensure();
  if (!c || !master) return;
  if (on && c.state === 'suspended') c.resume();
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.linearRampToValueAtTime(on ? 0.5 : 0, c.currentTime + 0.8);
}

function blip(freq: number, dur: number, type: OscillatorType, vol: number, sweepTo?: number) {
  if (!enabled || !ctx || !master) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (sweepTo) o.frequency.exponentialRampToValueAtTime(sweepTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(master);
  o.start();
  o.stop(ctx.currentTime + dur + 0.05);
}

export const sfx = {
  tick: () => blip(1400, 0.05, 'sine', 0.05),
  whoosh: () => blip(180, 0.6, 'sine', 0.12, 620),
  close: () => blip(620, 0.4, 'sine', 0.08, 160),
};
