// Background ambience, tool sounds, and short sounds when something happens. The list is in
// src/sounds.js. Where each file came from: SOUND_CREDITS.md.
import { MARGIN, SOUNDS } from '../sounds.js';

const FADE = 0.06; // seconds; short, but long enough to avoid clicks
const PITCH = 0.06; // how much a short sound varies, so that it doesn't sound like a machine
const loops = Object.entries(SOUNDS).filter(([, sound]) => !sound.on);
const shorts = Object.entries(SOUNDS).filter(([, sound]) => sound.on);
const files = import.meta.glob('../sounds/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' });

export function createAudio({ events, outdoors }) {
  let context = null;
  let master = null; // the loops, which stop when the game pauses
  let moments = null; // the short sounds, which finish even if the job just ended
  let muted = false;
  let playing = false;
  let toolInUse = null;
  const gains = {};
  const buffers = {};

  const fade = (gain, value) => gain.gain.setTargetAtTime(value, context.currentTime, FADE);

  const heard = (sound) =>
    (!sound.tool || sound.tool === toolInUse) && (!sound.outdoors || outdoors.visible);

  // Every loop plays all the time, silently when it isn't needed.
  function applyVolumes() {
    if (!context) return;
    fade(master, playing && !muted ? 1 : 0);
    fade(moments, muted ? 0 : 1);
    for (const [name, sound] of loops) {
      if (gains[name]) fade(gains[name], heard(sound) ? sound.volume : 0);
    }
  }

  async function load(name) {
    const response = await fetch(files[`../sounds/${name}.mp3`]);
    if (!response.ok) throw new Error(`${response.status} loading ${name}`);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function loadLoop(name) {
    const buffer = await load(name);
    const source = context.createBufferSource();
    source.buffer = buffer;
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

  async function loadShort(name) {
    buffers[name] = await load(name);
  }

  function playShort(name) {
    if (!buffers[name]) return; // not loaded yet
    const source = context.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = 1 + (Math.random() * 2 - 1) * PITCH;
    const gain = context.createGain();
    gain.gain.value = SOUNDS[name].volume;
    source.connect(gain).connect(moments);
    source.start();
  }

  for (const [name, { on }] of shorts) {
    // Something that pays nothing makes no sound, like it gets no pop-up.
    events.on(on, ({ pay }) => pay !== 0 && playShort(name));
  }

  events.on('job-started', applyVolumes); // the new place may be indoors

  // Browsers only allow sound after a click, so nothing is loaded before the first one.
  function start() {
    if (context) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    moments = context.createGain();
    moments.gain.value = muted ? 0 : 1;
    moments.connect(context.destination);
    // The game is still playable when a sound is missing.
    const warn = (name) => (error) => console.warn(`No ${name} sound:`, error);
    for (const [name] of loops) loadLoop(name).catch(warn(name));
    for (const [name] of shorts) loadShort(name).catch(warn(name));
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
