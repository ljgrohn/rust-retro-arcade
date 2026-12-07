// ============================================================================
// Extra Arcade & Creative Games:
// 1. 🧱 Star Bounce (Brick Breaker with Multi-Ball & Wide Paddle)
// 2. 🎨 Pixel Painter (16x16 Studio + Symmetry Mirror + Per-Profile Gallery!)
// 3. 🏎️ Bumper Kart Race (Top-Down Cartoon Kart Racer with Auto-Gas & Boosts!)
// ============================================================================

import { saveProfile } from "./edu-games.js";

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const PALETTE = [
  "#ff4d6d", "#ff8c42", "#ffde42", "#4ff5a5",
  "#4fe8ff", "#4d7cff", "#b678ff", "#ff72d2",
  "#ffffff", "#c2cbe0", "#707c9e", "#1a223d",
  "#8b4513", "#2ed573", "#ff9ebb", "#000000",
];

export class ExtraFunArcade {
  constructor(containerEl, playSfx, onProfileUpdated) {
    this.root = containerEl;
    this.playSfx = playSfx;
    this.onProfileUpdated = onProfileUpdated;
    this.profile = null;
    this.active = null; // "brick" | "paint" | "kart"
    this.raf = null;
    this.held = { left: false, right: false };
    this.brick = null;
    this.paint = null;
    this.kart = null;
  }

  setProfile(profile) {
    this.profile = profile;
    if (this.active === "paint") this.renderGallery();
  }

  stop() {
    this.active = null;
    this.held = { left: false, right: false };
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  open(which) {
    this.stop();
    this.active = which;
    if (which === "brick") this.startBrickBreaker();
    if (which === "paint") this.startPixelPainter();
    if (which === "kart") this.startBumperKarts();
  }

  handleKeyDown(e) {
    if (!this.active) return false;
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
      if (this.active === "kart" && !this.held.left) this.shiftKartLane(-1);
      this.held.left = true;
      return true;
    }
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
      if (this.active === "kart" && !this.held.right) this.shiftKartLane(1);
      this.held.right = true;
      return true;
    }
    if (e.key === " " && this.active === "brick" && this.brick) {
      e.preventDefault();
      if (this.brick.over) this.startBrickBreaker();
      return true;
    }
    if (e.key === " " && this.active === "kart" && this.kart?.finished) {
      e.preventDefault();
      this.startBumperKarts();
      return true;
    }
    return false;
  }

  handleKeyUp(e) {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") this.held.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") this.held.right = false;
  }

  // ==========================================================================
  // 1. 🧱 STAR BOUNCE (BRICK BREAKER — Gentle Slow Start + Lots of Space!)
  // ==========================================================================
  startBrickBreaker() {
    const W = 640, H = 520;
    this.brick = {
      W, H,
      stage: 1,
      score: 0,
      hearts: 5,
      paddleX: W / 2,
      paddleW: 132,
      wideTimer: 0,
      balls: [{ x: W / 2, y: H - 64, vx: 1.5, vy: -1.9 }],
      bricks: [],
      powerups: [],
      particles: [],
      over: false,
    };
    this.loadBrickStage(1);

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="edu-pack-name" id="brickTitle">🧱 Star Bounce · Stage 1</div>
          <div class="edu-progress" id="brickHud">♥♥♥♥♥ · 0 pts</div>
        </div>
        <canvas id="funCanvas" width="${W}" height="${H}" style="touch-action:none;"></canvas>
        <div class="edu-feedback" id="brickFb">Slide your finger (or ← / →) to bounce the star ball!</div>
      </div>
    `;

    const canvas = this.root.querySelector("#funCanvas");
    const movePaddleTo = (clientX) => {
      if (!this.brick) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      this.brick.paddleX = Math.max(this.brick.paddleW / 2 + 6, Math.min(W - this.brick.paddleW / 2 - 6, x));
    };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (this.brick?.over) { this.startBrickBreaker(); return; }
      canvas.setPointerCapture(e.pointerId);
      movePaddleTo(e.clientX);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (e.buttons > 0 || e.pointerType === "touch") movePaddleTo(e.clientX);
    });

    this.startLoop(() => this.tickBrick());
  }

  loadBrickStage(stage) {
    const b = this.brick;
    b.stage = stage;
    b.bricks = [];
    const cols = 10, rows = 4;
    const bw = 54, bh = 20, gap = 6;
    const ox = (b.W - (cols * (bw + gap) - gap)) / 2;
    const oy = 28;
    const rowCols = ["#ff4d6d", "#ff9f43", "#ffde42", "#4ff5a5", "#4fe8ff"];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (stage === 2 && (c === 0 || c === 9) && r > 1) continue;
        if (stage === 3 && (r + c) % 2 === 1 && r > 0 && r < 3) continue;
        if (stage === 4 && (c === 4 || c === 5) && r < 2) continue;
        b.bricks.push({
          x: ox + c * (bw + gap),
          y: oy + r * (bh + gap),
          w: bw,
          h: bh,
          col: rowCols[(r + stage - 1) % rowCols.length],
          alive: true,
        });
      }
    }
    // Gentle, kid-friendly slow ball speed!
    const spd = 1.9 + Math.min(stage - 1, 5) * 0.25;
    b.balls = [{ x: b.W / 2, y: b.H - 64, vx: spd * 0.75, vy: -spd }];
    b.powerups = [];
    const t = this.root.querySelector("#brickTitle");
    if (t) t.textContent = `🧱 Star Bounce · Stage ${stage}`;
  }

  tickBrick() {
    const b = this.brick;
    const canvas = this.root.querySelector("#funCanvas");
    if (!b || !canvas) return;
    const ctx = canvas.getContext("2d");

    if (!b.over) {
      if (this.held.left) b.paddleX -= 7.5;
      if (this.held.right) b.paddleX += 7.5;
      if (b.wideTimer > 0) {
        b.wideTimer -= 0.016;
        if (b.wideTimer <= 0) b.paddleW = 132;
      }
      b.paddleX = Math.max(b.paddleW / 2 + 6, Math.min(b.W - b.paddleW / 2 - 6, b.paddleX));

      // Update balls
      for (const ball of b.balls) {
        ball.x += ball.vx;
        ball.y += ball.vy;

        if (ball.x < 9) { ball.x = 9; ball.vx = Math.abs(ball.vx); }
        if (ball.x > b.W - 9) { ball.x = b.W - 9; ball.vx = -Math.abs(ball.vx); }
        if (ball.y < 9) { ball.y = 9; ball.vy = Math.abs(ball.vy); }

        // Paddle bounce
        const py = b.H - 28;
        if (
          ball.vy > 0 &&
          ball.y >= py - 9 &&
          ball.y <= py + 10 &&
          Math.abs(ball.x - b.paddleX) <= b.paddleW / 2 + 8
        ) {
          const offset = (ball.x - b.paddleX) / (b.paddleW / 2);
          const spd = Math.hypot(ball.vx, ball.vy);
          const angle = offset * 1.05;
          ball.vx = Math.sin(angle) * spd;
          ball.vy = -Math.max(1.5, Math.cos(angle) * spd);
          this.playSfx(1);
        }

        // Brick collisions
        for (const br of b.bricks) {
          if (!br.alive) continue;
          if (
            ball.x + 8 > br.x &&
            ball.x - 8 < br.x + br.w &&
            ball.y + 8 > br.y &&
            ball.y - 8 < br.y + br.h
          ) {
            br.alive = false;
            ball.vy = -ball.vy;
            b.score += 50;
            this.playSfx(4);
            for (let i = 0; i < 8; i++) {
              b.particles.push({
                x: br.x + br.w / 2,
                y: br.y + br.h / 2,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                col: br.col,
                life: 1,
              });
            }
            if (Math.random() < 0.22) {
              const kind = ["M", "W", "H"][randInt(0, 2)];
              b.powerups.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, kind });
            }
            break;
          }
        }
      }

      b.balls = b.balls.filter((ball) => ball.y < b.H + 16);
      if (b.balls.length === 0) {
        b.hearts -= 1;
        this.playSfx(6);
        if (b.hearts <= 0) {
          b.over = true;
          const fb = this.root.querySelector("#brickFb");
          if (fb) fb.textContent = `Great game! Score: ${b.score} — Tap the screen or press Space to play again!`;
        } else {
          const spd = 1.9 + Math.min(b.stage - 1, 5) * 0.25;
          b.balls.push({ x: b.paddleX, y: b.H - 64, vx: spd * 0.75, vy: -spd });
        }
      }

      // Power-ups
      for (const pu of b.powerups) {
        pu.y += 2.6;
        if (Math.abs(pu.y - (b.H - 28)) < 16 && Math.abs(pu.x - b.paddleX) < b.paddleW / 2 + 12) {
          pu.taken = true;
          this.playSfx(10);
          if (pu.kind === "W") {
            b.paddleW = 164;
            b.wideTimer = 10;
          } else if (pu.kind === "H") {
            b.hearts = Math.min(6, b.hearts + 1);
          } else if (pu.kind === "M" && b.balls.length < 5) {
            const ref = b.balls[0] || { x: b.paddleX, y: b.H - 58, vx: 3, vy: -3.6 };
            b.balls.push({ x: ref.x, y: ref.y, vx: -ref.vx || 3, vy: -Math.abs(ref.vy) });
            b.balls.push({ x: ref.x, y: ref.y, vx: ref.vx * 0.5, vy: -Math.abs(ref.vy) });
          }
        }
      }
      b.powerups = b.powerups.filter((p) => !p.taken && p.y < b.H + 20);

      // Stage clear!
      if (b.bricks.every((br) => !br.alive)) {
        this.playSfx(7);
        this.profile.stars += 5;
        saveProfile(this.profile);
        this.onProfileUpdated();
        this.loadBrickStage(b.stage + 1);
      }

      const hud = this.root.querySelector("#brickHud");
      if (hud) hud.textContent = `${"♥".repeat(Math.max(0, b.hearts))} · ${b.score} pts`;
    }

    // Particles
    for (const p of b.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
    }
    b.particles = b.particles.filter((p) => p.life > 0);

    // Render
    ctx.fillStyle = "#0a0e24";
    ctx.fillRect(0, 0, b.W, b.H);

    for (const br of b.bricks) {
      if (!br.alive) continue;
      ctx.fillStyle = br.col;
      ctx.fillRect(br.x, br.y, br.w, br.h);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(br.x, br.y, br.w, 4);
    }

    for (const pu of b.powerups) {
      ctx.fillStyle = pu.kind === "H" ? "#ff4d6d" : pu.kind === "W" ? "#4fe8ff" : "#ffde42";
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#11162c";
      ctx.font = "bold 14px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pu.kind === "H" ? "♥" : pu.kind, pu.x, pu.y + 1);
    }

    // Paddle
    ctx.fillStyle = this.profile?.color || "#4fe8ff";
    ctx.fillRect(b.paddleX - b.paddleW / 2, b.H - 28, b.paddleW, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(b.paddleX - b.paddleW / 2 + 4, b.H - 26, b.paddleW - 8, 3);

    // Balls
    for (const ball of b.balls) {
      ctx.fillStyle = "#ffde42";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ball.x - 2, ball.y - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of b.particles) {
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x, p.y, 5, 5);
    }

    if (b.over) {
      ctx.fillStyle = "rgba(10,14,36,0.82)";
      ctx.fillRect(140, 140, 360, 120);
      ctx.strokeStyle = "#ffde42";
      ctx.lineWidth = 3;
      ctx.strokeRect(140, 140, 360, 120);
      ctx.fillStyle = "#ffde42";
      ctx.font = "bold 26px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("GREAT JOB!", b.W / 2, 185);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px ui-monospace, monospace";
      ctx.fillText("TAP OR PRESS SPACE TO PLAY AGAIN", b.W / 2, 224);
    }
  }

  // ==========================================================================
  // 2. 🎨 PIXEL PAINTER + SYMMETRY MIRROR STUDIO
  // ==========================================================================
  startPixelPainter() {
    const N = 16;
    this.paint = {
      N,
      grid: Array(N * N).fill(null),
      color: "#ff4d6d",
      tool: "pen", // "pen" | "erase" | "fill"
      mirror: "none", // "none" | "x" | "quad"
      drawing: false,
      undoStack: [],
    };

    const swatches = PALETTE.map(
      (c) => `<button class="swatch ${c === this.paint.color ? "active" : ""}" data-col="${c}" style="background:${c}"></button>`
    ).join("");

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="edu-pack-name">🎨 Pixel Painter Studio</div>
          <div class="paint-tools">
            <button class="ptool active" id="tPen">✏️ Draw</button>
            <button class="ptool" id="tFill">🪣 Fill</button>
            <button class="ptool" id="tErase">🧽 Erase</button>
            <button class="ptool" id="tMirror">🦋 Mirror: OFF</button>
            <button class="ptool" id="tUndo">↩ Undo</button>
            <button class="ptool" id="tClear">🗑 Clear</button>
          </div>
        </div>
        <canvas id="paintCanvas" width="384" height="384" style="touch-action:none;max-width:384px;width:100%;border-radius:12px;border:3px solid #2be4ff;cursor:crosshair;"></canvas>
        <div class="swatch-row">${swatches}</div>
        <div class="choice-row">
          <button class="speak-btn" id="pSave">💾 Save to My Gallery</button>
          <button class="hint-btn" id="pDownload">⬇ Download PNG</button>
        </div>
        <div class="gallery-wrap">
          <div class="pack-group-title" id="galTitle">My Saved Art</div>
          <div class="gallery-grid" id="paintGallery"></div>
        </div>
      </div>
    `;

    const canvas = this.root.querySelector("#paintCanvas");
    const cellPx = 384 / N;

    const getCell = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor((((e.clientX - r.left) / r.width) * 384) / cellPx);
      const y = Math.floor((((e.clientY - r.top) / r.height) * 384) / cellPx);
      return [x, y];
    };

    const paintCell = (x, y) => {
      const p = this.paint;
      if (x < 0 || y < 0 || x >= N || y >= N) return;
      const val = p.tool === "erase" ? null : p.color;
      if (p.tool === "fill") {
        const target = p.grid[y * N + x];
        if (target === val) return;
        const stack = [[x, y]];
        while (stack.length) {
          const [cx, cy] = stack.pop();
          if (cx < 0 || cy < 0 || cx >= N || cy >= N) continue;
          if (p.grid[cy * N + cx] !== target) continue;
          p.grid[cy * N + cx] = val;
          stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
        }
      } else {
        const pts = [[x, y]];
        if (p.mirror === "x" || p.mirror === "quad") pts.push([N - 1 - x, y]);
        if (p.mirror === "quad") {
          pts.push([x, N - 1 - y], [N - 1 - x, N - 1 - y]);
        }
        for (const [px, py] of pts) p.grid[py * N + px] = val;
      }
      this.drawPaintCanvas();
    };

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.paint.undoStack.push([...this.paint.grid]);
      if (this.paint.undoStack.length > 25) this.paint.undoStack.shift();
      this.paint.drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const [x, y] = getCell(e);
      paintCell(x, y);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.paint?.drawing || this.paint.tool === "fill") return;
      const [x, y] = getCell(e);
      paintCell(x, y);
    });
    const endDraw = () => { if (this.paint) this.paint.drawing = false; };
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);

    const setTool = (t, id) => {
      this.paint.tool = t;
      this.root.querySelectorAll("#tPen,#tFill,#tErase").forEach((b) => b.classList.remove("active"));
      this.root.querySelector(id).classList.add("active");
    };
    this.root.querySelector("#tPen").addEventListener("click", () => setTool("pen", "#tPen"));
    this.root.querySelector("#tFill").addEventListener("click", () => setTool("fill", "#tFill"));
    this.root.querySelector("#tErase").addEventListener("click", () => setTool("erase", "#tErase"));

    const mBtn = this.root.querySelector("#tMirror");
    mBtn.addEventListener("click", () => {
      const order = ["none", "x", "quad"];
      const next = order[(order.indexOf(this.paint.mirror) + 1) % 3];
      this.paint.mirror = next;
      mBtn.textContent = next === "none" ? "🦋 Mirror: OFF" : next === "x" ? "🦋 Mirror: ↔" : "✦ Mirror: 4-Way";
      mBtn.classList.toggle("active", next !== "none");
      this.drawPaintCanvas();
    });

    this.root.querySelector("#tUndo").addEventListener("click", () => {
      if (this.paint.undoStack.length > 0) {
        this.paint.grid = this.paint.undoStack.pop();
        this.drawPaintCanvas();
      }
    });
    this.root.querySelector("#tClear").addEventListener("click", () => {
      this.paint.undoStack.push([...this.paint.grid]);
      this.paint.grid.fill(null);
      this.drawPaintCanvas();
    });

    this.root.querySelectorAll(".swatch").forEach((sw) => {
      sw.addEventListener("click", () => {
        this.paint.color = sw.dataset.col;
        if (this.paint.tool === "erase") setTool("pen", "#tPen");
        this.root.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
        sw.classList.add("active");
      });
    });

    this.root.querySelector("#pSave").addEventListener("click", () => {
      if (!this.profile) return;
      this.profile.gallery = this.profile.gallery || [];
      this.profile.gallery.unshift([...this.paint.grid]);
      if (this.profile.gallery.length > 8) this.profile.gallery.pop();
      this.profile.stars += 2;
      saveProfile(this.profile);
      this.onProfileUpdated();
      this.playSfx(10);
      this.renderGallery();
    });

    this.root.querySelector("#pDownload").addEventListener("click", () => {
      const link = document.createElement("a");
      link.download = `${this.profile?.name || "pixel"}-art.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    });

    this.drawPaintCanvas();
    this.renderGallery();
  }

  drawPaintCanvas() {
    const canvas = this.root.querySelector("#paintCanvas");
    const p = this.paint;
    if (!canvas || !p) return;
    const ctx = canvas.getContext("2d");
    const N = p.N;
    const s = canvas.width / N;

    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const col = p.grid[y * N + x];
        ctx.fillStyle = col || ((x + y) % 2 === 0 ? "#161d3a" : "#1d264a");
        ctx.fillRect(x * s, y * s, s, s);
      }
    }

    // Subtle mirror guide lines
    if (p.mirror === "x" || p.mirror === "quad") {
      ctx.strokeStyle = "rgba(255, 222, 66, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();
    }
    if (p.mirror === "quad") {
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    }
  }

  renderGallery() {
    const el = this.root.querySelector("#paintGallery");
    const title = this.root.querySelector("#galTitle");
    if (!el || !this.profile) return;
    if (title) title.textContent = `${this.profile.avatar} ${this.profile.name}'s Saved Art`;
    const list = this.profile.gallery || [];
    if (list.length === 0) {
      el.innerHTML = `<div style="color:#95a4cc;font-size:0.85rem;">Draw something fun and tap 💾 Save to My Gallery!</div>`;
      return;
    }
    el.innerHTML = list.map((_, idx) => `<canvas class="gal-thumb" data-g="${idx}" width="64" height="64"></canvas>`).join("");
    el.querySelectorAll(".gal-thumb").forEach((c) => {
      const idx = Number(c.dataset.g);
      const g = list[idx];
      const ctx = c.getContext("2d");
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = g[y * 16 + x] || "#141b36";
          ctx.fillRect(x * 4, y * 4, 4, 4);
        }
      }
      c.addEventListener("click", () => {
        this.paint.grid = [...g];
        this.drawPaintCanvas();
      });
    });
  }

  // ==========================================================================
  // 3. 🏎️ TURBO HIGHWAY RACE (Easy 3-Lane Straight-Ahead Retro Road Racer!)
  // ==========================================================================
  shiftKartLane(delta) {
    if (!this.kart || this.kart.finished) return;
    this.kart.lane = Math.max(0, Math.min(2, this.kart.lane + delta));
    this.playSfx(1);
  }

  startBumperKarts() {
    const W = 540, H = 480;
    const laneXs = [150, 270, 390];
    this.kart = {
      W, H,
      laneXs,
      lane: 1, // 0 = Left, 1 = Center, 2 = Right
      carX: laneXs[1],
      carY: H - 82,
      roadOffset: 0,
      dist: 0,
      finishDist: 3600, // Fun ~35-second race to the checkered flag!
      speed: 3.4,
      boost: 0,
      bonk: 0,
      starsGot: 0,
      spawnCd: 0.9,
      objects: [], // { lane, y, kind: "star"|"boost"|"cone"|"turtle"|"rival" }
      particles: [],
      finished: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="edu-pack-name" id="kartTitle">🏎️ Turbo Highway · 0%</div>
          <div class="edu-progress" id="kartHud">★ 0 Stars</div>
        </div>
        <canvas id="funCanvas" width="${W}" height="${H}" style="touch-action:none;max-width:540px;"></canvas>
        <div class="edu-feedback" id="kartFb">Switch lanes ← / → (or tap Left / Right) · Grab ★ & ⚡ Boosts!</div>
        <div class="kart-pedals">
          <button class="choice-btn" id="kLeft">◀ LEFT LANE</button>
          <button class="choice-btn" id="kRight">RIGHT LANE ▶</button>
        </div>
      </div>
    `;

    this.root.querySelector("#kLeft").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.shiftKartLane(-1);
    });
    this.root.querySelector("#kRight").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.shiftKartLane(1);
    });

    const canvas = this.root.querySelector("#funCanvas");
    canvas.addEventListener("pointerdown", (e) => {
      if (!this.kart) return;
      if (this.kart.finished) { this.startBumperKarts(); return; }
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      if (x < W / 3) this.kart.lane = 0;
      else if (x < (W * 2) / 3) this.kart.lane = 1;
      else this.kart.lane = 2;
      this.playSfx(1);
    });

    this.startLoop(() => this.tickKart());
  }

  tickKart() {
    const g = this.kart;
    const canvas = this.root.querySelector("#funCanvas");
    if (!g || !canvas) return;
    const ctx = canvas.getContext("2d");

    if (!g.finished) {
      if (g.boost > 0) g.boost -= 0.016;
      if (g.bonk > 0) g.bonk -= 0.016;

      const curSpeed = g.bonk > 0 ? 1.8 : g.speed + (g.boost > 0 ? 3.2 : 0);
      g.dist += curSpeed;
      g.roadOffset = (g.roadOffset + curSpeed * 2.2) % 48;

      // Smoothly glide car into target lane
      const targetX = g.laneXs[g.lane];
      g.carX += (targetX - g.carX) * 0.22;

      // Spawn fun stars, boosts, and gentle road obstacles!
      g.spawnCd -= 0.016;
      if (g.spawnCd <= 0 && g.dist < g.finishDist - 350) {
        g.spawnCd = 0.72 + Math.random() * 0.45;
        const lane = randInt(0, 2);
        const r = Math.random();
        const kind = r < 0.36 ? "star" : r < 0.52 ? "boost" : r < 0.70 ? "turtle" : r < 0.86 ? "cone" : "rival";
        g.objects.push({ lane, x: g.laneXs[lane], y: -36, kind, taken: false });
      }

      // Move objects & check collisions
      for (const obj of g.objects) {
        const objSpd = obj.kind === "rival" ? curSpeed * 0.72 : curSpeed * 1.15;
        obj.y += objSpd;
        if (!obj.taken && Math.abs(obj.y - g.carY) < 34 && Math.abs(obj.x - g.carX) < 34) {
          obj.taken = true;
          if (obj.kind === "star") {
            g.starsGot += 1;
            this.profile.stars += 1;
            saveProfile(this.profile);
            this.onProfileUpdated();
            this.playSfx(4);
          } else if (obj.kind === "boost") {
            g.boost = 1.6;
            this.playSfx(3);
          } else {
            // Gentle playful bonk — slows briefly, never crashes out!
            g.bonk = 0.7;
            this.playSfx(6);
          }
        }
      }
      g.objects = g.objects.filter((o) => !o.taken && o.y < g.H + 50);

      const pct = Math.min(100, Math.floor((g.dist / g.finishDist) * 100));
      const title = this.root.querySelector("#kartTitle");
      const hud = this.root.querySelector("#kartHud");
      if (title) title.textContent = `🏎️ Turbo Highway · ${pct}%`;
      if (hud) hud.textContent = `★ ${g.starsGot} Stars`;

      if (g.dist >= g.finishDist) {
        g.finished = true;
        this.playSfx(7);
        this.profile.stars += 6;
        saveProfile(this.profile);
        this.onProfileUpdated();
      }
    }

    // Render lush green roadside + bright 3-lane highway!
    ctx.fillStyle = "#2da65b";
    ctx.fillRect(0, 0, g.W, g.H);

    // Side trees scrolling past
    for (let i = 0; i < 6; i++) {
      const ty = ((i * 90 + g.roadOffset * 1.9) % (g.H + 60)) - 30;
      for (const tx of [38, g.W - 38]) {
        ctx.fillStyle = "#1f7a42";
        ctx.beginPath();
        ctx.arc(tx, ty, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#4ff5a5";
        ctx.beginPath();
        ctx.arc(tx - 4, ty - 5, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Red & white curbs
    for (let y = -48; y < g.H + 48; y += 24) {
      const sy = y + (g.roadOffset % 48);
      ctx.fillStyle = ((Math.floor(y / 24)) % 2 === 0) ? "#ff4d6d" : "#ffffff";
      ctx.fillRect(76, sy, 14, 24);
      ctx.fillRect(g.W - 90, sy, 14, 24);
    }

    // Road asphalt
    ctx.fillStyle = "#2a334e";
    ctx.fillRect(90, 0, g.W - 180, g.H);

    // Dashed lane dividers
    ctx.fillStyle = "rgba(255, 222, 66, 0.7)";
    for (let y = -48; y < g.H + 48; y += 48) {
      const sy = y + g.roadOffset;
      ctx.fillRect(210 - 3, sy, 6, 26);
      ctx.fillRect(330 - 3, sy, 6, 26);
    }

    // Checkered Finish Line when near the end!
    const distLeft = g.finishDist - g.dist;
    if (distLeft < 420) {
      const fy = g.carY - distLeft;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 18; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#11162c";
          ctx.fillRect(90 + c * 20, fy + r * 14, 20, 14);
        }
      }
    }

    // Road Objects
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const obj of g.objects) {
      if (obj.kind === "star") {
        ctx.fillStyle = "#ffde42";
        ctx.beginPath();
        ctx.arc(obj.x, obj.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "20px serif";
        ctx.fillText("⭐", obj.x, obj.y + 1);
      } else if (obj.kind === "boost") {
        ctx.fillStyle = "#4fe8ff";
        ctx.fillRect(obj.x - 26, obj.y - 14, 52, 28);
        ctx.font = "22px serif";
        ctx.fillText("⚡", obj.x, obj.y + 1);
      } else if (obj.kind === "turtle") {
        ctx.font = "32px serif";
        ctx.fillText("🐢", obj.x, obj.y);
      } else if (obj.kind === "cone") {
        ctx.font = "30px serif";
        ctx.fillText("🚧", obj.x, obj.y);
      } else {
        ctx.fillStyle = "#ff9f43";
        ctx.fillRect(obj.x - 18, obj.y - 24, 36, 48);
        ctx.font = "20px serif";
        ctx.fillText("🦊", obj.x, obj.y);
      }
    }

    // Player Race Car!
    const px = g.carX + (g.bonk > 0 ? Math.sin(g.bonk * 40) * 5 : 0);
    const py = g.carY;
    if (g.boost > 0) {
      ctx.fillStyle = "#ffde42";
      ctx.fillRect(px - 10, py + 26, 20, 18);
      ctx.fillStyle = "#4fe8ff";
      ctx.fillRect(px - 5, py + 26, 10, 26);
    }
    ctx.fillStyle = this.profile?.color || "#4fe8ff";
    ctx.fillRect(px - 20, py - 26, 40, 52);
    ctx.fillStyle = "#11162c";
    ctx.fillRect(px - 24, py - 18, 6, 14);
    ctx.fillRect(px + 18, py - 18, 6, 14);
    ctx.fillRect(px - 24, py + 8, 6, 14);
    ctx.fillRect(px + 18, py + 8, 6, 14);
    ctx.fillStyle = "#eef4ff";
    ctx.fillRect(px - 13, py - 14, 26, 14);
    ctx.font = "22px serif";
    ctx.fillText(this.profile?.avatar || "🦄", px, py + 8);

    if (g.finished) {
      ctx.fillStyle = "rgba(10,14,36,0.90)";
      ctx.fillRect(70, 145, g.W - 140, 160);
      ctx.strokeStyle = "#ffde42";
      ctx.lineWidth = 3;
      ctx.strokeRect(70, 145, g.W - 140, 160);
      ctx.fillStyle = "#ffde42";
      ctx.font = "bold 28px ui-monospace, monospace";
      ctx.fillText("🏆 YOU WON! 🏆", g.W / 2, 192);
      ctx.fillStyle = "#4ff5a5";
      ctx.font = "bold 18px ui-monospace, monospace";
      ctx.fillText(`STARS COLLECTED: ${g.starsGot} (+6 BONUS ★)`, g.W / 2, 232);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px ui-monospace, monospace";
      ctx.fillText("TAP ROAD OR PRESS SPACE TO RACE AGAIN", g.W / 2, 272);
    }
  }

  startLoop(fn) {
    if (this.raf) cancelAnimationFrame(this.raf);
    const step = () => {
      if (!this.active) return;
      fn();
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}
