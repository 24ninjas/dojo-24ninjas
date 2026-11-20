/*
 * End-of-phase alert: a short chime made with Web Audio (no sound file to download,
 * works offline) plus vibration. Only while Dojo is open: no background alerts (FR-04).
 */

let ctx: AudioContext | null = null;

/** Call from a tap (Start): browsers only allow audio that a user gesture unlocked. */
export function unlockAudio() {
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    // No audio on this device; vibration still works.
  }
}

function tone(freq: number, startAt: number, dur: number) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.3, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.05);
}

/** Rising chime when focus ends (time to rest), falling when a break ends. */
export function playAlert(kind: "focusDone" | "breakDone") {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    // Vibration blocked (e.g. no user activation yet): ignore.
  }
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const notes = kind === "focusDone" ? [660, 880, 990] : [880, 740, 660];
  notes.forEach((f, i) => tone(f, t + i * 0.18, 0.35));
}
