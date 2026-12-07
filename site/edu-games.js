// ============================================================================
// Emmy & Kennedy Learning Arcade
// 1. Math Meteors  (Focused Arithmetic & Single Times-Tables Mastery)
// 2. Spell-a-Saurus (Focused Phonics & Spelling with Spoken Audio)
// 3. Number Hop     (Skip-Counting & Fact Fluency Lily-Pad Frog)
// ============================================================================

export const PROFILES = {
  emmy: { id: "emmy", name: "Emmy", avatar: "🦄", color: "#ff72d2" },
  kennedy: { id: "kennedy", name: "Kennedy", avatar: "🦊", color: "#4fe8ff" },
  mom: { id: "mom", name: "Mom", avatar: "🦋", color: "#b678ff" },
  dad: { id: "dad", name: "Dad", avatar: "🦁", color: "#ffde42" },
};

export const AVATARS = [
  "🦄", "🦊", "🦋", "🦁", "🦖", "🐱", "🐶", "🐼",
  "🐸", "🐙", "🐉", "🦉", "🐬", "🐝", "🚀", "👑",
  "⭐", "🌈", "🍓", "🎮",
];

const STORAGE_PREFIX = "rust_retro_arcade_v1_";

export function loadProfile(id) {
  const meta = PROFILES[id] || PROFILES.emmy;
  const base = {
    id: meta.id,
    name: meta.name,
    avatar: meta.avatar,
    color: meta.color,
    stars: 0,
    bestStreak: 0,
    mastered: {}, // { packKey: { runs: number, mastered: bool } }
  };
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + id);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      name: meta.name,
      avatar: parsed.avatar || meta.avatar,
      color: meta.color,
      mastered: parsed.mastered || {},
    };
  } catch {
    return base;
  }
}

export function setProfileAvatar(profile, avatar) {
  profile.avatar = avatar;
  saveProfile(profile);
}

export function saveProfile(data) {
  try {
    localStorage.setItem(STORAGE_PREFIX + data.id, JSON.stringify(data));
  } catch {}
}

export function recordMastery(profile, packKey, starsEarned, completedRound) {
  profile.stars += starsEarned;
  const entry = profile.mastered[packKey] || { runs: 0, mastered: false };
  if (completedRound) {
    entry.runs += 1;
    entry.mastered = true;
  }
  profile.mastered[packKey] = entry;
  saveProfile(profile);
}

// ============================================================================
// 1. MATH METEORS PACKS (One focused skill per pack!)
// ============================================================================
export const MATH_PACKS = [
  { key: "m_make10", group: "Early Math (Age 5+)", label: "Make 5 & 10", gen: genMake10 },
  { key: "m_plus12", group: "Early Math (Age 5+)", label: "+1 & +2 Facts", gen: genPlus12 },
  { key: "m_add10", group: "Early Math (Age 5+)", label: "Add up to 10", gen: genAdd10 },
  { key: "m_sub10", group: "Early Math (Age 5+)", label: "Subtract within 10", gen: genSub10 },
  { key: "m_doubles", group: "Growing Math (Age 6-8)", label: "Doubles (6+6)", gen: genDoubles },
  { key: "m_add20", group: "Growing Math (Age 6-8)", label: "Add & Sub to 20", gen: genAddSub20 },
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
    key: `m_x${n}`,
    group: "Times Tables Mastery",
    label: `${n}× Table`,
    gen: () => genTimesTable(n),
  })),
  { key: "m_xmix", group: "Times Tables Mastery", label: "Mixed 2×–10×", gen: genTimesMixed },
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function genMake10() {
  const target = Math.random() < 0.4 ? 5 : 10;
  const a = randInt(0, target);
  const ans = target - a;
  return { prompt: `${a} + ? = ${target}`, answer: ans, explain: `${a} + ${ans} = ${target}` };
}

function genPlus12() {
  const a = randInt(1, 9);
  const b = Math.random() < 0.5 ? 1 : 2;
  return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
}

function genAdd10() {
  const a = randInt(1, 7);
  const b = randInt(1, 10 - a);
  return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
}

function genSub10() {
  const a = randInt(3, 10);
  const b = randInt(1, a);
  return { prompt: `${a} - ${b} = ?`, answer: a - b, explain: `${a} - ${b} = ${a - b}` };
}

function genDoubles() {
  const a = randInt(1, 10);
  return { prompt: `${a} + ${a} = ?`, answer: a * 2, explain: `${a} + ${a} = ${a * 2}` };
}

function genAddSub20() {
  if (Math.random() < 0.55) {
    const a = randInt(4, 12);
    const b = randInt(2, 20 - a);
    return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
  } else {
    const a = randInt(8, 20);
    const b = randInt(2, Math.min(10, a));
    return { prompt: `${a} - ${b} = ?`, answer: a - b, explain: `${a} - ${b} = ${a - b}` };
  }
}

function genTimesTable(n) {
  const b = randInt(1, 10);
  const flip = Math.random() < 0.35;
  const prompt = flip ? `${b} × ${n} = ?` : `${n} × ${b} = ?`;
  return { prompt, answer: n * b, explain: `${n} × ${b} = ${n * b}` };
}

function genTimesMixed() {
  const a = randInt(2, 10);
  const b = randInt(2, 10);
  return { prompt: `${a} × ${b} = ?`, answer: a * b, explain: `${a} × ${b} = ${a * b}` };
}

function makeChoices(correct) {
  const set = new Set([correct]);
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    const delta = randInt(-6, 6);
    const cand = correct + (delta === 0 ? 1 : delta);
    if (cand >= 0) set.add(cand);
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

// ============================================================================
// 2. SPELL-A-SAURUS WORD PACKS (Focused Phonics & Spelling Lists!)
// ============================================================================
export const SPELL_PACKS = [
  {
    key: "s_short_a",
    group: "Early Readers (Age 5+)",
    label: "Short A Words",
    words: [
      { w: "CAT", icon: "🐱" }, { w: "HAT", icon: "🎩" }, { w: "BAT", icon: "🦇" },
      { w: "MAP", icon: "🗺️" }, { w: "PAN", icon: "🍳" }, { w: "JAM", icon: "🍓" },
      { w: "FAN", icon: "🌀" }, { w: "BAG", icon: "🎒" },
    ],
  },
  {
    key: "s_short_ei",
    group: "Early Readers (Age 5+)",
    label: "Short E & I Words",
    words: [
      { w: "BED", icon: "🛏️" }, { w: "RED", icon: "🔴" }, { w: "PEN", icon: "🖊️" },
      { w: "PIG", icon: "🐷" }, { w: "BIG", icon: "🐘" }, { w: "SIT", icon: "🪑" },
      { w: "FIN", icon: "🦈" }, { w: "WIN", icon: "🏆" },
    ],
  },
  {
    key: "s_short_ou",
    group: "Early Readers (Age 5+)",
    label: "Short O & U Words",
    words: [
      { w: "DOG", icon: "🐶" }, { w: "LOG", icon: "🪵" }, { w: "HOT", icon: "🔥" },
      { w: "SUN", icon: "☀️" }, { w: "BUG", icon: "🐞" }, { w: "CUP", icon: "🥤" },
      { w: "RUN", icon: "🏃" }, { w: "HUG", icon: "🤗" },
    ],
  },
  {
    key: "s_sight1",
    group: "Early Readers (Age 5+)",
    label: "Sight Words",
    words: [
      { w: "THE", icon: "⭐" }, { w: "AND", icon: "➕" }, { w: "YOU", icon: "👉" },
      { w: "SEE", icon: "👀" }, { w: "CAN", icon: "💪" }, { w: "PLAY", icon: "🎮" },
      { w: "JUMP", icon: "🦘" }, { w: "LIKE", icon: "❤️" },
    ],
  },
  {
    key: "s_silente",
    group: "Growing Spellers (Age 7-8)",
    label: "Magic Silent-E",
    words: [
      { w: "CAKE", icon: "🎂" }, { w: "BIKE", icon: "🚲" }, { w: "HOME", icon: "🏠" },
      { w: "TIME", icon: "⏰" }, { w: "SMILE", icon: "😊" }, { w: "BRAVE", icon: "🦁" },
      { w: "FLAME", icon: "🔥" }, { w: "WHALE", icon: "🐋" },
    ],
  },
  {
    key: "s_vowels",
    group: "Growing Spellers (Age 7-8)",
    label: "Vowel Teams (EE/EA/OO)",
    words: [
      { w: "TREE", icon: "🌳" }, { w: "MOON", icon: "🌙" }, { w: "BOOK", icon: "📖" },
      { w: "BEACH", icon: "🏖️" }, { w: "DREAM", icon: "💭" }, { w: "SWEET", icon: "🍬" },
      { w: "SLEEP", icon: "😴" }, { w: "GREEN", icon: "💚" },
    ],
  },
  {
    key: "s_nature",
    group: "Growing Spellers (Age 7-8)",
    label: "Animals & Nature",
    words: [
      { w: "TIGER", icon: "🐯" }, { w: "PANDA", icon: "🐼" }, { w: "RIVER", icon: "🏞️" },
      { w: "CLOUD", icon: "☁️" }, { w: "EARTH", icon: "🌍" }, { w: "PLANT", icon: "🪴" },
      { w: "OCEAN", icon: "🌊" }, { w: "SHARK", icon: "🦈" },
    ],
  },
  {
    key: "s_challenge",
    group: "Growing Spellers (Age 7-8)",
    label: "Space & Hero Words",
    words: [
      { w: "FRIEND", icon: "🤝" }, { w: "SCHOOL", icon: "🏫" }, { w: "PLANET", icon: "🪐" },
      { w: "ROCKET", icon: "🚀" }, { w: "DRAGON", icon: "🐉" }, { w: "WONDER", icon: "✨" },
      { w: "BRIGHT", icon: "🌟" }, { w: "GALAXY", icon: "🌌" },
    ],
  },
];

// ============================================================================
// 3. NUMBER HOP PACKS (Focused Skip-Counting & Fact Fluency!)
// ============================================================================
export const HOP_PACKS = [
  { key: "h_1", group: "Early Counting (Age 5+)", label: "Count by 1s", step: 1 },
  { key: "h_2", group: "Early Counting (Age 5+)", label: "Count by 2s", step: 2 },
  { key: "h_5", group: "Early Counting (Age 5+)", label: "Count by 5s", step: 5 },
  { key: "h_10", group: "Early Counting (Age 5+)", label: "Count by 10s", step: 10 },
  { key: "h_3", group: "Times-Table Skip Counting", label: "Skip by 3s", step: 3 },
  { key: "h_4", group: "Times-Table Skip Counting", label: "Skip by 4s", step: 4 },
  { key: "h_6", group: "Times-Table Skip Counting", label: "Skip by 6s", step: 6 },
  { key: "h_7", group: "Times-Table Skip Counting", label: "Skip by 7s", step: 7 },
  { key: "h_8", group: "Times-Table Skip Counting", label: "Skip by 8s", step: 8 },
  { key: "h_9", group: "Times-Table Skip Counting", label: "Skip by 9s", step: 9 },
];

export function speakWord(word) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word.toLowerCase());
    u.rate = 0.85;
    u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  } catch {}
}

// ============================================================================
// EDUCATIONAL ARCADE CONTROLLER (Renders crisp animated scenes + interactive UI)
// ============================================================================
export class EduArcade {
  constructor(containerEl, playSfx, onProfileUpdated) {
    this.root = containerEl;
    this.playSfx = playSfx;
    this.onProfileUpdated = onProfileUpdated;
    this.profile = null;
    this.activeGame = null; // "math" | "spell" | "hop"
    this.raf = null;
    this.particles = [];
    this.animTime = 0;

    // Active round state
    this.mathState = null;
    this.spellState = null;
    this.hopState = null;
  }

  setProfile(profile) {
    this.profile = profile;
    if (this.activeGame) {
      this.openGame(this.activeGame);
    }
  }

  stop() {
    this.activeGame = null;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  openGame(which) {
    this.stop();
    this.activeGame = which;
    this.particles = [];
    if (which === "math") this.renderPackPicker("math", "☄️ MATH METEORS", "Pick ONE focused math skill to practice until mastered!", MATH_PACKS);
    if (which === "spell") this.renderPackPicker("spell", "🦕 SPELL-A-SAURUS", "Pick ONE word list — listen, spell, and feed the dino!", SPELL_PACKS);
    if (which === "hop") this.renderPackPicker("hop", "🐸 NUMBER HOP", "Pick ONE skip-counting track and leap across the pond!", HOP_PACKS);
  }

  handleKeyDown(e) {
    if (!this.activeGame) return false;

    if (this.activeGame === "math" && this.mathState && !this.mathState.done) {
      if (e.key >= "0" && e.key <= "9") {
        if (this.mathState.typed.length < 3) {
          this.mathState.typed += e.key;
          this.updateMathTyped();
        }
        return true;
      }
      if (e.key === "Backspace") {
        this.mathState.typed = this.mathState.typed.slice(0, -1);
        this.updateMathTyped();
        return true;
      }
      if (e.key === "Enter" && this.mathState.typed.length > 0) {
        this.submitMathAnswer(Number(this.mathState.typed));
        return true;
      }
    }

    if (this.activeGame === "spell" && this.spellState && !this.spellState.done) {
      if (/^[a-zA-Z]$/.test(e.key)) {
        this.submitSpellLetter(e.key.toUpperCase());
        return true;
      }
      if (e.key === " ") {
        e.preventDefault();
        speakWord(this.spellState.current.w);
        return true;
      }
    }

    if (this.activeGame === "hop" && this.hopState && !this.hopState.done) {
      if (e.key === "1" || e.key === "ArrowLeft") { this.submitHopChoice(0); return true; }
      if (e.key === "2" || e.key === "ArrowUp") { this.submitHopChoice(1); return true; }
      if (e.key === "3" || e.key === "ArrowRight") { this.submitHopChoice(2); return true; }
    }

    return false;
  }

  // --------------------------------------------------------------------------
  // SHARED PACK PICKER WITH MASTERY BADGES
  // --------------------------------------------------------------------------
  renderPackPicker(kind, title, subtitle, packs) {
    const groups = [];
    for (const p of packs) {
      let g = groups.find((x) => x.name === p.group);
      if (!g) {
        g = { name: p.group, items: [] };
        groups.push(g);
      }
      g.items.push(p);
    }

    const htmlGroups = groups
      .map((g) => {
        const btns = g.items
          .map((p) => {
            const m = this.profile?.mastered?.[p.key];
            const badge = m?.mastered
              ? `<span class="m-badge">★ MASTERED</span>`
              : `<span class="m-badge dim">PLAY</span>`;
            return `<button class="pack-btn ${m?.mastered ? "mastered" : ""}" data-key="${p.key}">
              <span class="pack-label">${p.label}</span>
              ${badge}
            </button>`;
          })
          .join("");
        return `<div class="pack-group"><div class="pack-group-title">${g.name}</div><div class="pack-grid">${btns}</div></div>`;
      })
      .join("");

    this.root.innerHTML = `
      <div class="edu-picker">
        <div class="edu-title">${title}</div>
        <div class="edu-sub">${subtitle}</div>
        ${htmlGroups}
      </div>
    `;

    this.root.querySelectorAll(".pack-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.key;
        const pack = packs.find((p) => p.key === key);
        if (kind === "math") this.startMathPack(pack);
        if (kind === "spell") this.startSpellPack(pack);
        if (kind === "hop") this.startHopPack(pack);
      });
    });
  }

  // --------------------------------------------------------------------------
  // GAME 1: MATH METEORS
  // --------------------------------------------------------------------------
  startMathPack(pack) {
    const goal = 10;
    this.mathState = {
      pack,
      goal,
      correct: 0,
      streak: 0,
      retryQueue: [],
      current: null,
      choices: [],
      typed: "",
      meteorY: 45,
      laserFlash: 0,
      feedback: "",
      feedbackColor: "#4ff5a5",
      done: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <button class="edu-back" id="eduBack">◀ Packs</button>
          <div class="edu-pack-name">☄️ ${pack.label}</div>
          <div class="edu-progress" id="mathProg">0 / ${goal} ★</div>
        </div>
        <canvas id="eduCanvas" width="640" height="270"></canvas>
        <div class="edu-feedback" id="mathFeedback">Type the answer + Enter, OR tap a shield cannon!</div>
        <div class="math-typed-row">
          <span class="typed-box" id="mathTyped">?</span>
        </div>
        <div class="choice-row" id="mathChoices"></div>
      </div>
    `;

    this.root.querySelector("#eduBack").addEventListener("click", () => this.openGame("math"));
    this.nextMathQuestion();
    this.startLoop(() => this.drawMathCanvas());
  }

  nextMathQuestion() {
    const s = this.mathState;
    if (!s) return;
    if (s.correct >= s.goal) {
      s.done = true;
      this.playSfx(7);
      recordMastery(this.profile, s.pack.key, 10, true);
      this.onProfileUpdated();
      this.showRoundComplete("math", s.pack.label, `You blasted all ${s.goal} meteors!`, () => this.startMathPack(s.pack));
      return;
    }

    if (s.retryQueue.length > 0 && Math.random() < 0.6) {
      s.current = s.retryQueue.shift();
    } else {
      s.current = s.pack.gen();
    }
    s.choices = makeChoices(s.current.answer);
    s.typed = "";
    s.meteorY = 48;

    const prog = this.root.querySelector("#mathProg");
    if (prog) prog.textContent = `${s.correct} / ${s.goal} ★`;
    this.updateMathTyped();

    const row = this.root.querySelector("#mathChoices");
    if (row) {
      row.innerHTML = s.choices
        .map((c) => `<button class="choice-btn" data-val="${c}">${c}</button>`)
        .join("");
      row.querySelectorAll(".choice-btn").forEach((b) => {
        b.addEventListener("click", () => this.submitMathAnswer(Number(b.dataset.val)));
      });
    }
  }

  updateMathTyped() {
    const el = this.root.querySelector("#mathTyped");
    if (el && this.mathState) {
      el.textContent = this.mathState.typed || "?";
    }
  }

  submitMathAnswer(val) {
    const s = this.mathState;
    if (!s || s.done) return;
    const fb = this.root.querySelector("#mathFeedback");

    if (val === s.current.answer) {
      s.correct += 1;
      s.streak += 1;
      s.laserFlash = 0.28;
      this.spawnConfetti(320, s.meteorY, 22);
      this.playSfx(s.streak >= 3 ? 12 : 4);
      recordMastery(this.profile, s.pack.key, 1, false);
      this.onProfileUpdated();
      if (fb) {
        fb.style.color = "#4ff5a5";
        fb.textContent = s.streak >= 3 ? `🔥 AWESOME! ${s.current.explain} (Streak ${s.streak}!)` : `★ YES! ${s.current.explain}!`;
      }
      setTimeout(() => {
        if (this.mathState === s) this.nextMathQuestion();
      }, 360);
    } else {
      s.streak = 0;
      s.typed = "";
      this.updateMathTyped();
      s.retryQueue.push(s.current);
      this.playSfx(6);
      if (fb) {
        fb.style.color = "#ffde42";
        fb.textContent = `Good try! Remember: ${s.current.explain} — let's try it again soon!`;
      }
      setTimeout(() => {
        if (this.mathState === s) this.nextMathQuestion();
      }, 1450);
    }
  }

  drawMathCanvas() {
    const canvas = this.root.querySelector("#eduCanvas");
    const s = this.mathState;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    // Deep starry space
    ctx.fillStyle = "#0a0e24";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const sx = (i * 97 + this.animTime * 10) % W;
      const sy = (i * 53 + this.animTime * (12 + (i % 3) * 8)) % H;
      ctx.fillStyle = i % 2 ? "#7a90d8" : "#ffffff";
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Gentle meteor drift
    if (!s.done) {
      s.meteorY = Math.min(165, s.meteorY + 0.14);
    }

    // Laser beam on hit
    if (s.laserFlash > 0) {
      s.laserFlash -= 0.016;
      ctx.strokeStyle = "#4ff5a5";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(W / 2, H - 44);
      ctx.lineTo(W / 2, s.meteorY);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Glowing Math Meteor
    if (s.current && !s.done) {
      const mx = W / 2, my = s.meteorY;
      ctx.fillStyle = "#ff7d3b";
      ctx.beginPath();
      ctx.arc(mx, my, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2b1b4a";
      ctx.beginPath();
      ctx.arc(mx, my, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffde42";
      ctx.font = "bold 28px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.current.prompt, mx, my + 2);
    }

    // Rocket at bottom
    const rx = W / 2, ry = H - 32;
    ctx.fillStyle = this.profile?.color || "#4fe8ff";
    ctx.fillRect(rx - 22, ry - 6, 44, 14);
    ctx.fillStyle = "#eef4ff";
    ctx.fillRect(rx - 10, ry - 22, 20, 26);
    ctx.fillStyle = "#ff9933";
    ctx.fillRect(rx - 6, ry + 8, 12, 8 + Math.sin(this.animTime * 20) * 3);

    this.drawParticles(ctx);
  }

  // --------------------------------------------------------------------------
  // GAME 2: SPELL-A-SAURUS
  // --------------------------------------------------------------------------
  startSpellPack(pack) {
    const queue = [...pack.words].sort(() => Math.random() - 0.5);
    this.spellState = {
      pack,
      queue,
      total: queue.length,
      completed: 0,
      current: null,
      progress: 0,
      tiles: [],
      dinoHop: 0,
      done: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <button class="edu-back" id="eduBack">◀ Word Lists</button>
          <div class="edu-pack-name">🦕 ${pack.label}</div>
          <div class="edu-progress" id="spellProg">0 / ${queue.length} ★</div>
        </div>
        <canvas id="eduCanvas" width="640" height="230"></canvas>
        <div class="spell-actions">
          <button class="speak-btn" id="hearBtn">🔊 Hear Word</button>
          <button class="hint-btn" id="hintBtn">💡 Hint</button>
        </div>
        <div class="spell-slots" id="spellSlots"></div>
        <div class="letter-tiles" id="letterTiles"></div>
        <div class="edu-feedback" id="spellFeedback">Tap the letters (or type on keyboard) to spell the word!</div>
      </div>
    `;

    this.root.querySelector("#eduBack").addEventListener("click", () => this.openGame("spell"));
    this.root.querySelector("#hearBtn").addEventListener("click", () => {
      if (this.spellState?.current) speakWord(this.spellState.current.w);
    });
    this.root.querySelector("#hintBtn").addEventListener("click", () => {
      if (this.spellState?.current && !this.spellState.done) {
        const nextChar = this.spellState.current.w[this.spellState.progress];
        this.submitSpellLetter(nextChar);
      }
    });

    this.nextSpellWord();
    this.startLoop(() => this.drawSpellCanvas());
  }

  nextSpellWord() {
    const s = this.spellState;
    if (!s) return;
    if (s.queue.length === 0) {
      s.done = true;
      this.playSfx(7);
      recordMastery(this.profile, s.pack.key, 10, true);
      this.onProfileUpdated();
      this.showRoundComplete("spell", s.pack.label, `You spelled every word in ${s.pack.label}!`, () => this.startSpellPack(s.pack));
      return;
    }

    s.current = s.queue.shift();
    s.progress = 0;

    // Build shuffled letter tiles (word letters + 2 friendly distractors)
    const letters = s.current.w.split("");
    const extras = "AEIOURSTLNMPB";
    for (let i = 0; i < 2; i++) {
      letters.push(extras[randInt(0, extras.length - 1)]);
    }
    s.tiles = letters.sort(() => Math.random() - 0.5).map((ch, idx) => ({ ch, idx, used: false }));

    const prog = this.root.querySelector("#spellProg");
    if (prog) prog.textContent = `${s.completed} / ${s.total} ★`;
    this.renderSpellUI();
    speakWord(s.current.w);
  }

  renderSpellUI() {
    const s = this.spellState;
    if (!s || !s.current) return;
    const slots = this.root.querySelector("#spellSlots");
    if (slots) {
      slots.innerHTML = s.current.w
        .split("")
        .map((ch, i) => `<div class="spell-slot ${i < s.progress ? "filled" : ""}">${i < s.progress ? ch : "_"}</div>`)
        .join("");
    }
    const tilesEl = this.root.querySelector("#letterTiles");
    if (tilesEl) {
      tilesEl.innerHTML = s.tiles
        .map((t) => `<button class="letter-btn ${t.used ? "used" : ""}" data-idx="${t.idx}" ${t.used ? "disabled" : ""}>${t.ch}</button>`)
        .join("");
      tilesEl.querySelectorAll(".letter-btn").forEach((b) => {
        b.addEventListener("click", () => this.submitSpellLetter(b.textContent, Number(b.dataset.idx)));
      });
    }
  }

  submitSpellLetter(ch, tileIdx = -1) {
    const s = this.spellState;
    if (!s || !s.current || s.done) return;
    const expected = s.current.w[s.progress];
    const fb = this.root.querySelector("#spellFeedback");

    if (ch === expected) {
      // Mark matching tile as used
      const tile =
        tileIdx >= 0
          ? s.tiles.find((t) => t.idx === tileIdx && !t.used)
          : s.tiles.find((t) => t.ch === ch && !t.used);
      if (tile) tile.used = true;

      s.progress += 1;
      s.dinoHop = 1.0;
      this.playSfx(4);
      this.renderSpellUI();

      if (s.progress >= s.current.w.length) {
        s.completed += 1;
        this.spawnConfetti(320, 120, 26);
        this.playSfx(12);
        recordMastery(this.profile, s.pack.key, 2, false);
        this.onProfileUpdated();
        if (fb) {
          fb.style.color = "#4ff5a5";
          fb.textContent = `★ GREAT SPELLING! ${s.current.icon} ${s.current.w}!`;
        }
        setTimeout(() => {
          if (this.spellState === s) this.nextSpellWord();
        }, 900);
      } else if (fb) {
        fb.style.color = "#4fe8ff";
        fb.textContent = "Nice letter! Keep going!";
      }
    } else {
      this.playSfx(6);
      if (fb) {
        fb.style.color = "#ffde42";
        fb.textContent = `Almost! Listen to "${s.current.w}" again or tap 💡 Hint!`;
      }
    }
  }

  drawSpellCanvas() {
    const canvas = this.root.querySelector("#eduCanvas");
    const s = this.spellState;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    // Sunny prehistoric sky + green meadow
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#4ea8ff");
    g.addColorStop(0.75, "#bfe8ff");
    g.addColorStop(1, "#52d97a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#44c76a";
    ctx.fillRect(0, H - 42, W, 42);

    // Big friendly picture clue badge
    if (s.current) {
      ctx.fillStyle = "rgba(17, 22, 44, 0.85)";
      ctx.fillRect(W / 2 - 58, 22, 116, 92);
      ctx.strokeStyle = "#ffde42";
      ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - 58, 22, 116, 92);
      ctx.font = "56px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.current.icon, W / 2, 70);
    }

    // Happy hopping pixel Dino!
    if (s.dinoHop > 0) s.dinoHop = Math.max(0, s.dinoHop - 0.06);
    const hopY = Math.sin(s.dinoHop * Math.PI) * 34;
    const dx = 140 + (s.completed / Math.max(1, s.total)) * 340;
    const dy = H - 62 - hopY;

    ctx.fillStyle = "#2ed573";
    ctx.fillRect(dx - 22, dy, 36, 26); // body
    ctx.fillRect(dx + 4, dy - 22, 24, 24); // head
    ctx.fillRect(dx - 32, dy + 10, 14, 10); // tail
    ctx.fillStyle = "#ffde42";
    ctx.fillRect(dx - 14, dy - 6, 8, 6); // cute spine
    ctx.fillRect(dx - 2, dy - 6, 8, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(dx + 16, dy - 16, 6, 6); // eye
    ctx.fillStyle = "#11162c";
    ctx.fillRect(dx + 19, dy - 14, 3, 3);

    this.drawParticles(ctx);
  }

  // --------------------------------------------------------------------------
  // GAME 3: NUMBER HOP (Skip-Counting Frog!)
  // --------------------------------------------------------------------------
  startHopPack(pack) {
    this.hopState = {
      pack,
      goal: 10,
      hops: 0,
      seq: [],
      nextVal: pack.step * 4,
      choices: [],
      frogX: 90,
      frogHop: 0,
      done: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <button class="edu-back" id="eduBack">◀ Tracks</button>
          <div class="edu-pack-name">🐸 ${pack.label}</div>
          <div class="edu-progress" id="hopProg">0 / 10 ★</div>
        </div>
        <canvas id="eduCanvas" width="640" height="240"></canvas>
        <div class="edu-feedback" id="hopFeedback">Pick the next lily pad! (Keys 1 / 2 / 3 or tap!)</div>
        <div class="choice-row" id="hopChoices"></div>
      </div>
    `;

    this.root.querySelector("#eduBack").addEventListener("click", () => this.openGame("hop"));
    this.nextHopQuestion();
    this.startLoop(() => this.drawHopCanvas());
  }

  nextHopQuestion() {
    const s = this.hopState;
    if (!s) return;
    if (s.hops >= s.goal) {
      s.done = true;
      this.playSfx(7);
      recordMastery(this.profile, s.pack.key, 10, true);
      this.onProfileUpdated();
      this.showRoundComplete("hop", s.pack.label, `You hopped across the whole pond!`, () => this.startHopPack(s.pack));
      return;
    }

    const step = s.pack.step;
    const startMult = randInt(1, 7);
    s.seq = [startMult * step, (startMult + 1) * step, (startMult + 2) * step];
    s.nextVal = (startMult + 3) * step;

    const set = new Set([s.nextVal]);
    while (set.size < 3) {
      const d = randInt(-3, 3);
      const cand = s.nextVal + (d === 0 ? 2 : d);
      if (cand > 0) set.add(cand);
    }
    s.choices = Array.from(set).sort(() => Math.random() - 0.5);

    const prog = this.root.querySelector("#hopProg");
    if (prog) prog.textContent = `${s.hops} / ${s.goal} ★`;

    const row = this.root.querySelector("#hopChoices");
    if (row) {
      row.innerHTML = s.choices
        .map((c, idx) => `<button class="choice-btn lily" data-idx="${idx}">[${idx + 1}]  ${c}</button>`)
        .join("");
      row.querySelectorAll(".choice-btn").forEach((b) => {
        b.addEventListener("click", () => this.submitHopChoice(Number(b.dataset.idx)));
      });
    }
  }

  submitHopChoice(idx) {
    const s = this.hopState;
    if (!s || s.done || idx < 0 || idx >= s.choices.length) return;
    const chosen = s.choices[idx];
    const fb = this.root.querySelector("#hopFeedback");

    if (chosen === s.nextVal) {
      s.hops += 1;
      s.frogHop = 1.0;
      this.spawnConfetti(100 + s.hops * 46, 150, 18);
      this.playSfx(1);
      recordMastery(this.profile, s.pack.key, 1, false);
      this.onProfileUpdated();
      if (fb) {
        fb.style.color = "#4ff5a5";
        fb.textContent = `🐸 RIBBIT! ${s.seq.join(", ")}, ${s.nextVal}!`;
      }
      setTimeout(() => {
        if (this.hopState === s) this.nextHopQuestion();
      }, 360);
    } else {
      this.playSfx(6);
      if (fb) {
        fb.style.color = "#ffde42";
        fb.textContent = `Splash! Count by ${s.pack.step}s: after ${s.seq[2]} comes ${s.nextVal}!`;
      }
    }
  }

  drawHopCanvas() {
    const canvas = this.root.querySelector("#eduCanvas");
    const s = this.hopState;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    // Sparkling pond
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#194a8d");
    g.addColorStop(1, "#1e81b0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Sequence banner at top
    ctx.fillStyle = "rgba(15, 22, 48, 0.85)";
    ctx.fillRect(70, 20, W - 140, 56);
    ctx.strokeStyle = "#4ff5a5";
    ctx.lineWidth = 3;
    ctx.strokeRect(70, 20, W - 140, 56);
    ctx.fillStyle = "#ffde42";
    ctx.font = "bold 28px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${s.seq.join("  ,  ")}  ,  ?`, W / 2, 50);

    // Lily pads across pond
    for (let i = 0; i <= s.goal; i++) {
      const lx = 60 + i * 52;
      const ly = 175 + Math.sin(this.animTime * 2 + i) * 3;
      ctx.fillStyle = i <= s.hops ? "#4ff5a5" : "#25965a";
      ctx.beginPath();
      ctx.ellipse(lx, ly, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Frog!
    if (s.frogHop > 0) s.frogHop = Math.max(0, s.frogHop - 0.06);
    const targetX = 60 + s.hops * 52;
    s.frogX += (targetX - s.frogX) * 0.2;
    const fy = 158 - Math.sin(s.frogHop * Math.PI) * 44;

    ctx.fillStyle = "#62ff87";
    ctx.beginPath();
    ctx.arc(s.frogX, fy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(s.frogX - 9, fy - 14, 7, 7);
    ctx.fillRect(s.frogX + 3, fy - 14, 7, 7);
    ctx.fillStyle = "#11162c";
    ctx.fillRect(s.frogX - 7, fy - 12, 3, 3);
    ctx.fillRect(s.frogX + 5, fy - 12, 3, 3);

    this.drawParticles(ctx);
  }

  // --------------------------------------------------------------------------
  // SHARED CELEBRATION, CONFETTI & LOOP
  // --------------------------------------------------------------------------
  showRoundComplete(kind, packLabel, msg, onReplay) {
    this.root.innerHTML = `
      <div class="edu-complete">
        <div class="complete-stars">★ ★ ★</div>
        <h2>AWESOME JOB, ${this.profile.name.toUpperCase()}!</h2>
        <p>${msg}</p>
        <div class="complete-badge">★ ${packLabel} MASTERED! (+10 Stars)</div>
        <div class="complete-btns">
          <button class="choice-btn" id="replayBtn">Play Again</button>
          <button class="choice-btn lily" id="backPacksBtn">Pick Next Skill</button>
        </div>
      </div>
    `;
    this.root.querySelector("#replayBtn").addEventListener("click", onReplay);
    this.root.querySelector("#backPacksBtn").addEventListener("click", () => this.openGame(kind));
  }

  spawnConfetti(x, y, count) {
    const colors = ["#ffde42", "#4fe8ff", "#ff72d2", "#4ff5a5", "#ff9933"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2,
        col: colors[i % colors.length],
        life: 1.0,
      });
    }
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.life -= 0.025;
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x, p.y, 5, 5);
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  startLoop(drawFn) {
    if (this.raf) cancelAnimationFrame(this.raf);
    const step = () => {
      if (!this.activeGame) return;
      this.animTime += 0.016;
      drawFn();
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}
