import { ROUND_SECONDS } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { bindInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const parameters = new URLSearchParams(location.search);
const staged = parameters.get('shot');
const seedValue = Number.parseInt(parameters.get('seed') ?? '', 10);
const seed = Number.isInteger(seedValue) ? seedValue : Math.floor(Math.random() * 0xffffffff);
const world = createWorld(createRandom(seed));
const renderer = createRenderer(world);
let audioContext = null;
let lastFrame = 0;
let running = false;

function paint() {
  if (running) renderer.play(performance.now());
}

function beginRound() {
  if (audioContext?.state === 'suspended') audioContext.resume();
  if (!audioContext) {
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (AudioContextType) audioContext = new AudioContextType();
  }
  world.reset();
  observedWords = 0;
  running = true;
  lastFrame = performance.now();
  renderer.show('play');
  paint();
}

function beep(frequency, length, shape) {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  gain.gain.setValueAtTime(0.055, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + length);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + length);
}

let observedWords = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (!running) return;
  const elapsed = Math.min((now - lastFrame) / 1000, 0.12);
  lastFrame = now;
  world.tick(elapsed);
  if (world.state.words.length > observedWords) {
    observedWords = world.state.words.length;
    beep(620 + Math.min(world.state.combo, 8) * 45, 0.16, 'sine');
  }
  if (world.state.feedbackType === 'error' && !world.state.animating?.soundPlayed) {
    if (world.state.animating) world.state.animating.soundPlayed = true;
    beep(150, 0.18, 'sawtooth');
  }
  if (world.state.animating && now >= world.state.animating.until) world.state.animating = null;
  if (world.state.ended) {
    running = false;
    renderer.end();
    return;
  }
  renderer.play(now);
}

if (staged === 'start' || staged === 'play' || staged === 'end') {
  const scene = stageShot(staged, world);
  renderer.show(scene.screen);
  if (scene.screen === 'play') renderer.play(0);
  if (scene.screen === 'end') renderer.end();
  window.__shotReady = true;
} else {
  document.getElementById('start-button').addEventListener('click', beginRound);
  document.getElementById('again-button').addEventListener('click', beginRound);
  bindInput(world, paint);
  renderer.start();
  requestAnimationFrame(frame);
}

window.__forge = { world, renderer, beginRound };
