export function bindInput(world, render) {
  const tray = document.getElementById('tray');
  tray.addEventListener('click', (event) => {
    const tile = event.target instanceof Element ? event.target.closest('[data-index]') : null;
    if (tile) world.setSelection(Number(tile.dataset.index));
    render();
  });
  window.addEventListener('keydown', (event) => {
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      world.setSelection(Number(event.key) - 1);
      render();
    }
  });
}
