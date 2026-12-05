const START_TILES = ['SUN', 'FLOWER', 'RAIN', 'BOW', 'BOOK', 'MARK', 'SNOW', 'MAN', 'STAR', 'FISH', 'CUP', 'CAKE'];

function tile(word, index) {
  return { id: `shot-${index}-${word}`, word, selected: false };
}

function setPlayState(world) {
  const state = world.state;
  state.tiles = START_TILES.map((word, index) => tile(word, index));
  state.score = 380;
  state.combo = 3;
  state.bestCombo = 3;
  state.remaining = 37;
  state.words = [
    { word: 'SUNFLOWER', points: 90, combo: 1 },
    { word: 'RAINBOW', points: 120, combo: 2 },
    { word: 'STARFISH', points: 170, combo: 3 },
  ];
  state.selected = [];
  state.feedback = 'STARFISH!  +170';
  state.feedbackType = 'success';
  state.animating = null;
  state.ended = false;
}

function setEndState(world) {
  const state = world.state;
  state.score = 2140;
  state.combo = 1;
  state.bestCombo = 6;
  state.remaining = 0;
  state.words = [
    ['SUNFLOWER', 90], ['RAINBOW', 120], ['STARFISH', 170], ['MOONLIGHT', 240],
    ['BUTTERFLY', 360], ['FIREWORK', 420], ['WATERFALL', 480], ['DAYLIGHT', 260],
  ].map(([word, points], index) => ({ word, points, combo: index + 1 }));
  state.tiles = [];
  state.selected = [];
  state.feedback = '';
  state.feedbackType = 'neutral';
  state.animating = null;
  state.ended = true;
}

export function stageShot(name, world) {
  if (name === 'play') {
    setPlayState(world);
    return { screen: 'play' };
  }
  if (name === 'end') {
    setEndState(world);
    return { screen: 'end' };
  }
  world.reset();
  return { screen: 'start' };
}
