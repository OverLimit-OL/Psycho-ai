import cats from "./sounds/cats.mp3";
import slime from "./sounds/slime.mp3";
import carpet from "./sounds/carpet.mp3";
import rain from "./sounds/rain.mp3";
import waves from "./sounds/waves.mp3";
import breeze from "./sounds/breeze.mp3";

const recordings = { rain, waves, breeze, cats, slime, carpet };
export type Scene = keyof typeof recordings;

export function createNatureAudio() {
  const context = new AudioContext();
  const output = context.createGain();
  output.gain.value = 0;
  output.connect(context.destination);
  let current: Scene | undefined;
  let fadeOut: (() => void) | undefined;
  let pending: AbortController | undefined;

  async function select(scene: Scene) {
    pending?.abort();
    if (scene === current) return;
    const request = new AbortController();
    pending = request;
    const { signal } = request;
    let buffer: AudioBuffer;
    try {
      const response = await fetch(recordings[scene], { signal });
      if (!response.ok) throw new Error("Recording unavailable");
      buffer = await context.decodeAudioData(await response.arrayBuffer());
    } catch (error) {
      if (signal.aborted) return;
      throw error;
    }
    // Decoding itself cannot be aborted. Only the latest choice may start.
    if (signal.aborted) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const mix = context.createGain();
    mix.connect(output);
    const now = context.currentTime;
    mix.gain.setValueAtTime(0, now);
    mix.gain.linearRampToValueAtTime(1, now + 0.65);
    source.connect(mix);
    source.start(now);
    fadeOut?.();
    current = scene;
    fadeOut = () => {
      const t = context.currentTime;
      const level = mix.gain.value;
      mix.gain.cancelScheduledValues(t);
      mix.gain.setValueAtTime(level, t);
      mix.gain.linearRampToValueAtTime(0, t + 0.65);
      source.stop(t + 0.7);
      source.onended = () => mix.disconnect();
    };
  }
  function volume(value: number) {
    output.gain.setTargetAtTime(
      (0.45 * value) / 100,
      context.currentTime,
      0.055,
    );
  }
  return {
    select,
    volume,
    resume: () => context.resume(),
    pause: () => context.suspend(),
    close: () => {
      pending?.abort();
      return context.close();
    },
  };
}
