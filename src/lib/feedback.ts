// Sound and vibration for answers, steps and games. One mute switch silences both.
import { useSyncExternalStore } from "react";
const KEY = "wq-sound";
const FILES = ["coin", "jump", "land", "fall"] as const;
type Clip = (typeof FILES)[number];
export type Feedback =
  | "correct"
  | "wrong"
  | "gem"
  | "step"
  | "land"
  | "lift"
  | "complete"
  | "tap"
  | "clunk"
  | "splash"
  | "hop"
  | "click"
  | "pair"
  | "pop"
  | "crack"
  | "bump";
let on = true;
let loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    on = window.localStorage.getItem(KEY) !== "off";
  } catch {
    on = true;
  }
}
export function getSoundOn() {
  load();
  return on;
}
export function setSoundOn(value: boolean) {
  load();
  on = value;
  try {
    window.localStorage.setItem(KEY, value ? "on" : "off");
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
  if (!value) {
    master?.gain.setTargetAtTime(0, ctx?.currentTime ?? 0, 0.01);
    if ("vibrate" in navigator) navigator.vibrate(0);
  } else master?.gain.setTargetAtTime(0.9, ctx?.currentTime ?? 0, 0.01);
  listeners.forEach((l) => l());
}
export function useSoundOn() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSoundOn,
    () => true,
  );
}
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<Clip, AudioBuffer>();
/** Call from a tap or key press: browsers only allow sound after one. */
export function primeAudio() {
  if (typeof window === "undefined" || !("AudioContext" in window)) return;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = getSoundOn() ? 0.9 : 0;
    const limiter = ctx.createDynamicsCompressor();
    master.connect(limiter).connect(ctx.destination);
    const audio = ctx;
    for (const name of FILES)
      fetch(`/audio/${name}.mp3`)
        .then((r) => r.arrayBuffer())
        .then((data) => audio.decodeAudioData(data))
        .then((buffer) => buffers.set(name, buffer))
        .catch(() => undefined);
  }
  if (ctx.state === "suspended") void ctx.resume();
}
function clip(name: Clip, gain = 1, rate = 1) {
  const buffer = buffers.get(name);
  if (!ctx || !master || !buffer) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.value = gain;
  source.connect(g).connect(master);
  source.start();
}
function tone(freq: number, at: number, length: number, gain: number) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = freq;
  const g = ctx.createGain();
  const start = ctx.currentTime + at;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(g).connect(master);
  osc.start(start);
  osc.stop(start + length + 0.05);
}
const VIBRATION: Record<Feedback, number | number[]> = {
  correct: 30,
  gem: 20,
  wrong: [40, 60, 40],
  step: 15,
  land: 25,
  lift: 20,
  complete: [30, 50, 30, 50, 90],
  tap: 8,
  clunk: 30,
  splash: [50, 40, 30],
  hop: 18,
  click: 25,
  pair: 22,
  pop: 18,
  crack: [60, 40, 60],
  bump: [80, 50, 80],
};
export function feedback(kind: Feedback) {
  if (typeof window === "undefined" || !getSoundOn()) return;
  if ("vibrate" in navigator) navigator.vibrate(VIBRATION[kind]);
  if (!ctx || ctx.state !== "running") return;
  if (kind === "correct") clip("coin", 0.8);
  else if (kind === "gem") clip("coin", 0.7, 1.18);
  else if (kind === "wrong") clip("fall", 0.45, 0.9);
  else if (kind === "step") clip("jump", 0.6);
  else if (kind === "land") clip("land", 0.8);
  else if (kind === "lift") clip("jump", 0.5, 1.35);
  else if (kind === "tap") tone(660, 0, 0.08, 0.08);
  else if (kind === "clunk") clip("land", 0.9, 0.7);
  else if (kind === "splash") clip("fall", 0.55, 0.7);
  else if (kind === "hop") clip("jump", 0.55, 1.15);
  else if (kind === "click") clip("land", 0.7, 1.5);
  else if (kind === "pair") clip("coin", 0.75, 1.3);
  else if (kind === "pop") clip("coin", 0.6, 1.5);
  else if (kind === "crack") clip("land", 0.9, 0.55);
  else if (kind === "bump") clip("fall", 0.7, 0.6);
  else [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.5, 0.2));
}
/**
 * Say English aloud with the device's own British voice. Silent when sound is muted;
 * returns whether anything was said, so a button can tell the learner why it stayed quiet.
 */
export function speak(text: string, slow = false) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  if (!getSoundOn()) return false;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = "en-GB";
  const british = window.speechSynthesis.getVoices().find((v) => v.lang === "en-GB");
  if (british) line.voice = british;
  line.rate = slow ? 0.7 : 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
  return true;
}
/** A sentence with a gap, as it should be read aloud. */
export function spoken(text: string) {
  return text.replace(/_{2,}/g, "blank");
}
/** Stops anything being read aloud. */
export function hush() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
