// Everything the eye sees: the sky and grass tinted by season, four beds of
// plots with crops drawn at their growth stage, the gardener holding the
// watering can, the season calendar strip, the seed and harvest inventories,
// and the title, pause and day-summary screens. All drawing is plain canvas
// shapes — the game's art is code, not image files.
import { BED_GAP, BEDS, CROPS, DAYS_PER_SEASON, GARDEN_X, GARDEN_Y, PLOT, PLOT_GAP, PLOTS_PER_BED, SEASONS, TOOLS, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plotPosition(bed, plot) {
  return {
    x: GARDEN_X + plot * (PLOT + PLOT_GAP),
    y: GARDEN_Y + bed * (PLOT + BED_GAP),
  };
}

/** Draw one crop at its growth stage, centred at (x, y) on the plot. */
function drawCrop(ctx, crop, stage, cx, cy, time) {
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, cy);
  if (stage === 0) {
    // Sprout: two tiny leaves poking out of the soil.
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -8, -14, -14);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -8, 14, -14);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath(); ctx.ellipse(-13, -14, 6, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, -14, 6, 3, 0.6, 0, Math.PI * 2); ctx.fill();
  } else {
    // Stem and leaves grow taller with the stage.
    const height = stage === 1 ? 22 : stage === 2 ? 34 : 40;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -height / 2, 0, -height);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 12, -height * 0.55, 12, 5, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      // Buds: pale fruit-coloured dots waiting to ripen.
      ctx.fillStyle = crop.fruit;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(-8, -height - 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -height - 6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (stage === 3) drawRipeFruit(ctx, crop, height);
  }
  ctx.restore();
}

function drawRipeFruit(ctx, crop, height) {
  ctx.fillStyle = crop.fruit;
  if (crop.shape === 'berry') {
    for (const [dx, dy, r] of [[-12, -height - 4, 6], [0, -height - 10, 7], [12, -height - 4, 6], [-5, -height + 4, 5], [6, -height + 2, 5]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(-2, -height - 12, 2, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'melon') {
    ctx.beginPath(); ctx.ellipse(0, -6, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.moveTo(dx, -22); ctx.quadraticCurveTo(dx + 4, -6, dx, 10); ctx.stroke();
    }
  } else if (crop.shape === 'carrot') {
    ctx.beginPath(); ctx.moveTo(-9, -height - 2); ctx.lineTo(9, -height - 2); ctx.lineTo(0, -height + 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(dx, -height - 2); ctx.quadraticCurveTo(dx + 3, -height - 14, dx + 6, -height - 20); ctx.stroke();
    }
  } else if (crop.shape === 'pumpkin') {
    ctx.beginPath(); ctx.ellipse(0, -8, 26, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,0,0.4)';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.ellipse(dx, -8, 5, 20, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(6, -36, 12, -34); ctx.stroke();
  } else {
    // Pea vine: pods hanging from the stem.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -height + 2], [8, -height - 4], [0, -height - 12]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 5, 10, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawWeed(ctx, cx, cy) {
  ctx.strokeStyle = '#2c6e2e';
  ctx.lineWidth = 3;
  for (const dx of [-14, -5, 4, 12]) {
    ctx.beginPath();
    ctx.moveTo(dx, cy + 20);
    ctx.quadraticCurveTo(dx + 4, cy, dx - 2, cy - 18 - Math.abs(dx));
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(4, cy - 26, 4, 0, Math.PI * 2); ctx.fill();
}

/** The gardener: a small figure in a straw hat, watering can in hand. */
function drawGardener(ctx, x, y, watering, time) {
  const bob = Math.sin(time * 3) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Body: overalls and shirt.
  ctx.fillStyle = '#4a7ddb';
  roundRect(ctx, -14, -6, 28, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-14, 8, 28, 6);
  // Head and straw hat.
  ctx.fillStyle = '#f6c89f';
  ctx.beginPath(); ctx.arc(0, -18, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(0, -26, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a13b';
  ctx.beginPath(); ctx.arc(0, -28, 9, Math.PI, 0); ctx.fill();
  // The watering can, held out to the right, tipped when watering.
  ctx.save();
  ctx.translate(16, -2);
  ctx.rotate(watering ? -0.7 : -0.15);
  ctx.fillStyle = '#7fa8c9';
  roundRect(ctx, -4, -8, 22, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#5d86a8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(30, -12); ctx.stroke();
  ctx.beginPath(); ctx.arc(31, -13, 3, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let droplets = [];
  let time = 0;

  function splash(x, y) {
    for (let i = 0; i < 14; i += 1) {
      droplets.push({ x: x + 24 + Math.random() * 20 - 10, y: y - 6, vy: 90 + Math.random() * 60, vx: (Math.random() - 0.5) * 30, life: 0.7 });
    }
  }

  function drawDroplets(dt) {
    for (const drop of droplets) {
      drop.life -= dt;
      drop.y += drop.vy * dt;
      drop.x += drop.vx * dt;
    }
    droplets = droplets.filter((d) => d.life > 0 && d.y < 640);
    ctx.fillStyle = '#6db7e8';
    for (const drop of droplets) {
      ctx.globalAlpha = Math.max(0, drop.life);
      ctx.beginPath(); ctx.arc(drop.x, drop.y, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawCalendar(state, x, y) {
    const cellW = 15;
    const cellH = 15;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let season = 0; season < SEASONS.length; season += 1) {
      const sx = x + season * (DAYS_PER_SEASON * cellW + 14);
      ctx.fillStyle = '#5c4a33';
      ctx.fillText(SEASONS[season].name, sx, y - 9);
      for (let day = 0; day < DAYS_PER_SEASON; day += 1) {
        const cx = sx + day * cellW;
        const isCurrent = season === state.season && day === state.day - 1;
        const isPast = season < state.season || (season === state.season && day < state.day - 1);
        ctx.fillStyle = isCurrent ? '#f2c14e' : isPast ? SEASONS[season].color : '#ffffff';
        roundRect(ctx, cx, y, cellW - 2, cellH, 3);
        ctx.fill();
        if (isCurrent) {
          ctx.strokeStyle = '#7a5a1e';
          ctx.lineWidth = 2;
          roundRect(ctx, cx, y, cellW - 2, cellH, 3);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = '#5c4a33';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`Year ${state.year} · ${SEASONS[state.season].name} Day ${state.day} of ${DAYS_PER_SEASON}`, x, y + cellH + 14);
  }

  function drawHud(state, view) {
    ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
    roundRect(ctx, 12, 10, VIEW.width - 24, 74, 12);
    ctx.fill();
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `800 24px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌻 Sunpatch Garden', 26, 34);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = '#6b5a3e';
    ctx.fillText('Plant · Water · Harvest', 26, 60);
    // Coins and season goal, clear of the title.
    ctx.font = `800 22px ${FONT}`;
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`🪙 ${state.coins}`, 316, 34);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = state.goalReached ? '#2e7d32' : '#6b5a3e';
    ctx.fillText(state.goalReached ? '★ Season goal met!' : `Season goal ${state.seasonEarned}/${view.goal} coins`, 316, 60);
    drawCalendar(state, 470, 26);
    // Weather and the End Day button.
    const weatherIcon = state.weather === 'rainy' ? '🌧️ Rain' : state.weather === 'cloudy' ? '☁️ Cloudy' : '☀️ Sunny';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = '#5c4a33';
    ctx.fillText(weatherIcon, 1010, 30);
    ctx.fillStyle = '#4a7d3a';
    roundRect(ctx, 1010, 44, 150, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('End Day ⏎', 1085, 60);
    ctx.textAlign = 'left';
    view.endDayButton = { x: 1010, y: 44, w: 150, h: 30 };
  }

  function drawSidebar(state, view) {
    ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
    roundRect(ctx, 12, 96, 228, 500, 12);
    ctx.fill();
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('🧰 Tools', 28, 118);
    view.toolButtons = [];
    TOOLS.forEach((tool, i) => {
      const y = 132 + i * 40;
      const selected = view.tool === tool.id;
      ctx.fillStyle = selected ? '#4a7d3a' : '#e9e0c8';
      roundRect(ctx, 24, y, 204, 32, 8);
      ctx.fill();
      ctx.fillStyle = selected ? '#ffffff' : '#3d2f1d';
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(`${tool.name}  [${tool.key}]`, 34, y + 17);
      view.toolButtons.push({ ...tool, x: 24, y, w: 204, h: 32 });
    });
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('🌱 Seed pouch', 28, 306);
    view.seedButtons = [];
    CROPS.forEach((crop, i) => {
      const y = 320 + i * 44;
      const selected = view.tool === 'seeds' && view.seed === crop.id;
      ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
      roundRect(ctx, 24, y, 204, 38, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#f2c14e' : '#d8cba6';
      ctx.lineWidth = selected ? 2.5 : 1;
      roundRect(ctx, 24, y, 204, 38, 8);
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(40, y + 19, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d2f1d';
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(crop.name, 56, y + 13);
      ctx.font = `600 11px ${FONT}`;
      ctx.fillStyle = '#6b5a3e';
      const bonus = crop.season === state.season ? ' ★ in season' : '';
      ctx.fillText(`×${state.seeds[crop.id]} · ${crop.seedCost}c · ${crop.days}d${bonus}`, 56, y + 29);
      ctx.fillStyle = '#4a7d3a';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`[${crop.key}] Buy B`, 168, y + 13);
      view.seedButtons.push({ ...crop, x: 24, y, w: 204, h: 38 });
    });
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('🧺 Harvest basket', 28, 556);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#6b5a3e';
    const parts = CROPS.filter((c) => state.harvest[c.id] > 0).map((c) => `${c.name} ×${state.harvest[c.id]}`);
    ctx.fillText(parts.length ? parts.join(' · ') : 'Nothing gathered yet.', 28, 576);
  }

  function drawGarden(state, view) {
    for (let bed = 0; bed < BEDS; bed += 1) {
      const bedY = GARDEN_Y + bed * (PLOT + BED_GAP);
      ctx.fillStyle = '#8a6b42';
      roundRect(ctx, GARDEN_X - 12, bedY - 12, PLOTS_PER_BED * (PLOT + PLOT_GAP) - PLOT_GAP + 24, PLOT + 24, 14);
      ctx.fill();
      for (let plot = 0; plot < PLOTS_PER_BED; plot += 1) {
        const pos = plotPosition(bed, plot);
        const cell = state.beds[bed][plot];
        const hovered = view.cursor && view.cursor.bed === bed && view.cursor.plot === plot;
        ctx.fillStyle = cell.moisture === 2 ? '#5d3f22' : cell.moisture === 1 ? '#7a5230' : '#96703f';
        roundRect(ctx, pos.x, pos.y, PLOT, PLOT, 10);
        ctx.fill();
        // Furrows in the soil.
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 2;
        for (const fy of [pos.y + 28, pos.y + 52, pos.y + 76]) {
          ctx.beginPath(); ctx.moveTo(pos.x + 10, fy); ctx.lineTo(pos.x + PLOT - 10, fy); ctx.stroke();
        }
        if (cell.moisture === 2) {
          ctx.fillStyle = 'rgba(109,183,232,0.5)';
          ctx.beginPath(); ctx.arc(pos.x + 16, pos.y + 16, 4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(pos.x + PLOT - 16, pos.y + 20, 4, 0, Math.PI * 2); ctx.fill();
        }
        if (cell.crop) {
          const crop = CROPS.find((c) => c.id === cell.crop);
          drawCrop(ctx, crop, cell.stage, pos.x + PLOT / 2, pos.y + PLOT - 18, time);
          if (cell.stage === 3) {
            ctx.fillStyle = 'rgba(46, 125, 50, 0.92)';
            roundRect(ctx, pos.x + PLOT / 2 - 24, pos.y + 6, 48, 16, 8);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `800 11px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.fillText('RIPE!', pos.x + PLOT / 2, pos.y + 14);
            ctx.textAlign = 'left';
          }
        }
        if (cell.weed) drawWeed(ctx, pos.x + PLOT / 2, pos.y + PLOT / 2);
        if (hovered) {
          ctx.strokeStyle = view.tool === 'can' ? '#6db7e8' : '#f2c14e';
          ctx.lineWidth = 3;
          roundRect(ctx, pos.x - 2, pos.y - 2, PLOT + 4, PLOT + 4, 12);
          ctx.stroke();
        }
      }
    }
    // The gardener stands by the cursor plot, watering can in hand.
    const cursor = view.cursor ?? { bed: 1, plot: 2 };
    const pos = plotPosition(cursor.bed, cursor.plot);
    drawGardener(ctx, pos.x + PLOT / 2, pos.y + PLOT + 34, view.watering, time);
    // Floating "+coins" texts.
    ctx.font = `800 18px ${FONT}`;
    ctx.textAlign = 'center';
    for (const float of state.floats) {
      const fpos = plotPosition(float.bed, float.plot);
      ctx.globalAlpha = Math.max(0, float.life);
      ctx.fillStyle = '#b8860b';
      ctx.fillText(float.text, fpos.x + PLOT / 2, fpos.y + 30 - (1 - float.life) * 30);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawBottomBar(state, view) {
    ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
    roundRect(ctx, 12, 612, VIEW.width - 24, 176, 12);
    ctx.fill();
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(state.message, 28, 646);
    const counts = [0, 0, 0, 0];
    for (const bed of state.beds) for (const cell of bed) if (cell.crop) counts[cell.stage] += 1;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = '#6b5a3e';
    ctx.fillText(`Growing now — sprouts ${counts[0]} · young ${counts[1]} · growing ${counts[2]} · ripe ${counts[3]}`, 28, 672);
    ctx.fillText(`Harvested ${state.harvestedCount} crops · earned ${state.earned} coins in all · best season ${view.best} coins`, 28, 694);
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `700 13px ${FONT}`;
    const tool = TOOLS.find((t) => t.id === view.tool);
    ctx.fillText(`Holding: ${tool.name} — ${tool.hint}`, 28, 724);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#6b5a3e';
    ctx.fillText('Keys: 1–5 seeds · C can · P plant · H harvest · X shovel · Tab switch tool · B buy seed · Space end day · M mute · Esc pause', 28, 748);
    ctx.fillText('Click a plot to use your tool. Water every day — dry crops stop growing, rain waters them for free.', 28, 770);
  }

  function drawOverlay(title, lines, footer) {
    ctx.fillStyle = 'rgba(40, 30, 15, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fffbe8';
    roundRect(ctx, 340, 190, 600, 380, 16);
    ctx.fill();
    ctx.fillStyle = '#3d2f1d';
    ctx.font = `800 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, 640, 250);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = '#5c4a33';
    lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 34));
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = '#4a7d3a';
    ctx.fillText(footer, 640, 300 + lines.length * 34 + 30);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, view, dt) {
    time += dt;
    // Sky and grass, tinted by the season.
    const season = SEASONS[state.season];
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = season.color;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 96, VIEW.width, VIEW.height - 96);
    ctx.globalAlpha = 1;
    // A drifting sun and a cloud or two.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1180, 130, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const cloudX = 900 + Math.sin(time * 0.05) * 40;
    ctx.beginPath(); ctx.ellipse(cloudX, 120, 46, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cloudX + 30, 128, 34, 12, 0, 0, Math.PI * 2); ctx.fill();

    drawHud(state, view);
    drawSidebar(state, view);
    drawGarden(state, view);
    drawDroplets(dt);
    drawBottomBar(state, view);

    if (screen === SCREEN_TITLE) {
      drawOverlay('🌻 Sunpatch Garden', [
        'Grow a garden through four seasons.',
        'Plant seeds, water them every day,',
        'harvest ripe crops and beat the season goal.',
        'Rain waters for free. Weeds steal the growth.',
      ], 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('Paused', ['The garden waits for you.', 'Your crops will not grow while paused.'], 'Press Space or click to carry on');
    } else if (screen === SCREEN_SUMMARY && state.daySummary) {
      drawOverlay(state.daySummary.title, state.daySummary.lines, 'Press Space or click to start the new day');
    }
  }

  return { draw, splash };
}
