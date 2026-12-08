// ============================================================================
// 🏰 DRAGON SWAP — Match-3 Tower Defense (Inspired by Tower Swap!)
// Day Phase: Free adjacent swaps to match 3+ resources into upgradable towers!
// Night Phase: Dragons march down warning lanes — towers auto-fire to defend!
// ============================================================================

import { saveProfile } from "./edu-games.js";

const COLS = 7;
const ROWS = 7;
const CELL = 68;
const GRID_X = 42;
const GRID_Y = 74;
const W = GRID_X * 2 + COLS * CELL; // 560
const H = GRID_Y + ROWS * CELL + 76; // 626

// Tile Types:
// Resources (tier 0): stone, wood, powder, ice, gold
// Defenses (tier 1..3): arrow, ballista, cannon, wall, chest
const RESOURCES = ["stone", "wood", "powder", "ice", "gold"];

const TILE_META = {
  stone:    { emoji: "🪨", bg: "#3b4358", border: "#7d88a8", name: "Stone",    evolves: "arrow" },
  wood:     { emoji: "🪵", bg: "#593b27", border: "#b87a4b", name: "Wood",     evolves: "ballista" },
  powder:   { emoji: "💣", bg: "#4a2736", border: "#e0587a", name: "Powder",   evolves: "cannon" },
  ice:      { emoji: "🧊", bg: "#1c4a66", border: "#6ee2ff", name: "Ice",      evolves: "wall" },
  gold:     { emoji: "🪙", bg: "#5c4a17", border: "#ffde42", name: "Gold",     evolves: "chest" },

  arrow:    { emoji: "🏹", bg: "#27416b", border: "#6cb8ff", name: "Arrow",    evolves: "arrow",    dmg: 14, cd: 0.72, range: 230, color: "#6cb8ff" },
  ballista: { emoji: "🎯", bg: "#6b3c1b", border: "#ffaa4c", name: "Ballista", evolves: "ballista", dmg: 30, cd: 1.15, range: 360, color: "#ffaa4c", pierce: true },
  cannon:   { emoji: "💥", bg: "#6e1c2e", border: "#ff5c7c", name: "Cannon",   evolves: "cannon",   dmg: 24, cd: 1.35, range: 220, color: "#ff5c7c", aoe: 62 },
  wall:     { emoji: "❄️", bg: "#1b6b82", border: "#8ef4ff", name: "Ice Wall", evolves: "wall",     dmg: 6,  cd: 1.25, range: 140, color: "#8ef4ff", slow: true },
  chest:    { emoji: "🎁", bg: "#7a5b14", border: "#ffea70", name: "Chest",    evolves: "chest" },
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeResourceTile() {
  const type = RESOURCES[randInt(0, RESOURCES.length - 1)];
  return { type, tier: 0, cd: 0, hp: 0, maxHp: 0, pop: 1.0 };
}

function makeDefenseTile(type, tier = 1) {
  const t = Math.min(3, Math.max(1, tier));
  const wallHp = type === "wall" ? 65 * t : 0;
  return { type, tier: t, cd: 0.2, hp: wallHp, maxHp: wallHp, pop: 1.0 };
}

export class DragonSwapGame {
  constructor(containerEl, playSfx, onProfileUpdated) {
    this.root = containerEl;
    this.playSfx = playSfx;
    this.onProfileUpdated = onProfileUpdated;
    this.profile = null;
    this.active = false;
    this.raf = null;
    this.state = null;
    this.lastTime = 0;
  }

  setProfile(profile) {
    this.profile = profile;
  }

  stop() {
    this.active = false;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  open() {
    this.stop();
    this.active = true;
    this.startNewRun();
  }

  startNewRun() {
    // Build initial board with zero accidental instant matches
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        let tile = makeResourceTile();
        let guard = 0;
        while (guard < 20) {
          guard++;
          const left2 = c >= 2 && grid[r][c - 1].type === tile.type && grid[r][c - 2].type === tile.type;
          const up2 = r >= 2 && grid[r - 1][c].type === tile.type && grid[r - 2][c].type === tile.type;
          if (!left2 && !up2) break;
          tile = makeResourceTile();
        }
        grid[r][c] = tile;
      }
    }

    // Give the player 1 starter Arrow Tower in the middle so Day 1 is welcoming!
    grid[ROWS - 2][3] = makeDefenseTile("arrow", 1);

    this.state = {
      grid,
      phase: "day", // "day" | "night" | "gameover"
      day: 1,
      swaps: 5,
      score: 0,
      castleHp: 100,
      castleMaxHp: 100,
      selected: null, // { r, c }
      dragStart: null, // { r, c, x, y }
      dragSwapped: false,
      warnLanes: [],
      spawnQueue: [],
      spawnTimer: 0,
      dragons: [],
      projectiles: [],
      particles: [],
      floats: [],
      nightBlend: 0,
      banner: "DAY 1 — Swap any 2 adjacent tiles to match 3 & build towers!",
    };
    this.planWave(1);

    const best = this.profile?.towerBestDay || 1;
    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="edu-pack-name" id="tsTitle">🏰 Day 1 · Swaps: 5</div>
          <div class="edu-progress" id="tsHud">♥ 100 · Best: Day ${best}</div>
        </div>
        <canvas id="tsCanvas" width="${W}" height="${H}" style="touch-action:none;max-width:520px;width:100%;height:auto;border-radius:12px;border:2px solid #2be4ff;"></canvas>
        <div class="edu-feedback" id="tsFb">Swap any 2 adjacent tiles! Match 3 resources to build towers · Tap 🎁 Chests to open!</div>
        <div class="ts-bar">
          <button class="speak-btn" id="tsFightBtn">⚔️ Start Night Now</button>
          <button class="hint-btn" id="tsRestartBtn">↻ New Castle</button>
        </div>
        <div class="ts-legend">
          <span>🪨→🏹 Arrow</span>
          <span>🪵→🎯 Ballista</span>
          <span>💣→💥 Cannon (AoE)</span>
          <span>🧊→❄️ Ice Wall</span>
          <span>🪙→🎁 Chest (+Swaps!)</span>
        </div>
      </div>
    `;

    const canvas = this.root.querySelector("#tsCanvas");
    this.bindCanvasInput(canvas);

    this.root.querySelector("#tsFightBtn").addEventListener("click", () => {
      if (this.state?.phase === "day") this.beginNight();
    });
    this.root.querySelector("#tsRestartBtn").addEventListener("click", () => this.startNewRun());

    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  planWave(day) {
    const s = this.state;
    const isBoss = day % 5 === 0;
    const count = isBoss ? 3 + Math.floor(day / 2) : Math.min(18, 2 + day * 2);
    const lanesSet = new Set();
    const queue = [];

    const bossLane = randInt(1, COLS - 2);
    if (isBoss) {
      lanesSet.add(bossLane);
      queue.push({
        col: bossLane,
        kind: "boss",
        hp: 260 + day * 55,
        speed: 22,
        dmg: 28,
        delay: 1.6,
      });
    }

    for (let i = 0; i < count; i++) {
      const col = randInt(0, COLS - 1);
      lanesSet.add(col);
      const r = Math.random();
      let kind = "green";
      let hp = 26 + day * 11;
      let speed = 34 + Math.min(day * 1.6, 22);
      let dmg = 10;
      if (day >= 3 && r < 0.35) {
        kind = "red";
        hp = 22 + day * 9;
        speed = 48 + Math.min(day * 2.0, 26);
        dmg = 12;
      } else if (day >= 4 && r > 0.72) {
        kind = "purple";
        hp = 48 + day * 18;
        speed = 26 + Math.min(day * 1.1, 14);
        dmg = 16;
      }
      queue.push({ col, kind, hp, speed, dmg, delay: 0.65 + Math.random() * 0.6 });
    }

    s.warnLanes = Array.from(lanesSet);
    s.bossLane = isBoss ? bossLane : -1;
    s.spawnQueue = queue;
  }

  bindCanvasInput(canvas) {
    const getCell = (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const py = ((e.clientY - rect.top) / rect.height) * H;
      const c = Math.floor((px - GRID_X) / CELL);
      const r = Math.floor((py - GRID_Y) / CELL);
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) return { r, c, px, py };
      return null;
    };

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const s = this.state;
      if (!s) return;
      if (s.phase === "gameover") {
        this.startNewRun();
        return;
      }
      if (s.phase !== "day") return;

      const hit = getCell(e);
      if (!hit) return;

      // Tapping a Treasure Chest opens it immediately for bonus swaps/repair!
      const tile = s.grid[hit.r][hit.c];
      if (tile && tile.type === "chest") {
        this.openChest(hit.r, hit.c);
        return;
      }

      canvas.setPointerCapture(e.pointerId);
      s.dragStart = { r: hit.r, c: hit.c, x: hit.px, y: hit.py };
      s.dragSwapped = false;

      if (s.selected) {
        const dr = Math.abs(s.selected.r - hit.r);
        const dc = Math.abs(s.selected.c - hit.c);
        if (dr + dc === 1) {
          this.performSwap(s.selected.r, s.selected.c, hit.r, hit.c);
          s.selected = null;
          s.dragSwapped = true;
          return;
        }
        if (dr === 0 && dc === 0) {
          s.selected = null;
          return;
        }
      }
      s.selected = { r: hit.r, c: hit.c };
    });

    canvas.addEventListener("pointermove", (e) => {
      const s = this.state;
      if (!s || s.phase !== "day" || !s.dragStart || s.dragSwapped) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const py = ((e.clientY - rect.top) / rect.height) * H;
      const dx = px - s.dragStart.x;
      const dy = py - s.dragStart.y;
      if (Math.hypot(dx, dy) < 22) return;

      let tr = s.dragStart.r;
      let tc = s.dragStart.c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
      else tr += dy > 0 ? 1 : -1;

      if (tr >= 0 && tr < ROWS && tc >= 0 && tc < COLS) {
        this.performSwap(s.dragStart.r, s.dragStart.c, tr, tc);
        s.selected = null;
        s.dragSwapped = true;
      }
    });

    const endDrag = () => {
      if (this.state) this.state.dragStart = null;
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
  }

  openChest(r, c) {
    const s = this.state;
    const chest = s.grid[r][c];
    if (!chest || chest.type !== "chest") return;
    const bonusSwaps = 1 + chest.tier;
    const heal = 12 * chest.tier;
    s.swaps += bonusSwaps;
    s.castleHp = Math.min(s.castleMaxHp, s.castleHp + heal);
    s.score += 150 * chest.tier;
    s.grid[r][c] = makeResourceTile();
    this.playSfx(10);

    const cx = GRID_X + c * CELL + CELL / 2;
    const cy = GRID_Y + r * CELL + CELL / 2;
    this.spawnBurst(cx, cy, "#ffde42", 18);
    s.floats.push({ x: cx, y: cy, text: `+${bonusSwaps} SWAPS!`, col: "#ffde42", life: 1.2 });
    this.setFb(`🎁 Chest opened! +${bonusSwaps} Swaps & +${heal} Castle HP!`, "#ffde42");
    this.updateHud();
  }

  performSwap(r1, c1, r2, c2) {
    const s = this.state;
    if (s.phase !== "day" || s.swaps <= 0) return;
    const tmp = s.grid[r1][c1];
    s.grid[r1][c1] = s.grid[r2][c2];
    s.grid[r2][c2] = tmp;
    s.swaps -= 1;
    this.playSfx(1);

    const matched = this.resolveMatches(r2, c2);
    if (!matched) {
      this.setFb("Tiles swapped! Line up 3 matching tiles to forge towers.", "#4fe8ff");
    }
    this.updateHud();

    if (s.swaps <= 0 && s.phase === "day") {
      setTimeout(() => {
        if (this.state === s && s.phase === "day" && s.swaps <= 0) {
          this.beginNight();
        }
      }, 420);
    }
  }

  resolveMatches(anchorR, anchorC) {
    const s = this.state;
    let anyMatch = false;

    for (let pass = 0; pass < 6; pass++) {
      const groups = this.findMatchGroups();
      if (groups.length === 0) break;
      anyMatch = true;

      for (const grp of groups) {
        const first = grp[0];
        const sample = s.grid[first.r][first.c];
        if (!sample) continue;
        const meta = TILE_META[sample.type];
        if (!meta) continue;

        // Place upgraded tower on the swapped anchor if inside group, else center cell
        let target = grp.find((p) => p.r === anchorR && p.c === anchorC) || grp[Math.floor(grp.length / 2)];
        const newType = meta.evolves;
        let newTier = sample.tier + 1;
        if (grp.length >= 4) {
          newTier = Math.min(3, newTier + 1);
          s.swaps += 1; // 4+ match bonus swap!
        }

        // Clear group cells
        for (const p of grp) {
          const cx = GRID_X + p.c * CELL + CELL / 2;
          const cy = GRID_Y + p.r * CELL + CELL / 2;
          this.spawnBurst(cx, cy, meta.border, 8);
          s.grid[p.r][p.c] = null;
        }

        s.grid[target.r][target.c] = makeDefenseTile(newType, newTier);
        s.score += grp.length * 40 * newTier;
        const tx = GRID_X + target.c * CELL + CELL / 2;
        const ty = GRID_Y + target.r * CELL + CELL / 2;
        const label = grp.length >= 4
          ? `${TILE_META[newType].emoji} T${newTier} +1 SWAP!`
          : `${TILE_META[newType].emoji} ${TILE_META[newType].name} T${newTier}!`;
        s.floats.push({ x: tx, y: ty, text: label, col: "#4ff5a5", life: 1.25 });
        this.setFb(`★ Forged ${TILE_META[newType].emoji} ${TILE_META[newType].name} Tier ${newTier}!`, "#4ff5a5");
        this.playSfx(grp.length >= 4 ? 12 : 4);
      }

      // Gravity drop & refill top with fresh resources
      for (let c = 0; c < COLS; c++) {
        let writeR = ROWS - 1;
        for (let r = ROWS - 1; r >= 0; r--) {
          if (s.grid[r][c] !== null) {
            s.grid[writeR][c] = s.grid[r][c];
            if (writeR !== r) s.grid[r][c] = null;
            writeR--;
          }
        }
        while (writeR >= 0) {
          s.grid[writeR][c] = makeResourceTile();
          writeR--;
        }
      }
    }

    return anyMatch;
  }

  findMatchGroups() {
    const s = this.state;
    const matchKey = (t) => (t && t.tier < 3 ? `${t.type}_${t.tier}` : null);
    const runs = [];

    // Horizontal runs
    for (let r = 0; r < ROWS; r++) {
      let c = 0;
      while (c < COLS) {
        const k = matchKey(s.grid[r][c]);
        let end = c + 1;
        while (k && end < COLS && matchKey(s.grid[r][end]) === k) end++;
        if (k && end - c >= 3) {
          const pts = [];
          for (let x = c; x < end; x++) pts.push({ r, c: x });
          runs.push(pts);
        }
        c = end;
      }
    }

    // Vertical runs
    for (let c = 0; c < COLS; c++) {
      let r = 0;
      while (r < ROWS) {
        const k = matchKey(s.grid[r][c]);
        let end = r + 1;
        while (k && end < ROWS && matchKey(s.grid[end][c]) === k) end++;
        if (k && end - r >= 3) {
          const pts = [];
          for (let y = r; y < end; y++) pts.push({ r: y, c });
          runs.push(pts);
        }
        r = end;
      }
    }

    // Merge overlapping L/T runs of the same key
    const merged = [];
    const used = new Set();
    for (let i = 0; i < runs.length; i++) {
      if (used.has(i)) continue;
      used.add(i);
      const map = new Map();
      const k = matchKey(s.grid[runs[i][0].r][runs[i][0].c]);
      for (const p of runs[i]) map.set(`${p.r},${p.c}`, p);
      let grew = true;
      while (grew) {
        grew = false;
        for (let j = 0; j < runs.length; j++) {
          if (used.has(j)) continue;
          const kj = matchKey(s.grid[runs[j][0].r][runs[j][0].c]);
          if (kj !== k) continue;
          if (runs[j].some((p) => map.has(`${p.r},${p.c}`))) {
            used.add(j);
            for (const p of runs[j]) map.set(`${p.r},${p.c}`, p);
            grew = true;
          }
        }
      }
      merged.push(Array.from(map.values()));
    }
    return merged;
  }

  beginNight() {
    const s = this.state;
    if (!s || s.phase !== "day") return;
    s.phase = "night";
    s.selected = null;
    s.spawnTimer = 0.25;
    this.playSfx(9);
    this.setFb(
      s.bossLane >= 0
        ? `👑 NIGHT ${s.day} — MOTHER OF DRAGONS APPROACHES!`
        : `🌙 NIGHT ${s.day} — Dragons attacking! Your towers are firing!`,
      "#ff72d2"
    );
    this.updateHud();
  }

  update(dt) {
    const s = this.state;
    if (!s) return;

    // Smooth Day <-> Night sky transition
    const targetNight = s.phase === "night" ? 1 : 0;
    s.nightBlend += (targetNight - s.nightBlend) * Math.min(1, dt * 4);

    // Animate tile pop scale
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = s.grid[r][c];
        if (t && t.pop > 0) t.pop = Math.max(0, t.pop - dt * 4);
      }
    }

    // Particles & floating text
    for (const p of s.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    s.particles = s.particles.filter((p) => p.life > 0);

    for (const f of s.floats) {
      f.y -= 28 * dt;
      f.life -= dt;
    }
    s.floats = s.floats.filter((f) => f.life > 0);

    if (s.phase !== "night") return;

    // 1. Spawn dragons from wave queue
    if (s.spawnQueue.length > 0) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        const next = s.spawnQueue.shift();
        s.spawnTimer = next.delay;
        s.dragons.push({
          col: next.col,
          x: GRID_X + next.col * CELL + CELL / 2,
          y: GRID_Y - 14,
          kind: next.kind,
          hp: next.hp,
          maxHp: next.hp,
          speed: next.speed,
          dmg: next.dmg,
          slowTimer: 0,
          hitFlash: 0,
          biteCd: 0,
        });
      }
    }

    // 2. Move dragons & Ice Wall blocking!
    const castleY = GRID_Y + ROWS * CELL + 12;
    for (const d of s.dragons) {
      if (d.slowTimer > 0) d.slowTimer -= dt;
      if (d.hitFlash > 0) d.hitFlash -= dt;

      // Check if an Ice Wall sits right in front of this dragon
      const rowAhead = Math.floor((d.y + 18 - GRID_Y) / CELL);
      let blocked = false;
      if (rowAhead >= 0 && rowAhead < ROWS) {
        const cellTile = s.grid[rowAhead][d.col];
        if (cellTile && cellTile.type === "wall") {
          blocked = true;
          d.slowTimer = Math.max(d.slowTimer, 1.0);
          d.biteCd -= dt;
          if (d.biteCd <= 0) {
            d.biteCd = 0.65;
            cellTile.hp -= d.dmg;
            this.spawnBurst(d.x, GRID_Y + rowAhead * CELL + CELL / 2, "#8ef4ff", 6);
            if (cellTile.hp <= 0) {
              s.grid[rowAhead][d.col] = makeResourceTile();
            }
          }
        }
      }

      if (!blocked) {
        const spd = d.speed * (d.slowTimer > 0 ? 0.5 : 1.0);
        d.y += spd * dt;
      }

      if (d.y >= castleY) {
        d.dead = true;
        s.castleHp = Math.max(0, s.castleHp - d.dmg);
        this.playSfx(6);
        this.spawnBurst(d.x, castleY, "#ff4d6d", 16);
        s.floats.push({ x: d.x, y: castleY - 12, text: `-${d.dmg} ♥`, col: "#ff4d6d", life: 1.0 });
        this.updateHud();
        if (s.castleHp <= 0) {
          s.phase = "gameover";
          this.setFb(`Castle fell on Day ${s.day}! Tap the board to rebuild!`, "#ffde42");
          return;
        }
      }
    }

    // 3. Towers auto-fire at dragons!
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = s.grid[r][c];
        if (!t || t.tier === 0 || t.type === "chest") continue;
        const meta = TILE_META[t.type];
        if (!meta.dmg) continue;

        t.cd -= dt;
        if (t.cd > 0) continue;

        const tx = GRID_X + c * CELL + CELL / 2;
        const ty = GRID_Y + r * CELL + CELL / 2;
        const range = meta.range + (t.tier - 1) * 35;

        // Target dragon closest to the castle within range
        let best = null;
        for (const d of s.dragons) {
          if (d.dead || d.hp <= 0) continue;
          const dist = Math.hypot(d.x - tx, d.y - ty);
          if (dist <= range && (!best || d.y > best.y)) best = d;
        }
        if (best) {
          t.cd = meta.cd / (1 + (t.tier - 1) * 0.22);
          const dmg = Math.round(meta.dmg * (t.tier === 1 ? 1 : t.tier === 2 ? 2.1 : 3.6));
          const ang = Math.atan2(best.y - ty, best.x - tx);
          s.projectiles.push({
            x: tx,
            y: ty,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            dmg,
            col: meta.color,
            aoe: meta.aoe || 0,
            slow: !!meta.slow,
            pierce: !!meta.pierce,
            hitSet: new Set(),
            life: 1.4,
          });
          this.playSfx(8);
        }
      }
    }

    // 4. Move projectiles & apply hits
    for (const p of s.projectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      for (const d of s.dragons) {
        if (d.dead || d.hp <= 0 || p.hitSet.has(d)) continue;
        const rad = d.kind === "boss" ? 28 : 18;
        if (Math.hypot(d.x - p.x, d.y - p.y) <= rad) {
          p.hitSet.add(d);
          if (p.aoe > 0) {
            // Cannon AoE splash!
            this.spawnBurst(p.x, p.y, "#ff9933", 14);
            this.playSfx(9);
            for (const d2 of s.dragons) {
              if (!d2.dead && Math.hypot(d2.x - p.x, d2.y - p.y) <= p.aoe) {
                this.damageDragon(d2, p.dmg, false);
              }
            }
            p.life = 0;
            break;
          } else {
            this.damageDragon(d, p.dmg, p.slow);
            if (!p.pierce) {
              p.life = 0;
              break;
            }
          }
        }
      }
    }
    s.projectiles = s.projectiles.filter((p) => p.life > 0);
    s.dragons = s.dragons.filter((d) => !d.dead && d.hp > 0);

    // 5. Dawn! Wave cleared!
    if (s.spawnQueue.length === 0 && s.dragons.length === 0 && s.phase === "night") {
      s.day += 1;
      s.swaps += 5;
      s.phase = "day";
      s.projectiles = [];
      this.playSfx(7);

      if (this.profile) {
        this.profile.stars += 3;
        if (s.day > (this.profile.towerBestDay || 1)) {
          this.profile.towerBestDay = s.day;
        }
        saveProfile(this.profile);
        this.onProfileUpdated();
      }
      this.planWave(s.day);
      this.setFb(`☀️ DAWN OF DAY ${s.day}! +5 Swaps & +3 ★ — Prepare for tonight!`, "#ffde42");
      this.updateHud();
    }
  }

  damageDragon(d, dmg, slow) {
    const s = this.state;
    d.hp -= dmg;
    d.hitFlash = 0.12;
    if (slow) d.slowTimer = 2.0;
    if (d.hp <= 0 && !d.dead) {
      d.dead = true;
      const pts = d.kind === "boss" ? 500 : 40;
      s.score += pts;
      this.spawnBurst(d.x, d.y, d.kind === "boss" ? "#ffde42" : "#ff72d2", d.kind === "boss" ? 30 : 12);
      if (d.kind === "boss") {
        s.floats.push({ x: d.x, y: d.y, text: "👑 BOSS SLAIN!", col: "#ffde42", life: 1.5 });
        this.playSfx(7);
      }
    }
  }

  spawnBurst(x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, col, life: 0.45,
      });
    }
  }

  setFb(text, col = "#4fe8ff") {
    const el = this.root.querySelector("#tsFb");
    if (el) {
      el.style.color = col;
      el.textContent = text;
    }
  }

  updateHud() {
    const s = this.state;
    if (!s) return;
    const t = this.root.querySelector("#tsTitle");
    const h = this.root.querySelector("#tsHud");
    const best = this.profile?.towerBestDay || s.day;
    if (t) {
      t.textContent = s.phase === "day"
        ? `☀️ Day ${s.day} · Swaps: ${s.swaps}`
        : `🌙 Night ${s.day} · Dragons: ${s.dragons.length + s.spawnQueue.length}`;
    }
    if (h) h.textContent = `♥ ${s.castleHp} · Score ${s.score} · Best Day ${best}`;
  }

  render() {
    const canvas = this.root.querySelector("#tsCanvas");
    const s = this.state;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");

    // Sky background (Day azure -> Night midnight)
    const r = Math.round(24 - s.nightBlend * 14);
    const g = Math.round(44 - s.nightBlend * 32);
    const b = Math.round(88 - s.nightBlend * 56);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, W, H);

    // Top Dragon Spawn Zone + Warning Arrows!
    ctx.fillStyle = "rgba(10, 14, 30, 0.55)";
    ctx.fillRect(GRID_X, 14, COLS * CELL, 52);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let c = 0; c < COLS; c++) {
      const cx = GRID_X + c * CELL + CELL / 2;
      if (s.bossLane === c) {
        ctx.fillStyle = "#ff4d6d";
        ctx.font = "bold 13px ui-monospace, monospace";
        ctx.fillText("👑 BOSS", cx, 30);
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("▼", cx, 50);
      } else if (s.warnLanes.includes(c)) {
        ctx.fillStyle = "#ff9f43";
        ctx.font = "16px serif";
        ctx.fillText("🐉", cx, 30);
        ctx.font = "bold 16px sans-serif";
        ctx.fillText("▼", cx, 50);
      }
    }

    // 7x7 Grid Tiles
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const x = GRID_X + col * CELL;
        const y = GRID_Y + row * CELL;
        const tile = s.grid[row][col];

        ctx.fillStyle = (row + col) % 2 === 0 ? "#161d3a" : "#1c2548";
        ctx.fillRect(x, y, CELL, CELL);

        if (!tile) continue;
        const meta = TILE_META[tile.type];
        const pad = 4 - tile.pop * 3;
        ctx.fillStyle = meta.bg;
        ctx.fillRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2);

        const isSel = s.selected && s.selected.r === row && s.selected.c === col;
        ctx.strokeStyle = isSel ? "#ffde42" : meta.border;
        ctx.lineWidth = isSel ? 4 : tile.tier > 0 ? 3 : 1.5;
        ctx.strokeRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2);

        // Tile icon
        ctx.font = tile.tier > 0 ? "28px serif" : "24px serif";
        ctx.fillText(meta.emoji, x + CELL / 2, y + CELL / 2 - (tile.tier > 0 ? 4 : 0));

        // Tier stars for upgraded defenses (★, ★★, ★★★)
        if (tile.tier > 0) {
          ctx.fillStyle = tile.tier === 3 ? "#ffde42" : tile.tier === 2 ? "#e2ecff" : "#ffaa66";
          ctx.font = "bold 12px ui-monospace, monospace";
          ctx.fillText("★".repeat(tile.tier), x + CELL / 2, y + CELL - 11);
        }

        // Ice Wall HP bar
        if (tile.type === "wall" && tile.hp < tile.maxHp) {
          const ratio = Math.max(0, tile.hp / tile.maxHp);
          ctx.fillStyle = "#11162c";
          ctx.fillRect(x + 8, y + 6, CELL - 16, 5);
          ctx.fillStyle = "#8ef4ff";
          ctx.fillRect(x + 8, y + 6, (CELL - 16) * ratio, 5);
        }
      }
    }

    // Castle Battlement Wall at the bottom!
    const cy = GRID_Y + ROWS * CELL + 6;
    ctx.fillStyle = "#485478";
    ctx.fillRect(GRID_X, cy + 12, COLS * CELL, 48);
    for (let i = 0; i < 14; i++) {
      if (i % 2 === 0) ctx.fillRect(GRID_X + i * 34, cy, 24, 14);
    }
    // Castle HP Bar
    const hpRatio = Math.max(0, s.castleHp / s.castleMaxHp);
    ctx.fillStyle = "#11162c";
    ctx.fillRect(GRID_X + 20, cy + 26, COLS * CELL - 40, 18);
    ctx.fillStyle = hpRatio > 0.4 ? "#4ff5a5" : "#ff4d6d";
    ctx.fillRect(GRID_X + 22, cy + 28, (COLS * CELL - 44) * hpRatio, 14);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px ui-monospace, monospace";
    ctx.fillText(`🏰 CASTLE HP: ${s.castleHp} / ${s.castleMaxHp}`, W / 2, cy + 36);

    // Dragons!
    for (const d of s.dragons) {
      const isBoss = d.kind === "boss";
      const rad = isBoss ? 26 : 16;
      ctx.fillStyle = d.hitFlash > 0
        ? "#ffffff"
        : d.slowTimer > 0
        ? "#6ee2ff"
        : isBoss
        ? "#ff4d6d"
        : d.kind === "red"
        ? "#ff7d3b"
        : d.kind === "purple"
        ? "#b678ff"
        : "#4ff5a5";
      ctx.beginPath();
      ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = isBoss ? "32px serif" : "22px serif";
      ctx.fillText(isBoss ? "🐲" : "🐉", d.x, d.y + 1);

      // Dragon HP bar
      const bw = isBoss ? 54 : 30;
      ctx.fillStyle = "#11162c";
      ctx.fillRect(d.x - bw / 2, d.y - rad - 8, bw, 5);
      ctx.fillStyle = isBoss ? "#ffde42" : "#ff4d6d";
      ctx.fillRect(d.x - bw / 2, d.y - rad - 8, bw * Math.max(0, d.hp / d.maxHp), 5);
    }

    // Projectiles
    for (const p of s.projectiles) {
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.aoe > 0 ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const pt of s.particles) {
      ctx.fillStyle = pt.col;
      ctx.fillRect(pt.x - 2, pt.y - 2, 5, 5);
    }

    // Floating labels
    ctx.font = "bold 14px ui-monospace, monospace";
    for (const f of s.floats) {
      ctx.fillStyle = f.col;
      ctx.fillText(f.text, f.x, f.y);
    }

    // Game Over Overlay
    if (s.phase === "gameover") {
      ctx.fillStyle = "rgba(8, 11, 24, 0.88)";
      ctx.fillRect(70, 200, W - 140, 170);
      ctx.strokeStyle = "#ffde42";
      ctx.lineWidth = 3;
      ctx.strokeRect(70, 200, W - 140, 170);
      ctx.fillStyle = "#ffde42";
      ctx.font = "bold 28px ui-monospace, monospace";
      ctx.fillText("CASTLE FALLEN!", W / 2, 248);
      ctx.fillStyle = "#4ff5a5";
      ctx.font = "bold 18px ui-monospace, monospace";
      ctx.fillText(`SURVIVED TO DAY ${s.day} · SCORE ${s.score}`, W / 2, 290);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px ui-monospace, monospace";
      ctx.fillText("TAP BOARD TO PLAY AGAIN!", W / 2, 334);
    }
  }
}
