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
// 2. FRACTION SWIPE LEVELS (Adaptive "Tinder for Fractions")
// ============================================================================
const FRAC_LEVELS = [
  { name: "Level 1 · Halves & Wholes", denoms: [2], equiv: false },
  { name: "Level 2 · Halves, Thirds & Quarters", denoms: [2, 3, 4], equiv: false },
  { name: "Level 3 · Up to Sixths", denoms: [2, 3, 4, 5, 6], equiv: false },
  { name: "Level 4 · Up to Eighths", denoms: [3, 4, 5, 6, 8], equiv: false },
  { name: "Level 5 · Equivalent Fractions! (2/4 = 1/2)", denoms: [2, 3, 4, 6, 8], equiv: true },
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
        this.judgeFraction(false);
        return true;
      }
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        this.judgeFraction(true);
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
  // FRACTION SWIPE ("Tinder for Fractions!")
  // --------------------------------------------------------------------------
  startFractionSwipe() {
    const lvl = Math.max(1, Math.min(FRAC_LEVELS.length, this.profile?.fracLevel || 1));
    this.frac = {
      level: lvl,
      goal: 8,
      progress: 0,
      wrongStreak: 0,
      card: null,
      locked: false,
      dragX: 0,
      dragging: false,
      startX: 0,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="lvl-controls">
            <button class="lvl-nudge" id="fracDown">−</button>
            <div class="edu-pack-name" id="fracLvlName">🍕 ${FRAC_LEVELS[lvl - 1].name}</div>
            <button class="lvl-nudge" id="fracUp">+</button>
          </div>
          <div class="edu-progress" id="fracProg">0 / 8 ★</div>
        </div>
        <div class="edu-feedback" id="fracFb">Does the pizza match the fraction? Swipe RIGHT (Match) or LEFT (Nope)!</div>
        <div class="swipe-arena">
          <div class="swipe-card" id="swipeCard">
            <div class="swipe-stamp nope" id="stampNope">NOPE ✕</div>
            <div class="swipe-stamp match" id="stampMatch">MATCH ✓</div>
            <canvas id="pizzaCanvas" width="240" height="240"></canvas>
            <div class="frac-label" id="fracLabel">1 / 2</div>
          </div>
        </div>
        <div class="swipe-btns">
          <button class="swipe-btn nope-btn" id="btnNope">✕ NOPE</button>
          <button class="swipe-btn match-btn" id="btnMatch">✓ MATCH!</button>
        </div>
      </div>
    `;

    this.root.querySelector("#fracDown").addEventListener("click", () => this.nudgeFrac(-1));
    this.root.querySelector("#fracUp").addEventListener("click", () => this.nudgeFrac(1));
    this.root.querySelector("#btnNope").addEventListener("click", () => this.judgeFraction(false));
    this.root.querySelector("#btnMatch").addEventListener("click", () => this.judgeFraction(true));

    // Real Tinder-style touch/mouse drag-to-swipe!
    const cardEl = this.root.querySelector("#swipeCard");
    cardEl.addEventListener("pointerdown", (e) => {
      if (!this.frac || this.frac.locked) return;
      this.frac.dragging = true;
      this.frac.startX = e.clientX;
      this.frac.dragX = 0;
      cardEl.setPointerCapture(e.pointerId);
      cardEl.style.transition = "none";
    });
    cardEl.addEventListener("pointermove", (e) => {
      if (!this.frac || !this.frac.dragging) return;
      const dx = e.clientX - this.frac.startX;
      this.frac.dragX = dx;
      const rot = dx * 0.08;
      cardEl.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
      const matchStamp = this.root.querySelector("#stampMatch");
      const nopeStamp = this.root.querySelector("#stampNope");
      if (matchStamp) matchStamp.style.opacity = Math.min(1, Math.max(0, (dx - 25) / 70));
      if (nopeStamp) nopeStamp.style.opacity = Math.min(1, Math.max(0, (-dx - 25) / 70));
    });
    const endDrag = () => {
      if (!this.frac || !this.frac.dragging) return;
      this.frac.dragging = false;
      const dx = this.frac.dragX;
      if (dx > 75) {
        this.judgeFraction(true);
      } else if (dx < -75) {
        this.judgeFraction(false);
      } else {
        cardEl.style.transition = "transform 0.2s ease";
        cardEl.style.transform = "translateX(0px) rotate(0deg)";
        const ms = this.root.querySelector("#stampMatch");
        const ns = this.root.querySelector("#stampNope");
        if (ms) ms.style.opacity = 0;
        if (ns) ns.style.opacity = 0;
      }
    };
    cardEl.addEventListener("pointerup", endDrag);
    cardEl.addEventListener("pointercancel", endDrag);

    this.nextFractionCard();
  }

  nudgeFrac(delta) {
    const s = this.frac;
    if (!s) return;
    const next = Math.max(1, Math.min(FRAC_LEVELS.length, s.level + delta));
    if (next === s.level) return;
    s.level = next;
    s.progress = 0;
    s.wrongStreak = 0;
    this.profile.fracLevel = next;
    saveProfile(this.profile);
    this.nextFractionCard();
  }

  nextFractionCard() {
    const s = this.frac;
    if (!s) return;
    s.locked = false;

    const def = FRAC_LEVELS[s.level - 1];
    const denom = def.denoms[randInt(0, def.denoms.length - 1)];
    const numer = randInt(1, denom);
    const isMatch = Math.random() < 0.52;

    let shownN = numer;
    let shownD = denom;

    if (isMatch) {
      // On Level 5, sometimes show an equivalent fraction (e.g. pizza has 2/4, label says 1/2!)
      if (def.equiv && denom % 2 === 0 && numer % 2 === 0 && Math.random() < 0.6) {
        shownN = numer / 2;
        shownD = denom / 2;
      }
    } else {
      // Create a clear visual mismatch
      let fakeN = numer;
      while (fakeN === numer) {
        fakeN = randInt(1, denom);
        if (denom === 2) {
          // For halves, mismatch can be 1/2 vs 2/2 or 1/4!
          if (Math.random() < 0.5) {
            fakeN = numer === 1 ? 2 : 1;
          } else {
            shownD = 4;
            fakeN = 1;
            break;
          }
        }
      }
      shownN = fakeN;
      if (shownN * denom === numer * shownD) {
        shownN = (shownN % shownD) + 1;
      }
    }

    s.card = {
      pizzaN: numer,
      pizzaD: denom,
      shownN,
      shownD,
      isMatch: numer * shownD === shownN * denom,
    };

    const nm = this.root.querySelector("#fracLvlName");
    const pr = this.root.querySelector("#fracProg");
    const lbl = this.root.querySelector("#fracLabel");
    const cardEl = this.root.querySelector("#swipeCard");
    if (nm) nm.textContent = `🍕 ${def.name}`;
    if (pr) pr.textContent = `${s.progress} / ${s.goal} ★`;
    if (lbl) lbl.textContent = `${shownN} / ${shownD}`;
    if (cardEl) {
      cardEl.style.transition = "none";
      cardEl.style.transform = "translateX(0px) rotate(0deg)";
      cardEl.style.opacity = "1";
    }
    const ms = this.root.querySelector("#stampMatch");
    const ns = this.root.querySelector("#stampNope");
    if (ms) ms.style.opacity = 0;
    if (ns) ns.style.opacity = 0;

    this.drawPizza(numer, denom);
  }

  drawPizza(filled, total) {
    const canvas = this.root.querySelector("#pizzaCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const cx = 120, cy = 120, r = 98;
    ctx.clearRect(0, 0, 240, 240);

    // Pizza plate
    ctx.fillStyle = "#1f2a52";
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();

    // Draw each slice
    for (let i = 0; i < total; i++) {
      const a0 = -Math.PI / 2 + (i / total) * Math.PI * 2;
      const a1 = -Math.PI / 2 + ((i + 1) / total) * Math.PI * 2;
      const isFilled = i < filled;

      // Crust rim
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = isFilled ? "#e89f43" : "#151c38";
      ctx.fill();

      // Cheesy slice interior
      if (isFilled) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r - 12, a0, a1);
        ctx.closePath();
        ctx.fillStyle = "#ffde59";
        ctx.fill();

        // Cute pepperoni dots!
        const mid = (a0 + a1) / 2;
        for (const dist of [38, 66]) {
          const px = cx + Math.cos(mid) * dist;
          const py = cy + Math.sin(mid) * dist;
          ctx.fillStyle = "#ff4d6d";
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crisp slice divider line
      ctx.strokeStyle = "#0b0f22";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
      ctx.stroke();
    }

    ctx.strokeStyle = "#4fe8ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  judgeFraction(swipedRight) {
    const s = this.frac;
    if (!s || s.locked || !s.card) return;
    s.locked = true;

    const cardEl = this.root.querySelector("#swipeCard");
    if (cardEl) {
      cardEl.style.transition = "transform 0.28s ease, opacity 0.28s ease";
      cardEl.style.transform = swipedRight
        ? "translateX(260px) rotate(18deg)"
        : "translateX(-260px) rotate(-18deg)";
      cardEl.style.opacity = "0";
    }

    const fb = this.root.querySelector("#fracFb");
    const correct = swipedRight === s.card.isMatch;

    if (correct) {
      s.progress += 1;
      s.wrongStreak = 0;
      this.profile.stars += 1;

      if (s.progress >= s.goal) {
        this.playSfx(7);
        this.profile.stars += 5;
        if (s.level < FRAC_LEVELS.length) {
          s.level += 1;
          this.profile.fracLevel = s.level;
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = `🎉 LEVEL UP! Welcome to ${FRAC_LEVELS[s.level - 1].name}! (+5 Bonus ★)`;
          }
        } else {
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = "🏆 FRACTION CHEF MASTER! (+5 Bonus ★)";
          }
        }
        saveProfile(this.profile);
        this.onProfileUpdated();
        this.later(() => this.nextFractionCard(), 1200);
      } else {
        this.playSfx(4);
        saveProfile(this.profile);
        this.onProfileUpdated();
        if (fb) {
          fb.style.color = "#4ff5a5";
          fb.textContent = s.card.isMatch
            ? `★ MATCH! That pizza is ${s.card.pizzaN}/${s.card.pizzaD}!`
            : `★ GOOD EYE! That pizza was ${s.card.pizzaN}/${s.card.pizzaD}, not ${s.card.shownN}/${s.card.shownD}!`;
        }
        this.later(() => this.nextFractionCard(), 450);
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
          fb.textContent = `That pizza had ${s.card.pizzaN} of ${s.card.pizzaD} slices! Let's warm up on ${FRAC_LEVELS[s.level - 1].name}!`;
        }
        this.later(() => this.nextFractionCard(), 1650);
      } else {
        if (fb) {
          fb.style.color = "#ffde42";
          fb.textContent = `Count the cheesy slices: ${s.card.pizzaN} out of ${s.card.pizzaD} (${s.card.pizzaN}/${s.card.pizzaD})!`;
        }
        this.later(() => this.nextFractionCard(), 1300);
      }
    }
  }
}
