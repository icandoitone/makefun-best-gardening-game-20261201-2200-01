// Sunpatch Garden: every number the game balances on lives here, so tuning the
// economy never means hunting through the rules. Crops, seasons, beds, tools and
// the season goals are all plain data; world.js reads them, render.js draws them.
export const STEP = 1 / 60;

export const VIEW = { width: 1280, height: 800 };

// The garden: four beds, six plots a bed. A plot is a square of tilled soil the
// gardener can plant, water, weed and harvest.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT = 96;
export const PLOT_GAP = 14;
export const BED_GAP = 26;
export const GARDEN_X = 268;
export const GARDEN_Y = 118;

// One season lasts this many days; a year is the four seasons in order.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#8fce7d', sky: '#bfe8c9', icon: '🌱' },
  { name: 'Summer', color: '#f2c14e', sky: '#ffe9a8', icon: '☀️' },
  { name: 'Autumn', color: '#e08a4e', sky: '#f6d9b0', icon: '🍂' },
  { name: 'Winter', color: '#8fb8d8', sky: '#d9ecf7', icon: '❄️' },
];

// Each crop: how many watered days it needs to ripen, what it sells for, which
// season loves it (grows a day faster there and pays half again), and the price
// of one seed. Growth stages are 0 sprout, 1 young, 2 growing, 3 ripe.
export const CROPS = [
  { id: 'sunberry', name: 'Sunberry', key: '1', days: 2, price: 8, seedCost: 3, season: 1, sprout: '#7ec850', leaf: '#3f9e3a', fruit: '#e23b3b', shape: 'berry' },
  { id: 'moonmelon', name: 'Moonmelon', key: '2', days: 3, price: 15, seedCost: 5, season: 0, sprout: '#9ed67a', leaf: '#4d8f3f', fruit: '#7ddb7a', shape: 'melon' },
  { id: 'starcarrot', name: 'Starcarrot', key: '3', days: 2, price: 10, seedCost: 4, season: 2, sprout: '#86c95a', leaf: '#2f7d32', fruit: '#f08a1d', shape: 'carrot' },
  { id: 'goldpumpkin', name: 'Gold Pumpkin', key: '4', days: 4, price: 30, seedCost: 10, season: 2, sprout: '#a5d66d', leaf: '#3e7d2c', fruit: '#f5a623', shape: 'pumpkin' },
  { id: 'frostpea', name: 'Frostpea', key: '5', days: 3, price: 14, seedCost: 5, season: 3, sprout: '#a8d8c8', leaf: '#3d8f7a', fruit: '#5ec8a8', shape: 'pea' },
];

export const SEASON_GOALS = [60, 140, 240, 360];

// Tools the gardener can hold. The watering can is the default hand.
export const TOOLS = [
  { id: 'can', name: 'Watering Can', key: 'C', hint: 'Click a plot to water it' },
  { id: 'seeds', name: 'Plant Seeds', key: 'P', hint: 'Pick a seed, click an empty plot' },
  { id: 'harvest', name: 'Harvest', key: 'H', hint: 'Click a ripe crop to gather it' },
  { id: 'shovel', name: 'Shovel', key: 'X', hint: 'Click a weed to clear it' },
];

export const START_COINS = 24;
export const START_SEEDS = 3;
export const BEST_KEY = 'sunpatch-garden-best';
export const WEATHER = ['sunny', 'rainy', 'cloudy'];
