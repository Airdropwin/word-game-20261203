const screens = ['start-screen', 'play-screen', 'end-screen'];

function escapeText(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
}

export function createRenderer(world) {
  const state = world.state;
  const tray = document.getElementById('tray');
  const ledger = document.getElementById('ledger');
  const feedback = document.getElementById('feedback');
  let lastTray = '';
  let lastLedger = '';

  function renderTray(now = performance.now()) {
    const signature = `${state.tiles.map((tile) => tile.id).join(',')}:${state.selected.join(',')}:${state.animating?.type ?? ''}:${state.animating?.indexes.join(',') ?? ''}`;
    if (signature === lastTray && !state.animating) return;
    if (signature === lastTray && state.animating && now < state.animating.until) return;
    lastTray = signature;
    tray.innerHTML = state.tiles.map((tile, index) => {
      const selected = state.selected.includes(index) ? ' selected' : '';
      const error = state.animating?.type === 'error' && state.animating.indexes.includes(index) ? ' shake' : '';
      const hot = state.animating?.type === 'success' && state.animating.indexes.includes(index) ? ' fuse' : '';
      return `<button class="tile${selected}${error}${hot}" data-index="${index}" aria-label="Tile ${index + 1}: ${escapeText(tile.word)}"><span class="tile-index">${index + 1}</span><span>${escapeText(tile.word)}</span><i class="tile-glint"></i></button>`;
    }).join('');
  }

  function renderLedger() {
    const current = state.words.slice(0, 5).map((entry) => entry.word).join('|');
    if (current !== lastLedger) {
      lastLedger = current;
      ledger.innerHTML = state.words.slice(0, 5).map((entry) => `<span class="ledger-word">${escapeText(entry.word)}</span>`).join('') || '<span class="ledger-empty">YOUR FIRST FORGE WILL LAND HERE</span>';
    }
  }

  function renderPlay(now) {
    renderTray(now);
    renderLedger();
    document.getElementById('score').textContent = String(state.score).padStart(5, '0');
    document.getElementById('combo').textContent = `×${state.combo}`;
    document.getElementById('word-count').textContent = String(state.words.length).padStart(2, '0');
    document.getElementById('time-label').textContent = `${Math.ceil(state.remaining)} SEC`;
    document.getElementById('timer-bar').style.width = `${(state.remaining / 60) * 100}%`;
    document.getElementById('timer-bar').classList.toggle('low-time', state.remaining <= 10);
    document.getElementById('selection-hint').textContent = state.selected.length ? `${state.tiles[state.selected[0]].word} LOCKED · CHOOSE ITS PARTNER` : 'CHOOSE YOUR FIRST WORD';
    feedback.textContent = state.feedback;
    feedback.className = `feedback ${state.feedbackType}`;
  }

  function renderEnd() {
    document.getElementById('final-score').textContent = String(state.score);
    document.getElementById('final-words-count').textContent = String(state.words.length);
    document.getElementById('best-combo').textContent = `×${state.bestCombo}`;
    const list = document.getElementById('results-list');
    list.innerHTML = state.words.length ? state.words.map((entry, index) => `<div class="result-row"><span class="result-index">${String(index + 1).padStart(2, '0')}</span><strong>${escapeText(entry.word)}</strong><span class="result-points">+${entry.points}</span></div>`).join('') : '<div class="empty-results">No words forged this round. The first spark is always waiting.</div>';
  }

  function show(name) {
    const target = `${name}-screen`;
    for (const id of screens) document.getElementById(id).classList.toggle('hidden', id !== target);
    document.body.dataset.screen = name;
  }

  return {
    show,
    play(now) { renderPlay(now); },
    end() { renderEnd(); show('end'); },
    start() { show('start'); },
  };
}
