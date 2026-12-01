// The garden's rules: beds of plots, crops that grow one stage per watered day,
// moisture that carries between days, weather, weeds, seasons with a goal each,
// and the coin economy. Nothing here touches the screen; render.js draws the
// state this file owns, and main.js feeds it input.
import { BEDS, CROPS, DAYS_PER_SEASON, PLOTS_PER_BED, SEASON_GOALS, SEASONS, START_COINS, START_SEEDS, WEATHER } from './config.js';
import { randomInt, randomPick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1 << 0;
export const EVENT_SEASON = 1 << 1;
export const EVENT_GOAL = 1 << 2;

function emptyPlot() {
  return { crop: null, stage: 0, progress: 0, moisture: 1, weed: false, wateredToday: false };
}

function freshState() {
  const beds = [];
  for (let bed = 0; bed < BEDS; bed += 1) {
    const plots = [];
    for (let plot = 0; plot < PLOTS_PER_BED; plot += 1) plots.push(emptyPlot());
    beds.push(plots);
  }
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = START_SEEDS;
    harvest[crop.id] = 0;
  }
  return {
    beds,
    seeds,
    harvest,
    coins: START_COINS,
    earned: 0,
    harvestedCount: 0,
    day: 1,
    season: 0,
    year: 1,
    weather: 'sunny',
    goalReached: false,
    seasonEarned: 0,
    message: 'Welcome to Sunpatch Garden! Pick a seed, plant it, and water it.',
    floats: [],
    daySummary: null,
  };
}

/** A crop's sell price, with the season bonus when it is planted in its season. */
export function sellPrice(crop, season) {
  return crop.season === season ? Math.round(crop.price * 1.5) : crop.price;
}

/** Days a crop needs to ripen; a day faster in its favourite season. */
export function daysToRipe(crop, season) {
  return Math.max(1, crop.days - (crop.season === season ? 1 : 0));
}

export function createWorld(random) {
  const state = freshState();

  function plotAt(bed, plot) {
    if (bed < 0 || bed >= BEDS || plot < 0 || plot >= PLOTS_PER_BED) return null;
    return state.beds[bed][plot];
  }

  function plant(bed, plot, cropId) {
    const cell = plotAt(bed, plot);
    const crop = CROPS.find((c) => c.id === cropId);
    if (!cell || !crop || cell.crop || cell.weed) return false;
    if (state.seeds[cropId] <= 0) {
      state.message = `No ${crop.name} seeds left — buy more with B.`;
      return false;
    }
    state.seeds[cropId] -= 1;
    cell.crop = cropId;
    cell.stage = 0;
    cell.progress = 0;
    state.message = `${crop.name} planted. Water it every day to help it grow.`;
    return true;
  }

  function water(bed, plot) {
    const cell = plotAt(bed, plot);
    if (!cell) return false;
    if (cell.moisture >= 2) {
      state.message = 'That plot is already soaked.';
      return false;
    }
    cell.moisture = 2;
    cell.wateredToday = true;
    state.message = 'Splish! The soil drinks it up.';
    return true;
  }

  function harvest(bed, plot) {
    const cell = plotAt(bed, plot);
    if (!cell || !cell.crop) return 0;
    const crop = CROPS.find((c) => c.id === cell.crop);
    if (cell.stage < 3) {
      state.message = `${crop.name} is not ripe yet — stage ${cell.stage + 1} of 4.`;
      return 0;
    }
    const price = sellPrice(crop, state.season);
    state.coins += price;
    state.earned += price;
    state.seasonEarned += price;
    state.harvest[cell.crop] += 1;
    state.harvestedCount += 1;
    state.floats.push({ bed, plot, text: `+${price}`, life: 1 });
    const empty = emptyPlot();
    empty.moisture = cell.moisture;
    state.beds[bed][plot] = empty;
    state.message = `${crop.name} harvested for ${price} coins!`;
    return price;
  }

  function clearWeed(bed, plot) {
    const cell = plotAt(bed, plot);
    if (!cell || !cell.weed) return false;
    cell.weed = false;
    state.message = 'Weed cleared. The crop can breathe again.';
    return true;
  }

  function buySeed(cropId) {
    const crop = CROPS.find((c) => c.id === cropId);
    if (!crop) return false;
    if (state.coins < crop.seedCost) {
      state.message = `A ${crop.name} seed costs ${crop.seedCost} coins — you have ${state.coins}.`;
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
    return true;
  }

  function rollWeather() {
    const roll = random();
    state.weather = roll < 0.55 ? 'sunny' : roll < 0.8 ? 'rainy' : 'cloudy';
    if (state.weather === 'rainy') {
      for (const bed of state.beds) for (const cell of bed) cell.moisture = 2;
    }
  }

  function sproutWeeds() {
    for (let bed = 0; bed < BEDS; bed += 1) {
      for (let plot = 0; plot < PLOTS_PER_BED; plot += 1) {
        const cell = state.beds[bed][plot];
        if (!cell.weed && random() < 0.06) cell.weed = true;
      }
    }
  }

  /** Grow every watered crop one stage; a dry crop stalls. Returns a summary. */
  function growCrops() {
    let grown = 0;
    let ripe = 0;
    let thirsty = 0;
    for (const bed of state.beds) {
      for (const cell of bed) {
        if (!cell.crop) continue;
        const crop = CROPS.find((c) => c.id === cell.crop);
        if (cell.weed) continue;
        if (cell.moisture > 0) {
          cell.progress += 1;
          cell.moisture -= 1;
          const needed = daysToRipe(crop, state.season);
          const stage = Math.min(3, Math.floor((cell.progress / needed) * 4));
          if (stage > cell.stage) {
            cell.stage = stage;
            grown += 1;
            if (stage === 3) ripe += 1;
          }
        } else {
          thirsty += 1;
        }
        cell.wateredToday = false;
      }
    }
    return { grown, ripe, thirsty };
  }

  function endDay() {
    const summary = growCrops();
    sproutWeeds();
    let events = EVENT_DAY;
    state.day += 1;
    if (state.day > DAYS_PER_SEASON) {
      state.day = 1;
      state.season += 1;
      if (state.season >= SEASONS.length) {
        state.season = 0;
        state.year += 1;
      }
      state.seasonEarned = 0;
      state.goalReached = false;
      events |= EVENT_SEASON;
    }
    rollWeather();
    const goal = SEASON_GOALS[state.season];
    if (!state.goalReached && state.seasonEarned >= goal) {
      state.goalReached = true;
      events |= EVENT_GOAL;
    }
    const seasonName = SEASONS[state.season].name;
    const weatherWord = state.weather === 'rainy' ? 'Rain watered every bed' : state.weather === 'cloudy' ? 'A cloudy day' : 'A sunny day';
    state.daySummary = {
      title: events & EVENT_SEASON ? `${seasonName} begins — Year ${state.year}` : `Day ${state.day - 1} done`,
      lines: [
        `${summary.grown} crop${summary.grown === 1 ? '' : 's'} grew a stage${summary.ripe ? `, ${summary.ripe} ripened` : ''}.`,
        summary.thirsty ? `${summary.thirsty} crop${summary.thirsty === 1 ? '' : 's'} went thirsty — water them.` : 'Every crop had water.',
        weatherWord + '.',
        `Season goal: earn ${state.seasonEarned} of ${goal} coins in ${seasonName}.`,
      ],
    };
    state.message = state.daySummary.lines[0];
    return events;
  }

  function step(dt, action) {
    for (const float of state.floats) float.life -= dt * 0.8;
    state.floats = state.floats.filter((f) => f.life > 0);
    return EVENT_NONE;
  }

  return {
    state,
    reset() {
      const fresh = freshState();
      for (const key of Object.keys(fresh)) state[key] = fresh[key];
      rollWeather();
    },
    plant,
    water,
    harvest,
    clearWeed,
    buySeed,
    endDay,
    step,
    plotAt,
    seasonGoal() { return SEASON_GOALS[state.season]; },
    seasonName() { return SEASONS[state.season].name; },
  };
}

/** How many plots currently hold each growth stage, for the HUD and tests. */
export function stageCounts(state) {
  const counts = [0, 0, 0, 0];
  for (const bed of state.beds) {
    for (const cell of bed) if (cell.crop) counts[cell.stage] += 1;
  }
  return counts;
}
