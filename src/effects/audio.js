// Background ambience and tool sounds. Where each file came from: SOUND_CREDITS.md.
import { MARGIN, SOUNDS } from '../sounds.js';

const FADE = 0.06; // seconds; short, but long enough to avoid clicks
const files = import.meta.glob('../sounds/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' });

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let playing = false;
  let toolInUse = null;
  const gains = {};

  const fade = (gain, value) => gain.gain.setTargetAtTime(value, context.currentTime, FADE);

  // Every sound loops all the time, silently when it isn't needed.
  function applyVolumes() {
    if (!context) return;
    fade(master, playing && !muted ? 1 : 0);
    for (const [name, sound] of Object.entries(SOUNDS)) {
      if (gains[name]) fade(gains[name], !sound.tool || sound.tool === toolInUse ? sound.volume : 0);
    }
  }

  async function load(name) {
    const response = await fetch(files[`../sounds/${name}.mp3`]);
    if (!response.ok) throw new Error(`${response.status} loading ${name}`);
    const source = context.createBufferSource();
    source.buffer = await context.decodeAudioData(await response.arrayBuffer());
    source.loop = true;
    source.loopStart = MARGIN;
    source.loopEnd = MARGIN + SOUNDS[name].seconds;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(master);
    source.start(0, MARGIN);
    gains[name] = gain;
    applyVolumes();
  }

  // Browsers only allow sound after a click, so nothing is loaded before the first one.
  function start() {
    if (context) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    for (const name of Object.keys(SOUNDS)) {
      // The game is still playable when a sound is missing.
      load(name).catch((error) => console.warn(`No ${name} sound:`, error));
    }
  }

  addEventListener('keydown', (event) => {
    if (event.code !== 'KeyM' || event.repeat) return;
    muted = !muted;
    applyVolumes();
  });

  return {
    update(dt, state) {
      const id = state.tool?.id ?? null;
      if (state.playing === playing && id === toolInUse) return;
      if (state.playing && !playing) {
        start();
        context.resume();
      }
      playing = state.playing;
      toolInUse = id;
      applyVolumes();
    },
    // For browser tests.
    get levels() {
      return Object.fromEntries(Object.entries(gains).map(([name, gain]) => [name, gain.gain.value]));
    },
  };
}
