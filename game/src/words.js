import { COMPOUNDS, TRAY_SIZE } from './config.js';

const compoundLookup = new Map();
for (const [left, right, result] of COMPOUNDS) compoundLookup.set(pairKey(left, right), result);

export function pairKey(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function findCompound(a, b) {
  return compoundLookup.get(pairKey(a, b)) ?? null;
}

function shuffle(values, random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** A valid tray gives every tile zero or one listed partner. */
export function trayHasAmbiguousPartner(parts) {
  for (let first = 0; first < parts.length; first += 1) {
    let partners = 0;
    for (let second = 0; second < parts.length; second += 1) {
      if (first !== second && findCompound(parts[first], parts[second])) partners += 1;
    }
    if (partners > 1) return true;
  }
  return false;
}

export function createTray(random) {
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const selected = shuffle(COMPOUNDS, random).slice(0, TRAY_SIZE / 2);
    const parts = selected.flatMap(([left, right]) => [left, right]);
    if (new Set(parts).size !== TRAY_SIZE || trayHasAmbiguousPartner(parts)) continue;
    return shuffle(parts, random).map((word, index) => ({ id: `${attempt}-${index}-${word}`, word, selected: false }));
  }
  throw new Error('Could not build an unambiguous word tray');
}

export function hasAnyPair(tiles) {
  for (let first = 0; first < tiles.length; first += 1) {
    for (let second = first + 1; second < tiles.length; second += 1) {
      if (findCompound(tiles[first].word, tiles[second].word)) return true;
    }
  }
  return false;
}

export function findPlayablePair(tiles) {
  for (let first = 0; first < tiles.length; first += 1) {
    for (let second = first + 1; second < tiles.length; second += 1) {
      if (findCompound(tiles[first].word, tiles[second].word)) return [first, second];
    }
  }
  return null;
}
