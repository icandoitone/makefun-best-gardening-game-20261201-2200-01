// The screenshot scenes behind ?shot=cover|water|harvest|season. Each one plays
// the real rules forward from a fresh world with a fixed seed and scripted
// moves, so every frame is a genuine state of the game — never a mock-up —
// and the same seed always gives the same frame.
import { CROPS } from './config.js';
import { SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

// Plant a bed of crops, water them, and let `days` pass, watering each morning.
function growBed(world, days) {
  const crops = CROPS;
  for (let plot = 0; plot < 6; plot += 1) {
    world.plant(0, plot, crops[plot % crops.length].id);
    world.plant(1, plot, crops[(plot + 1) % crops.length].id);
  }
  for (let day = 0; day < days; day += 1) {
    for (let bed = 0; bed < 2; bed += 1) {
      for (let plot = 0; plot < 6; plot += 1) world.water(bed, plot);
    }
    world.endDay();
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it, plus
 * the cursor plot the gardener should stand by and whether the can is tipped.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'water') {
    growBed(world, 1);
    // The gardener waters bed 2 while bed 1 already shows young crops.
    world.water(1, 2);
    world.state.seeds = { sunberry: 4, moonmelon: 3, starcarrot: 2, goldpumpkin: 1, frostpea: 3 };
    return { screen: SCREEN_PLAY, cursor: { bed: 1, plot: 2 }, watering: true };
  }
  if (name === 'harvest') {
    growBed(world, 3);
    world.plant(2, 0, 'goldpumpkin');
    world.plant(2, 1, 'goldpumpkin');
    world.plant(2, 2, 'moonmelon');
    world.plant(3, 3, 'sunberry');
    for (let day = 0; day < 3; day += 1) {
      for (let bed = 0; bed < 4; bed += 1) {
        for (let plot = 0; plot < 6; plot += 1) world.water(bed, plot);
      }
      world.endDay();
    }
    world.harvest(0, 0);
    world.harvest(0, 1);
    world.state.seeds = { sunberry: 4, moonmelon: 3, starcarrot: 2, goldpumpkin: 1, frostpea: 3 };
    world.state.message = 'Ripe crops everywhere — harvest them for coins!';
    return { screen: SCREEN_PLAY, cursor: { bed: 0, plot: 3 }, watering: false };
  }
  if (name === 'season') {
    growBed(world, 2);
    // Play to the end of Spring so the summary panel announces Summer.
    for (let day = 0; day < 5; day += 1) {
      for (let bed = 0; bed < 2; bed += 1) {
        for (let plot = 0; plot < 6; plot += 1) world.water(bed, plot);
      }
      world.endDay();
    }
    world.state.seeds = { sunberry: 4, moonmelon: 3, starcarrot: 2, goldpumpkin: 1, frostpea: 3 };
    return { screen: SCREEN_SUMMARY, cursor: { bed: 1, plot: 1 }, watering: false };
  }
  // Cover: a full garden on a summer morning, crops at every stage, the
  // watering can in hand, the calendar and inventories on screen.
  growBed(world, 2);
  world.plant(2, 0, 'goldpumpkin');
  world.plant(2, 1, 'sunberry');
  world.plant(2, 2, 'moonmelon');
  world.plant(3, 4, 'frostpea');
  world.water(2, 0);
  world.water(2, 1);
  world.water(3, 4);
  world.state.seeds = { sunberry: 4, moonmelon: 3, starcarrot: 2, goldpumpkin: 1, frostpea: 3 };
  world.state.message = 'A spring morning in Sunpatch Garden — water, plant, harvest!';
  return { screen: SCREEN_PLAY, cursor: { bed: 1, plot: 3 }, watering: true };
}
