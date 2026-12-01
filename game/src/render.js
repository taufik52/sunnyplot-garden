// Sunnyplot Garden — everything the player sees, drawn on one canvas.
// One clear job: turn the world into a calm, readable garden picture — beds with
// crops at every stage of growth, a gardener holding a watering can, the seed and
// harvest inventory, and the season's calendar on screen.
import {
  BEDS, CROPS, END_DAY_RECT, GARDEN, GARDEN_H, GARDEN_W, MAX_ENERGY, MUTE_RECT,
  PLOTS_PER_BED, SEASONS, SEASON_COLORS, SEASON_DAYS, SELL_RECT, SIDEBAR,
  TOOL_LABELS, TOOLS, TOPBAR_H, VIEW, WEATHER_LABEL, plotRect, seedBuyRect,
  seedRowRect, toolRect,
} from './config.js';
import { basketValue, cropById, readyCount, seasonDayOf, seasonOf, stageOf } from './world.js';
import { isMuted } from './audio.js';

const INK = '#3a2f23';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c49a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function skyFor(season) {
  if (season === 'Summer') return ['#bfe6f2', '#eaf7d8'];
  if (season === 'Autumn') return ['#f2d8a7', '#f7ecd2'];
  if (season === 'Winter') return ['#c3d9ec', '#eef4f8'];
  return ['#bfe8c9', '#eef7dd']; // Spring
}

function drawSky(ctx, world) {
  const [top, bottom] = skyFor(seasonOf(world.day));
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Gentle sun and drifting clouds.
  ctx.fillStyle = 'rgba(255, 236, 160, 0.9)';
  ctx.beginPath();
  ctx.arc(1210, 34, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[180, 26, 1], [520, 18, 0.7], [900, 30, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22 * s, cy + 3, 24 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass strip along the bottom of the garden.
  ctx.fillStyle = '#79b657';
  ctx.fillRect(0, 392, GARDEN.x + GARDEN_W, VIEW.height - 392);
  ctx.fillStyle = '#8cc667';
  ctx.fillRect(0, 392, GARDEN.x + GARDEN_W, 6);
}

function drawCalendar(ctx, world) {
  const x0 = 400;
  const y0 = 12;
  const cell = 18;
  const gap = 2;
  text(ctx, 'SEASON', x0 - 62, y0 + 14, 11, INK, '700');
  for (let s = 0; s < 4; s += 1) {
    const season = SEASONS[s];
    const gx = x0 + s * (SEASON_DAYS * (cell + gap) + 14);
    text(ctx, season.slice(0, 3).toUpperCase(), gx + 8, y0 - 2 + 12, 9, '#6b5a41', '700', 'left');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const day = s * SEASON_DAYS + d + 1;
      const cx = gx + d * (cell + gap);
      const yearDay = ((world.day - 1) % 28) + 1;
      const isToday = day === yearDay;
      const isPast = day < yearDay;
      ctx.fillStyle = isToday ? '#f2b705' : isPast ? SEASON_COLORS[season] : 'rgba(255,255,255,0.85)';
      roundRect(ctx, cx, y0 + 12, cell, cell, 4);
      ctx.fill();
      ctx.strokeStyle = isToday ? '#7a5200' : '#b09a72';
      ctx.lineWidth = isToday ? 2 : 1;
      ctx.stroke();
      text(ctx, String(day), cx + cell / 2, y0 + 12 + 13, 10, isToday ? '#4a3200' : INK, isToday ? '800' : '600', 'center');
    }
  }
  text(ctx, `${seasonOf(world.day)} · Day ${seasonDayOf(world.day)} of 7`, x0, y0 + 44, 11, '#5c4a33', '600');
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  ctx.fillRect(0, 0, VIEW.width, TOPBAR_H);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(0, TOPBAR_H - 2, VIEW.width, 2);
  text(ctx, 'SUNNYPLOT', 16, 26, 22, '#2e7d32', '800');
  text(ctx, 'GARDEN', 16, 46, 13, '#7a9a4d', '700');
  drawCalendar(ctx, world);
  text(ctx, `Day ${world.day}`, 1000, 24, 16, INK, '800');
  text(ctx, `${world.coins} coins`, 1000, 44, 13, '#8a6d00', '700');
  text(ctx, `Score ${world.score}`, 1110, 24, 13, INK, '700');
  text(ctx, `${WEATHER_LABEL[world.weather]}`, 1110, 44, 13, '#5c7a8a', '700');
  // Mute button.
  ctx.fillStyle = '#fff';
  roundRect(ctx, MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, 6);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.stroke();
  text(ctx, isMuted() ? 'X' : '♪', MUTE_RECT.x + 14, MUTE_RECT.y + 20, 15, INK, '800', 'center');
}

function drawPlant(ctx, plot, rect) {
  const cx = rect.x + rect.w / 2;
  const ground = rect.y + rect.h - 14;
  const crop = cropById(plot.crop);
  const stage = stageOf(plot);
  const sway = Math.sin(Date.now() / 900 + plot.bed * 3 + plot.col) * 1.5;
  if (stage === 'seed') {
    // Freshly sown: seed dots with the first tiny green shoots.
    ctx.fillStyle = '#6b4a2f';
    for (const [dx, dy] of [[-8, 0], [0, -4], [8, 0]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, ground - 4 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5da24a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 4, ground - 6);
    ctx.quadraticCurveTo(cx - 6, ground - 12, cx - 9, ground - 14);
    ctx.moveTo(cx + 4, ground - 6);
    ctx.quadraticCurveTo(cx + 6, ground - 12, cx + 9, ground - 14);
    ctx.stroke();
    return;
  }
  const leaf = crop.leaf;
  if (stage === 'sprout') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, ground);
    ctx.quadraticCurveTo(cx - 6, ground - 12, cx - 10, ground - 16);
    ctx.moveTo(cx, ground);
    ctx.quadraticCurveTo(cx + 6, ground - 12, cx + 10, ground - 16);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 10, ground - 16, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, ground - 16, 6, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Bush body for growing / mature / ready.
  const size = stage === 'growing' ? 0.7 : 1;
  ctx.fillStyle = leaf;
  for (const [dx, dy, r] of [[-12, -10, 11], [0, -16, 13], [12, -10, 11], [0, -6, 12]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * size + sway, ground + dy * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.id === 'sunflower') {
    // Tall stem and a big yellow head.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, ground);
    ctx.lineTo(cx + sway, ground - 52);
    ctx.stroke();
    ctx.fillStyle = '#f2b705';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + sway + Math.cos(a) * 13, ground - 56 + Math.sin(a) * 13, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx + sway, ground - 56, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 'mature' || stage === 'ready') {
    ctx.fillStyle = crop.color;
    const fruits = crop.id === 'pumpkin'
      ? [[0, -6, 15]]
      : crop.id === 'moonberry'
        ? [[-10, -12, 4], [4, -18, 4], [10, -8, 4]]
        : crop.id === 'carrot'
          ? [[-6, -2, 4], [6, -2, 4]]
          : [[-9, -12, 5], [6, -16, 5], [10, -6, 4]];
    for (const [dx, dy, r] of fruits) {
      ctx.beginPath();
      ctx.arc(cx + dx + sway, ground + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 'ready') {
    // Sparkle: this bed is ready to harvest.
    ctx.fillStyle = '#fff3a0';
    ctx.strokeStyle = '#e0a800';
    ctx.lineWidth = 1;
    for (const [dx, dy] of [[-20, -30], [20, -34], [0, -44]]) {
      const x = cx + dx;
      const y = ground + dy;
      ctx.beginPath();
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x + 1.5, y - 1.5);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x + 1.5, y + 1.5);
      ctx.lineTo(x, y + 5);
      ctx.lineTo(x - 1.5, y + 1.5);
      ctx.lineTo(x - 5, y);
      ctx.lineTo(x - 1.5, y - 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(242, 183, 5, 0.9)';
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
    ctx.stroke();
  }
}

function drawBeds(ctx, world, input) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    // Wooden bed frame around the row.
    const fx = GARDEN.x - 8;
    const fy = GARDEN.y + bed * (92 + 14) - 8;
    ctx.fillStyle = '#a9805a';
    roundRect(ctx, fx, fy, GARDEN_W + 16, 92 + 16, 10);
    ctx.fill();
    ctx.fillStyle = '#8a6a45';
    roundRect(ctx, fx + 4, fy + 4, GARDEN_W + 8, 92 + 8, 8);
    ctx.fill();
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const plot = world.plots[bed * PLOTS_PER_BED + col];
      const rect = plotRect(bed, col);
      ctx.fillStyle = plot.watered ? '#5d3f27' : '#8a6238';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      // Soil furrows.
      ctx.strokeStyle = plot.watered ? '#4a3018' : '#754d2a';
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i += 1) {
        const y = rect.y + (rect.h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(rect.x + 8, y);
        ctx.lineTo(rect.x + rect.w - 8, y);
        ctx.stroke();
      }
      if (plot.watered) {
        ctx.fillStyle = 'rgba(120, 190, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(rect.x + rect.w - 18, rect.y + 14, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (plot.crop) drawPlant(ctx, plot, rect);
      if (input && input.hoverPlot && input.hoverPlot.bed === bed && input.hoverPlot.col === col) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 8);
        ctx.stroke();
      }
    }
  }
}

function drawGardener(ctx, world, time) {
  const x = 84;
  const y = 470;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green overalls, warm shirt.
  ctx.fillStyle = '#4a7d3a';
  roundRect(ctx, x - 16, y - 46, 32, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#e8a34c';
  roundRect(ctx, x - 16, y - 46, 32, 14, 8);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 56, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(x, y - 64, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b45a';
  ctx.beginPath();
  ctx.arc(x, y - 64, 11, Math.PI, 0);
  ctx.fill();
  // Arm + watering can in hand.
  const watering = world.tool === 'water';
  const tilt = watering ? -0.25 : 0.1;
  ctx.save();
  ctx.translate(x + 16, y - 38);
  ctx.rotate(tilt);
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(12, 6);
  ctx.stroke();
  // The can: grey body, spout, handle.
  ctx.fillStyle = '#7d8a99';
  roundRect(ctx, 10, -6, 26, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#6b7a89';
  ctx.beginPath();
  ctx.moveTo(36, 2);
  ctx.lineTo(50, -6);
  ctx.lineTo(50, -2);
  ctx.lineTo(36, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d6b7a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(16, -6, 9, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
  // Water droplets when the can is in hand.
  if (watering) {
    ctx.fillStyle = 'rgba(120, 190, 255, 0.9)';
    const drop = (time / 300) % 1;
    for (let i = 0; i < 3; i += 1) {
      const t = (drop + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(x + 52 + i * 4, y - 44 + t * 34, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Decorative flowers along the strip.
  for (const [fx, color] of [[220, '#e86a8a'], [300, '#f2b705'], [380, '#ffffff'], [700, '#e86a8a'], [780, '#f2b705'], [840, '#b678e0']]) {
    ctx.strokeStyle = '#3f7d33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, 470);
    ctx.lineTo(fx, 448);
    ctx.stroke();
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, 446 + Math.sin(a) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(fx, 446, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // The day's message, right of the gardener.
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  roundRect(ctx, 150, 404, GARDEN_W - 134, 56, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.stroke();
  text(ctx, world.message, 164, 428, 14, INK, '600');
  text(ctx, `Energy ${world.energy}/${MAX_ENERGY}  •  ${readyCount(world)} crop${readyCount(world) === 1 ? '' : 's'} ready to harvest  •  Keys: 1-5 seeds, Q/W/E/R tools, Space end day`, 164, 448, 11, '#6b5a41', '600');
}

function drawSidebar(ctx, world) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'TOOLS', SIDEBAR.x + 10, SIDEBAR.y + 20, 12, '#6b5a41', '800');
  for (let i = 0; i < TOOLS.length; i += 1) {
    const r = toolRect(i);
    const active = world.tool === TOOLS[i];
    ctx.fillStyle = active ? '#2e7d32' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#1b4d1e' : PANEL_EDGE;
    ctx.stroke();
    text(ctx, TOOL_LABELS[TOOLS[i]], r.x + r.w / 2, r.y + 27, 13, active ? '#fff' : INK, '700', 'center');
  }
  text(ctx, 'SEEDS — click a row to plant, + to buy', SIDEBAR.x + 10, SIDEBAR.y + 92, 11, '#6b5a41', '800');
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedRowRect(i);
    const selected = world.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#e8f3d8' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.strokeStyle = selected ? '#2e7d32' : '#e8dcc0';
    ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(r.x + 14, r.y + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 28, r.y + 19, 13, INK, '700');
    const fav = crop.season === seasonOf(world.day) ? ' ★ in season' : '';
    text(ctx, `${crop.days}d · ${crop.sell}c${fav}`, r.x + 108, r.y + 19, 11, '#6b5a41', '600');
    text(ctx, `×${world.seeds[crop.id] ?? 0}`, r.x + r.w - 72, r.y + 19, 13, INK, '800');
    const b = seedBuyRect(i);
    ctx.fillStyle = '#f2b705';
    roundRect(ctx, b.x, b.y, b.w, b.h, 5);
    ctx.fill();
    text(ctx, `+${crop.seed}c`, b.x + b.w / 2, b.y + 17, 10, '#4a3200', '800', 'center');
  }
  text(ctx, 'HARVEST BASKET', SIDEBAR.x + 10, SIDEBAR.y + 262, 12, '#6b5a41', '800');
  const parts = CROPS.filter((c) => (world.basket[c.id] ?? 0) > 0)
    .map((c) => `${world.basket[c.id]} ${c.name}`);
  text(ctx, parts.length ? parts.join(' · ') : 'Empty — harvest ripe crops!', SIDEBAR.x + 10, SIDEBAR.y + 282, 12, INK, '600');
  // Sell + End Day buttons.
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, SELL_RECT.x, SELL_RECT.y, SELL_RECT.w, SELL_RECT.h, 8);
  ctx.fill();
  text(ctx, `SELL ALL (${basketValue(world)}c)`, SELL_RECT.x + SELL_RECT.w / 2, SELL_RECT.y + 22, 13, '#4a3200', '800', 'center');
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 8);
  ctx.fill();
  text(ctx, 'END DAY →', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 22, 13, '#fff', '800', 'center');
  text(ctx, `${WEATHER_LABEL[world.weather]} today${world.weather === 'rainy' ? ' — free watering!' : ''} · Festival every 28 days`, SIDEBAR.x + 10, SIDEBAR.y + 352, 11, '#5c7a8a', '600');
  text(ctx, 'Tip: water every day — dry crops barely grow.', SIDEBAR.x + 10, SIDEBAR.y + 372, 11, '#6b5a41', '600');
}

function drawOverlay(ctx, title, lines, action) {
  ctx.fillStyle = 'rgba(30, 45, 25, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 290, 70, 700, 340, 16);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, title, 640, 130, 34, '#2e7d32', '800', 'center');
  let y = 170;
  for (const line of lines) {
    text(ctx, line, 640, y, 15, INK, '600', 'center');
    y += 26;
  }
  text(ctx, action, 640, 380, 15, '#8a6d00', '800', 'center');
}

export function draw(ctx, world, input, screen, time) {
  drawSky(ctx, world);
  drawTopBar(ctx, world);
  drawBeds(ctx, world, input);
  drawGardener(ctx, world, time);
  drawSidebar(ctx, world);
  if (screen === 'title') {
    drawOverlay(ctx, 'SUNNYPLOT GARDEN', [
      'A calm little garden of your own. Plant seeds, water them,',
      'harvest what ripens, and sell it at market. Each season',
      'favours different crops — plant with the calendar, not against it.',
      '',
      'Click a bed to use your tool. Keys: 1-5 pick seeds,',
      'Q plant · W water · E harvest · R clear · Space end day · M mute.',
    ], 'Click or press Enter to start planting');
  } else if (screen === 'help') {
    drawOverlay(ctx, 'HOW TO PLAY', [
      '1. Pick a seed (click a seed row, or keys 1-5).',
      '2. Plant it in an empty bed, then water it (W).',
      '3. Watered crops grow each day; dry ones barely do.',
      '4. Harvest ripe crops (E) when they sparkle, sell them,',
      '   and buy more seeds. End the day (Space) to grow on.',
      '5. Mind the seasons: in-season crops grow 1.5x faster.',
      '   Rain waters every bed for free. A festival comes every 28 days.',
    ], 'Press H or Escape to return to the garden');
  }
}
