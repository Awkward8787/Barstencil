import {
  eightOhEightSteps,
  hatSteps,
  keyRootMidi,
  midiToFreq,
  parseChord,
  stepDurationSeconds,
} from "../../shared/engine/production";
import type { BassPattern, HatDensity } from "../../shared/engine/types";

export interface PocketOptions {
  bpm: number;
  density: HatDensity;
  bass: BassPattern;
  key: string;
}

export interface PocketEngine {
  toggle: (options: PocketOptions) => Promise<boolean>;
  stop: () => void;
  playChord: (symbol: string) => Promise<void>;
  playing: () => boolean;
  setOptions: (options: Partial<PocketOptions>) => void;
  now: () => number;
}

export function createPocket(): PocketEngine {
  let context: AudioContext | null = null;
  let timer = 0;
  let next = 0;
  let step = 0;
  let active = false;
  let generation = 0;
  let hatBuffer: AudioBuffer | null = null;
  let options: PocketOptions = { bpm: 120, density: "sparse", bass: "backbeat", key: "C minor" };

  function audio(): AudioContext {
    if (!context) context = new AudioContext();
    return context;
  }

  function click(time: number, accent: boolean): void {
    const ctx = audio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = accent ? 1760 : 1180;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.18 : 0.08, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  function noise(ctx: AudioContext): AudioBuffer {
    if (hatBuffer && hatBuffer.sampleRate === ctx.sampleRate) return hatBuffer;
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.035));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      const fade = 1 - index / length;
      data[index] = (Math.random() * 2 - 1) * fade;
    }
    hatBuffer = buffer;
    return buffer;
  }

  function hat(time: number): void {
    const ctx = audio();
    const source = ctx.createBufferSource();
    source.buffer = noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(time);
    source.stop(time + 0.04);
  }

  function bassHit(time: number, frequency: number): void {
    const ctx = audio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency * 2, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency), time + 0.09);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.45, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.38);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.4);
  }

  function tick(): void {
    if (!active || !context) return;
    const perBar = options.density === "triplet" ? 12 : 16;
    const duration = stepDurationSeconds(options.bpm, options.density);
    const hats = new Set(hatSteps(options.density));
    const kicks = new Set(eightOhEightSteps(options.bass));
    const root = midiToFreq(keyRootMidi(options.key));
    const horizon = context.currentTime + 0.25;
    while (next < horizon) {
      const index = step % perBar;
      if (index % (options.density === "triplet" ? 3 : 4) === 0) click(next, index === 0);
      if (hats.has(index)) hat(next);
      if (kicks.has(index)) bassHit(next, root);
      next += duration;
      step += 1;
    }
    timer = window.setTimeout(tick, 50);
  }

  return {
    playing: () => active,
    now: () => audio().currentTime,
    setOptions: (nextOptions) => {
      options = { ...options, ...nextOptions };
    },
    stop: () => {
      generation += 1;
      active = false;
      window.clearTimeout(timer);
    },
    toggle: async (nextOptions) => {
      const turn = ++generation;
      options = nextOptions;
      const ctx = audio();
      if (ctx.state === "suspended") await ctx.resume();
      if (turn !== generation) return false;
      if (active) {
        active = false;
        window.clearTimeout(timer);
        return false;
      }
      next = ctx.currentTime + 0.05;
      step = 0;
      active = true;
      tick();
      return true;
    },
    playChord: async (symbol) => {
      const ctx = audio();
      if (ctx.state === "suspended") await ctx.resume();
      const chord = parseChord(symbol);
      const start = ctx.currentTime + 0.02;
      for (const frequency of chord.frequencies) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.07, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.2);
      }
    },
  };
}

export const pocket = createPocket();
