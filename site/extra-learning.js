// ============================================================================
// Extra Learning Games:
// 1. 🎹 Simon's Sound Garden (Musical Pattern Memory)
// 2. 🍕 Fraction Swipe ("Tinder for Fractions!" — Adaptive Visual Fractions)
// ============================================================================

import { saveProfile } from "./edu-games.js";

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ============================================================================
// 1. SIMON'S SOUND GARDEN (Musical Memory)
// ============================================================================
const GARDEN_PADS = [
  { id: 0, label: "🍄", name: "Ruby", color: "#ff5c8a", glow: "#ff9ebb", freq: 329.63 }, // E4
  { id: 1, label: "🌸", name: "Sunny", color: "#ffde42", glow: "#fff3a6", freq: 392.00 }, // G4
  { id: 2, label: "🌿", name: "Mint", color: "#4ff5a5", glow: "#b0ffda", freq: 440.00 }, // A4
  { id: 3, label: "💎", name: "Sky", color: "#4fe8ff", glow: "#b3f6ff", freq: 523.25 }, // C5
];

// ============================================================================
// 2. 🐊 FRACTION GATOR LEVELS ("Which One Is Bigger?" — Adaptive 6-Level Ladder)
// ============================================================================
const GATOR_LEVELS = [
  { name: "Level 1 · Pizza vs Pizza", mode: "pizza_both" },
  { name: "Level 2 · Pizza + Numbers", mode: "pizza_and_num" },
  { name: "Level 3 · Pizza vs Fraction!", mode: "mixed" },
  { name: "Level 4 · Same Bottom Number", mode: "same_denom" },
  { name: "Level 5 · Unit Fractions (1/2 vs 1/6)", mode: "unit" },
  { name: "Level 6 · Master Fractions (1/5 vs 2/100)", mode: "master" },
];

export class ExtraLearningArcade {
  constructor(containerEl, playTone, playSfx, onProfileUpdated) {
    this.root = containerEl;
    this.playTone = playTone;
    this.playSfx = playSfx;
    this.onProfileUpdated = onProfileUpdated;
    this.profile = null;
    this.active = null; // "simon" | "fraction"
    this.timers = [];
    this.simon = null;
    this.frac = null;
  }

  setProfile(profile) {
    this.profile = profile;
    if (this.active) this.open(this.active);
  }

  stop() {
    this.active = null;
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }

  later(fn, ms) {
    const id = setTimeout(fn, ms);
    this.timers.push(id);
    return id;
  }

  open(which) {
    this.stop();
    this.active = which;
    if (which === "simon") this.startSimon();
    if (which === "fraction") this.startFractionSwipe();
  }

  handleKeyDown(e) {
    if (!this.active) return false;
    if (this.active === "fraction" && this.frac && !this.frac.locked) {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
        this.judgeGator("left");
        return true;
      }
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        this.judgeGator("right");
        return true;
      }
    }
    if (this.active === "simon" && this.simon && this.simon.accepting) {
      if (e.key >= "1" && e.key <= "4") {
        this.tapGardenPad(Number(e.key) - 1);
        return true;
      }
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // SIMON'S SOUND GARDEN
  // --------------------------------------------------------------------------
  startSimon() {
    const best = this.profile?.simonBest || 0;
    this.simon = {
      seq: [randInt(0, 3), randInt(0, 3)], // Starts gently with 2 notes!
      idx: 0,
      accepting: false,
      round: 1,
      best,
    };

    const padsHtml = GARDEN_PADS.map(
      (p) => `<button class="garden-pad" data-pad="${p.id}" style="--pad-col:${p.color};--pad-glow:${p.glow}">
        <span class="gp-emoji">${p.label}</span>
        <span class="gp-name">${p.name}</span>
      </button>`
    ).join("");

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="edu-pack-name">🎹 Simon's Sound Garden</div>
          <div class="edu-progress" id="simonProg">Notes: 2 · Best: ${best} ★</div>
        </div>
        <div class="edu-feedback" id="simonFb">Watch & listen to the musical garden...</div>
        <div class="garden-grid">${padsHtml}</div>
        <div class="choice-row">
          <button class="speak-btn" id="simonReplay">🔊 Replay Pattern</button>
        </div>
      </div>
    `;

    this.root.querySelectorAll(".garden-pad").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.tapGardenPad(Number(btn.dataset.pad));
      });
    });
    this.root.querySelector("#simonReplay").addEventListener("click", () => {
      if (this.simon && this.simon.accepting) this.playSimonSequence();
    });

    this.later(() => this.playSimonSequence(), 500);
  }

  lightPad(padId, duration = 360) {
    const pad = GARDEN_PADS[padId];
    const el = this.root.querySelector(`.garden-pad[data-pad="${padId}"]`);
    this.playTone(pad.freq, pad.freq * 1.02, duration / 1000, "triangle", 0.13);
    if (el) {
      el.classList.add("lit");
      this.later(() => el.classList.remove("lit"), duration);
    }
  }

  playSimonSequence() {
    const s = this.simon;
    if (!s) return;
    s.accepting = false;
    s.idx = 0;
    const fb = this.root.querySelector("#simonFb");
    if (fb) {
      fb.style.color = "#4fe8ff";
      fb.textContent = "👀 Watch and listen...";
    }
    const pace = Math.max(360, 620 - s.seq.length * 22);
    s.seq.forEach((padId, i) => {
      this.later(() => this.lightPad(padId, pace * 0.68), i * pace + 150);
    });
    this.later(() => {
      if (this.simon !== s) return;
      s.accepting = true;
      if (fb) {
        fb.style.color = "#4ff5a5";
        fb.textContent = "🎵 Your turn! Repeat the pattern!";
      }
    }, s.seq.length * pace + 250);
  }

  tapGardenPad(padId) {
    const s = this.simon;
    if (!s || !s.accepting) return;
    this.lightPad(padId, 240);
    const fb = this.root.querySelector("#simonFb");

    if (padId === s.seq[s.idx]) {
      s.idx += 1;
      if (s.idx >= s.seq.length) {
        s.accepting = false;
        const len = s.seq.length;
        this.profile.stars += 2;
        if (len > (this.profile.simonBest || 0)) {
          this.profile.simonBest = len;
          s.best = len;
        }
        saveProfile(this.profile);
        this.onProfileUpdated();
        this.playSfx(7);
        if (fb) {
          fb.style.color = "#ffde42";
          fb.textContent = `★ AWESOME! ${len} notes in a row! (+2 ★)`;
        }
        s.seq.push(randInt(0, 3));
        const prog = this.root.querySelector("#simonProg");
        if (prog) prog.textContent = `Notes: ${s.seq.length} · Best: ${s.best} ★`;
        this.later(() => this.playSimonSequence(), 1000);
      }
    } else {
      s.accepting = false;
      this.playSfx(6);
      if (fb) {
        fb.style.color = "#ffde42";
        fb.textContent = "Oops! Let's start a fresh 2-note melody — you got this!";
      }
      s.seq = [randInt(0, 3), randInt(0, 3)];
      const prog = this.root.querySelector("#simonProg");
      if (prog) prog.textContent = `Notes: 2 · Best: ${s.best} ★`;
      this.later(() => this.playSimonSequence(), 1250);
    }
  }

  // --------------------------------------------------------------------------
  // 🐊 FRACTION GATOR ("Which One Is Bigger?" — Swipe or Tap Toward Bigger!)
  // --------------------------------------------------------------------------
  startFractionSwipe() {
    const lvl = Math.max(1, Math.min(GATOR_LEVELS.length, this.profile?.fracLevel || 1));
    this.frac = {
      level: lvl,
      goal: 8,
      progress: 0,
      wrongStreak: 0,
      left: null,
      right: null,
      locked: false,
      startX: 0,
      dragging: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="lvl-controls">
            <button class="lvl-nudge" id="fracDown">−</button>
            <div class="edu-pack-name" id="fracLvlName">🐊 ${GATOR_LEVELS[lvl - 1].name}</div>
            <button class="lvl-nudge" id="fracUp">+</button>
          </div>
          <div class="edu-progress" id="fracProg">0 / 8 ★</div>
        </div>
        <div class="edu-feedback" id="fracFb">Which one is BIGGER? Swipe or tap the bigger side for the Gator!</div>
        <div class="gator-arena" id="gatorArena">
          <button class="gator-card" id="gatorLeft">
            <canvas id="pizzaLeft" width="160" height="160"></canvas>
            <div class="gator-frac" id="fracLeft">1 / 2</div>
          </button>
          <div class="gator-center" id="gatorCenter">
            <div class="gator-emoji" id="gatorEmoji">🐊</div>
            <div class="gator-mouth" id="gatorMouth">?</div>
          </div>
          <button class="gator-card" id="gatorRight">
            <canvas id="pizzaRight" width="160" height="160"></canvas>
            <div class="gator-frac" id="fracRight">1 / 4</div>
          </button>
        </div>
      </div>
    `;

    this.root.querySelector("#fracDown").addEventListener("click", () => this.nudgeFrac(-1));
    this.root.querySelector("#fracUp").addEventListener("click", () => this.nudgeFrac(1));
    this.root.querySelector("#gatorLeft").addEventListener("click", () => this.judgeGator("left"));
    this.root.querySelector("#gatorRight").addEventListener("click", () => this.judgeGator("right"));

    // Swipe toward the bigger side anywhere on the arena!
    const arena = this.root.querySelector("#gatorArena");
    arena.addEventListener("pointerdown", (e) => {
      if (!this.frac || this.frac.locked) return;
      this.frac.dragging = true;
      this.frac.startX = e.clientX;
    });
    arena.addEventListener("pointerup", (e) => {
      if (!this.frac || !this.frac.dragging) return;
      this.frac.dragging = false;
      const dx = e.clientX - this.frac.startX;
      if (dx < -45) this.judgeGator("left");
      else if (dx > 45) this.judgeGator("right");
    });

    this.nextGatorPair();
  }

  nudgeFrac(delta) {
    const s = this.frac;
    if (!s) return;
    const next = Math.max(1, Math.min(GATOR_LEVELS.length, s.level + delta));
    if (next === s.level) return;
    s.level = next;
    s.progress = 0;
    s.wrongStreak = 0;
    this.profile.fracLevel = next;
    saveProfile(this.profile);
    this.nextGatorPair();
  }

  generateGatorPair(mode) {
    const pickDistinct = (genFn) => {
      for (let i = 0; i < 40; i++) {
        const a = genFn();
        const b = genFn();
        if (Math.abs(a.n / a.d - b.n / b.d) >= 0.08) return [a, b];
      }
      return [{ n: 1, d: 2 }, { n: 1, d: 4 }];
    };

    let pair;
    if (mode === "pizza_both" || mode === "pizza_and_num") {
      const denoms = [2, 3, 4];
      pair = pickDistinct(() => {
        const d = denoms[randInt(0, denoms.length - 1)];
        return { n: randInt(1, d), d };
      });
    } else if (mode === "mixed") {
      const denoms = [2, 3, 4, 6];
      pair = pickDistinct(() => {
        const d = denoms[randInt(0, denoms.length - 1)];
        return { n: randInt(1, d), d };
      });
    } else if (mode === "same_denom") {
      const d = [3, 4, 5, 6, 8][randInt(0, 4)];
      const n1 = randInt(1, d);
      let n2 = randInt(1, d);
      while (n2 === n1) n2 = randInt(1, d);
      pair = [{ n: n1, d }, { n: n2, d }];
    } else if (mode === "unit") {
      const denoms = [2, 3, 4, 5, 6, 8, 10];
      const d1 = denoms[randInt(0, denoms.length - 1)];
      let d2 = denoms[randInt(0, denoms.length - 1)];
      while (d2 === d1) d2 = denoms[randInt(0, denoms.length - 1)];
      pair = [{ n: 1, d: d1 }, { n: 1, d: d2 }];
    } else {
      // Master comparisons (including fun surprises like 1/5 vs 2/100!)
      const specials = [
        [{ n: 1, d: 5 }, { n: 2, d: 100 }],
        [{ n: 1, d: 4 }, { n: 3, d: 100 }],
        [{ n: 1, d: 3 }, { n: 5, d: 100 }],
        [{ n: 3, d: 4 }, { n: 2, d: 5 }],
        [{ n: 5, d: 6 }, { n: 1, d: 2 }],
        [{ n: 2, d: 3 }, { n: 3, d: 8 }],
        [{ n: 7, d: 8 }, { n: 2, d: 3 }],
        [{ n: 1, d: 2 }, { n: 9, d: 100 }],
        [{ n: 4, d: 5 }, { n: 1, d: 4 }],
      ];
      pair = specials[randInt(0, specials.length - 1)].map((x) => ({ ...x }));
      if (Math.random() < 0.5) pair.reverse();
    }

    // Decide what each side displays (pizza, fraction text, or both!)
    const [L, R] = pair;
    if (mode === "pizza_both") {
      L.showPizza = true; L.showText = false;
      R.showPizza = true; R.showText = false;
    } else if (mode === "pizza_and_num") {
      L.showPizza = true; L.showText = true;
      R.showPizza = true; R.showText = true;
    } else if (mode === "mixed") {
      const leftIsPizza = Math.random() < 0.5;
      L.showPizza = leftIsPizza; L.showText = !leftIsPizza;
      R.showPizza = !leftIsPizza; R.showText = leftIsPizza;
    } else {
      L.showPizza = false; L.showText = true;
      R.showPizza = false; R.showText = true;
    }
    return [L, R];
  }

  nextGatorPair() {
    const s = this.frac;
    if (!s) return;
    s.locked = false;

    const def = GATOR_LEVELS[s.level - 1];
    const [L, R] = this.generateGatorPair(def.mode);
    s.left = L;
    s.right = R;

    const nm = this.root.querySelector("#fracLvlName");
    const pr = this.root.querySelector("#fracProg");
    const mouth = this.root.querySelector("#gatorMouth");
    if (nm) nm.textContent = `🐊 ${def.name}`;
    if (pr) pr.textContent = `${s.progress} / ${s.goal} ★`;
    if (mouth) {
      mouth.textContent = "?";
      mouth.style.color = "#ffde42";
    }

    const setupSide = (side, canvasId, textId, cardId) => {
      const cv = this.root.querySelector(canvasId);
      const tx = this.root.querySelector(textId);
      const card = this.root.querySelector(cardId);
      if (card) card.classList.remove("chomp-win", "chomp-miss");
      if (cv) {
        cv.classList.toggle("hidden", !side.showPizza);
        if (side.showPizza) this.drawMiniPizza(cv, side.n, side.d);
      }
      if (tx) {
        tx.classList.toggle("hidden", !side.showText);
        tx.textContent = `${side.n} / ${side.d}`;
        tx.classList.toggle("big-frac", !side.showPizza);
      }
    };

    setupSide(L, "#pizzaLeft", "#fracLeft", "#gatorLeft");
    setupSide(R, "#pizzaRight", "#fracRight", "#gatorRight");
  }

  drawMiniPizza(canvas, filled, total) {
    const ctx = canvas.getContext("2d");
    const cx = 80, cy = 80, r = 68;
    ctx.clearRect(0, 0, 160, 160);

    for (let i = 0; i < total; i++) {
      const a0 = -Math.PI / 2 + (i / total) * Math.PI * 2;
      const a1 = -Math.PI / 2 + ((i + 1) / total) * Math.PI * 2;
      const isFilled = i < filled;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = isFilled ? "#e89f43" : "#151c38";
      ctx.fill();

      if (isFilled) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r - 9, a0, a1);
        ctx.closePath();
        ctx.fillStyle = "#ffde59";
        ctx.fill();

        const mid = (a0 + a1) / 2;
        const px = cx + Math.cos(mid) * 34;
        const py = cy + Math.sin(mid) * 34;
        ctx.fillStyle = "#ff4d6d";
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "#0b0f22";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
      ctx.stroke();
    }

    ctx.strokeStyle = "#4fe8ff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  judgeGator(pickedSide) {
    const s = this.frac;
    if (!s || s.locked || !s.left || !s.right) return;
    s.locked = true;

    const leftVal = s.left.n / s.left.d;
    const rightVal = s.right.n / s.right.d;
    const bigger = leftVal > rightVal ? "left" : "right";
    const correct = pickedSide === bigger;
    const sym = bigger === "left" ? ">" : "<";

    const mouth = this.root.querySelector("#gatorMouth");
    if (mouth) {
      mouth.textContent = sym;
      mouth.style.color = "#4ff5a5";
    }
    const winCard = this.root.querySelector(bigger === "left" ? "#gatorLeft" : "#gatorRight");
    if (winCard) winCard.classList.add("chomp-win");

    const fb = this.root.querySelector("#fracFb");
    const eq = `${s.left.n}/${s.left.d} ${sym} ${s.right.n}/${s.right.d}`;

    if (correct) {
      s.progress += 1;
      s.wrongStreak = 0;
      this.profile.stars += 1;

      if (s.progress >= s.goal) {
        this.playSfx(7);
        this.profile.stars += 5;
        if (s.level < GATOR_LEVELS.length) {
          s.level += 1;
          this.profile.fracLevel = s.level;
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = `🎉 LEVEL UP! Welcome to ${GATOR_LEVELS[s.level - 1].name}! (+5 Bonus ★)`;
          }
        } else {
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = "🏆 FRACTION GATOR MASTER! (+5 Bonus ★)";
          }
        }
        saveProfile(this.profile);
        this.onProfileUpdated();
        this.later(() => this.nextGatorPair(), 1300);
      } else {
        this.playSfx(4);
        saveProfile(this.profile);
        this.onProfileUpdated();
        if (fb) {
          fb.style.color = "#4ff5a5";
          fb.textContent = `🐊 CHOMP! ${eq} — Gator eats the bigger one!`;
        }
        this.later(() => this.nextGatorPair(), 650);
      }
    } else {
      s.wrongStreak += 1;
      this.playSfx(6);
      if (s.wrongStreak >= 3 && s.level > 1) {
        s.level -= 1;
        s.progress = 0;
        s.wrongStreak = 0;
        this.profile.fracLevel = s.level;
        saveProfile(this.profile);
        if (fb) {
          fb.style.color = "#4fe8ff";
          fb.textContent = `Gator wanted the bigger one (${eq})! Let's practice ${GATOR_LEVELS[s.level - 1].name}!`;
        }
        this.later(() => this.nextGatorPair(), 1700);
      } else {
        if (fb) {
          fb.style.color = "#ffde42";
          fb.textContent = `Oops! The bigger one is ${eq}!`;
        }
        this.later(() => this.nextGatorPair(), 1250);
      }
    }
  }
}
