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
      this.held.left = true;
      return true;
    }
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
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
  // 1. 🧱 STAR BOUNCE (BRICK BREAKER)
  // ==========================================================================
  startBrickBreaker() {
    const W = 640, H = 420;
    this.brick = {
      W, H,
      stage: 1,
      score: 0,
      hearts: 5,
      paddleX: W / 2,
      paddleW: 112,
      wideTimer: 0,
      balls: [{ x: W / 2, y: H - 56, vx: 3.2, vy: -3.8 }],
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
    const cols = 10, rows = 5;
    const bw = 54, bh = 20, gap = 6;
    const ox = (b.W - (cols * (bw + gap) - gap)) / 2;
    const oy = 46;
    const rowCols = ["#ff4d6d", "#ff9f43", "#ffde42", "#4ff5a5", "#4fe8ff"];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Fun varied stage shapes!
        if (stage === 2 && (c === 0 || c === 9) && r > 2) continue;
        if (stage === 3 && (r + c) % 2 === 1 && r > 0 && r < 4) continue;
        if (stage === 4 && (c === 4 || c === 5) && r < 3) continue;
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
    const spd = 3.2 + Math.min(stage - 1, 4) * 0.35;
    b.balls = [{ x: b.W / 2, y: b.H - 58, vx: spd * 0.8, vy: -spd }];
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
        if (b.wideTimer <= 0) b.paddleW = 112;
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
          const angle = offset * 1.1;
          ball.vx = Math.sin(angle) * spd;
          ball.vy = -Math.max(2.4, Math.cos(angle) * spd);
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
          b.balls.push({ x: b.paddleX, y: b.H - 58, vx: 3.0, vy: -3.6 });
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
  // 3. 🏎️ BUMPER KART RACE (Top-Down Cartoon Oval Racer with Auto-Gas!)
  // ==========================================================================
  startBumperKarts() {
    const W = 640, H = 400;
    const cx = W / 2, cy = H / 2;

    // 4 Racers (Player + 3 silly cartoon bots!)
    const makeKart = (isPlayer, name, emoji, col, laneR, startAngle, baseSpd) => ({
      isPlayer,
      name,
      emoji,
      col,
      x: cx + Math.cos(startAngle) * laneR,
      y: cy + Math.sin(startAngle) * (laneR * 0.62),
      angle: startAngle + Math.PI / 2,
      vx: 0,
      vy: 0,
      speed: baseSpd,
      boost: 0,
      lap: 1,
      lastQuad: 0,
      progress: 0,
      laneR,
      aiAngle: startAngle,
    });

    const pEmoji = this.profile?.avatar || "🦄";
    const pCol = this.profile?.color || "#4fe8ff";
    const karts = [
      makeKart(true, this.profile?.name || "You", pEmoji, pCol, 220, Math.PI, 2.7),
      makeKart(false, "Zoomer", "🐸", "#4ff5a5", 200, Math.PI - 0.14, 2.45),
      makeKart(false, "Zippy", "🦊", "#ff9f43", 240, Math.PI - 0.24, 2.55),
      makeKart(false, "Sparkle", "🦋", "#ff72d2", 180, Math.PI - 0.34, 2.35),
    ];

    const coins = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 195 + (i % 2) * 35;
      coins.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * (r * 0.62), taken: false });
    }

    const boosts = [0.4, 2.1, 3.6, 5.2].map((a) => ({
      x: cx + Math.cos(a) * 215,
      y: cy + Math.sin(a) * (215 * 0.62),
      a,
    }));

    this.kart = {
      W, H, cx, cy,
      karts,
      coins,
      boosts,
      totalLaps: 3,
      coinsGot: 0,
      finished: false,
      place: 1,
      particles: [],
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="edu-pack-name" id="kartTitle">🏎️ Bumper Kart Race · Lap 1 / 3</div>
          <div class="edu-progress" id="kartHud">★ 0 Coins · 1st Place</div>
        </div>
        <canvas id="funCanvas" width="${W}" height="${H}"></canvas>
        <div class="edu-feedback" id="kartFb">Auto-gas is ON! Just steer ← / → (hit ⚡ Boost Pads & bump rivals!)</div>
        <div class="kart-pedals">
          <button class="choice-btn" id="kLeft">◀ STEER LEFT</button>
          <button class="choice-btn" id="kRight">STEER RIGHT ▶</button>
        </div>
      </div>
    `;

    const bindSteer = (sel, side) => {
      const btn = this.root.querySelector(sel);
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.held[side] = true;
      });
      const up = () => { this.held[side] = false; };
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("pointerleave", up);
    };
    bindSteer("#kLeft", "left");
    bindSteer("#kRight", "right");

    const canvas = this.root.querySelector("#funCanvas");
    canvas.addEventListener("pointerdown", () => {
      if (this.kart?.finished) this.startBumperKarts();
    });

    this.startLoop(() => this.tickKart());
  }

  tickKart() {
    const g = this.kart;
    const canvas = this.root.querySelector("#funCanvas");
    if (!g || !canvas) return;
    const ctx = canvas.getContext("2d");

    if (!g.finished) {
      for (const k of g.karts) {
        if (k.boost > 0) k.boost -= 0.016;
        const spd = k.speed + (k.boost > 0 ? 1.7 : 0);

        if (k.isPlayer) {
          if (this.held.left) k.angle -= 0.062;
          if (this.held.right) k.angle += 0.062;
          k.x += Math.cos(k.angle) * spd;
          k.y += Math.sin(k.angle) * spd;
        } else {
          // Smooth cartoon AI around oval track
          k.aiAngle += (spd / k.laneR) * 0.92;
          const tx = g.cx + Math.cos(k.aiAngle) * k.laneR;
          const ty = g.cy + Math.sin(k.aiAngle) * (k.laneR * 0.62);
          k.angle = Math.atan2(ty - k.y, tx - k.x);
          k.x += (tx - k.x) * 0.25;
          k.y += (ty - k.y) * 0.25;
        }

        // Gentle rubber track boundaries (outer & inner oval — never get stuck!)
        const nx = (k.x - g.cx) / 268;
        const ny = (k.y - g.cy) / 166;
        const distOuter = Math.hypot(nx, ny);
        if (distOuter > 1.0) {
          k.x = g.cx + (nx / distOuter) * 268;
          k.y = g.cy + (ny / distOuter) * 166;
        }
        const ix = (k.x - g.cx) / 138;
        const iy = (k.y - g.cy) / 84;
        const distInner = Math.hypot(ix, iy);
        if (distInner < 1.0 && distInner > 0.01) {
          k.x = g.cx + (ix / distInner) * 138;
          k.y = g.cy + (iy / distInner) * 84;
        }

        // Track lap progress via angle quadrants (0 -> 1 -> 2 -> 3 -> 0)
        let ang = Math.atan2(k.y - g.cy, k.x - g.cx);
        if (ang < 0) ang += Math.PI * 2;
        const quad = Math.floor((ang / (Math.PI * 2)) * 4);
        if (k.lastQuad === 3 && quad === 0) {
          k.lap += 1;
          if (k.isPlayer) {
            this.playSfx(10);
            if (k.lap > g.totalLaps) {
              g.finished = true;
              this.playSfx(7);
              this.profile.stars += g.place === 1 ? 8 : 4;
              saveProfile(this.profile);
              this.onProfileUpdated();
            }
          }
        }
        k.lastQuad = quad;
        k.progress = k.lap * 10 + ang;
      }

      // Fun bouncy bumper-kart collisions!
      for (let i = 0; i < g.karts.length; i++) {
        for (let j = i + 1; j < g.karts.length; j++) {
          const a = g.karts[i], b = g.karts[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d < 26 && d > 0.1) {
            const push = (26 - d) * 0.55;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
            if (a.isPlayer || b.isPlayer) this.playSfx(5);
          }
        }
      }

      // Player coins & boost pads
      const p = g.karts[0];
      for (const coin of g.coins) {
        if (!coin.taken && Math.hypot(p.x - coin.x, p.y - coin.y) < 22) {
          coin.taken = true;
          g.coinsGot += 1;
          this.profile.stars += 1;
          saveProfile(this.profile);
          this.onProfileUpdated();
          this.playSfx(4);
        }
      }
      for (const bp of g.boosts) {
        if (Math.hypot(p.x - bp.x, p.y - bp.y) < 22 && p.boost <= 0.1) {
          p.boost = 1.1;
          this.playSfx(3);
        }
      }

      // Compute player place
      const sorted = [...g.karts].sort((a, b) => b.progress - a.progress);
      g.place = sorted.findIndex((k) => k.isPlayer) + 1;
      const ord = ["1st", "2nd", "3rd", "4th"][g.place - 1] || "1st";
      const title = this.root.querySelector("#kartTitle");
      const hud = this.root.querySelector("#kartHud");
      if (title) title.textContent = `🏎️ Bumper Kart Race · Lap ${Math.min(p.lap, g.totalLaps)} / ${g.totalLaps}`;
      if (hud) hud.textContent = `★ ${g.coinsGot} Coins · ${ord} Place`;
    }

    // Render Grass + Oval Track + Curbs + Finish Line
    ctx.fillStyle = "#2da65b";
    ctx.fillRect(0, 0, g.W, g.H);

    // Outer track curb
    ctx.fillStyle = "#ff4d6d";
    ctx.beginPath();
    ctx.ellipse(g.cx, g.cy, 282, 178, 0, 0, Math.PI * 2);
    ctx.fill();

    // Asphalt road
    ctx.fillStyle = "#2c344f";
    ctx.beginPath();
    ctx.ellipse(g.cx, g.cy, 272, 168, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dashed lane line
    ctx.strokeStyle = "rgba(255,222,66,0.45)";
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.ellipse(g.cx, g.cy, 205, 126, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner grass island
    ctx.fillStyle = "#ffde42";
    ctx.beginPath();
    ctx.ellipse(g.cx, g.cy, 138, 84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2da65b";
    ctx.beginPath();
    ctx.ellipse(g.cx, g.cy, 130, 76, 0, 0, Math.PI * 2);
    ctx.fill();

    // Checkered Finish Line (right side, angle 0)
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#11162c";
        ctx.fillRect(g.cx + 138 + r * 13, g.cy - 8 + c * 8, 13, 8);
      }
    }

    // Boost pads
    for (const bp of g.boosts) {
      ctx.fillStyle = "#4fe8ff";
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#11162c";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", bp.x, bp.y + 1);
    }

    // Star coins
    for (const coin of g.coins) {
      if (coin.taken) continue;
      ctx.fillStyle = "#ffde42";
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Karts!
    for (const k of g.karts) {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.angle);
      if (k.boost > 0) {
        ctx.fillStyle = "#ffde42";
        ctx.fillRect(-24, -6, 12, 12);
      }
      ctx.fillStyle = k.col;
      ctx.fillRect(-14, -10, 28, 20);
      ctx.fillStyle = "#11162c";
      ctx.fillRect(-10, -12, 8, 4);
      ctx.fillRect(4, -12, 8, 4);
      ctx.fillRect(-10, 8, 8, 4);
      ctx.fillRect(4, 8, 8, 4);
      ctx.restore();

      ctx.font = "16px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(k.emoji, k.x, k.y);
    }

    if (g.finished) {
      const ord = ["1ST PLACE 🏆", "2ND PLACE 🥈", "3RD PLACE 🥉", "4TH PLACE ★"][g.place - 1];
      ctx.fillStyle = "rgba(10,14,36,0.88)";
      ctx.fillRect(130, 125, 380, 145);
      ctx.strokeStyle = "#ffde42";
      ctx.lineWidth = 3;
      ctx.strokeRect(130, 125, 380, 145);
      ctx.fillStyle = "#ffde42";
      ctx.font = "bold 28px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(ord, g.W / 2, 175);
      ctx.fillStyle = "#4ff5a5";
      ctx.font = "bold 18px ui-monospace, monospace";
      ctx.fillText(`AWESOME RACING, ${(this.profile?.name || "HERO").toUpperCase()}!`, g.W / 2, 210);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px ui-monospace, monospace";
      ctx.fillText("TAP TRACK OR PRESS SPACE TO RACE AGAIN", g.W / 2, 245);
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
