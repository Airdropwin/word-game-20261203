import { ROUND_SECONDS } from './config.js';
import { createTray, findCompound, hasAnyPair, trayHasAmbiguousPartner } from './words.js';

export function createWorld(random) {
  const state = { tiles: [], score: 0, combo: 1, bestCombo: 1, remaining: ROUND_SECONDS, words: [], selected: [], feedback: '', feedbackType: 'neutral', animating: null, ended: false };

  function freshTray() {
    let tray = createTray(random);
    while (!hasAnyPair(tray)) tray = createTray(random);
    return tray;
  }

  function refillTray() {
    for (let attempt = 0; attempt < 10000; attempt += 1) {
      const extraTiles = freshTray().slice(0, 2);
      const candidate = [...state.tiles, ...extraTiles];
      if (candidate.length === 12 && !trayHasAmbiguousPartner(candidate.map((tile) => tile.word)) && hasAnyPair(candidate)) {
        state.tiles = candidate;
        return;
      }
    }
    const emergencyTiles = createTray(random);
    for (const candidateTile of emergencyTiles) {
      if (state.tiles.some((existing) => existing.word === candidateTile.word)) continue;
      const trial = [...state.tiles, candidateTile];
      if (trial.length <= 12 && !trayHasAmbiguousPartner(trial.map((item) => item.word))) state.tiles.push(candidateTile);
      if (state.tiles.length === 12) break;
    }
    while (state.tiles.length < 12) {
      state.tiles = freshTray();
      if (hasAnyPair(state.tiles)) break;
    }
  }

  function reset() {
    state.tiles = freshTray();
    state.score = 0;
    state.combo = 1;
    state.bestCombo = 1;
    state.remaining = ROUND_SECONDS;
    state.words = [];
    state.selected = [];
    state.feedback = 'Every compound starts with a spark.';
    state.feedbackType = 'neutral';
    state.animating = null;
    state.ended = false;
  }

  function tick(seconds) {
    if (state.ended) return;
    state.remaining = Math.max(0, state.remaining - seconds);
    if (state.remaining === 0) state.ended = true;
  }

  function setSelection(index) {
    if (state.ended || state.animating || index < 0 || index >= state.tiles.length) return;
    const tile = state.tiles[index];
    const previous = state.selected[0];
    if (previous === index) {
      state.selected = [];
      state.feedback = 'Tile released. Find a new pair.';
      state.feedbackType = 'neutral';
      return;
    }
    if (previous === undefined) {
      state.selected = [index];
      state.feedback = `${tile.word} is ready. Choose its partner.`;
      state.feedbackType = 'neutral';
      return;
    }
    const left = state.tiles[previous];
    const result = findCompound(left.word, tile.word);
    if (!result) {
      state.selected = [];
      state.combo = 1;
      state.feedback = 'NOT A WORD — STREAK RESET';
      state.feedbackType = 'error';
      state.animating = { type: 'error', indexes: [previous, index], until: performance.now() + 460 };
      return;
    }
    const points = result.length * 10 * state.combo;
    const ordered = [previous, index].sort((a, b) => b - a);
    state.score += points;
    state.words.unshift({ word: result, points, combo: state.combo });
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo - 1);
    state.selected = [];
    state.feedback = `${result}!  +${points}`;
    state.feedbackType = 'success';
    state.animating = { type: 'success', indexes: [previous, index], until: performance.now() + 520, word: result, points };
    state.tiles.splice(ordered[0], 1);
    state.tiles.splice(ordered[1], 1);
    refillTray();
  }

  reset();
  return { state, reset, tick, setSelection };
}
