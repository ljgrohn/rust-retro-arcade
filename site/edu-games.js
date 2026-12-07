// ============================================================================
// Emmy, Kennedy, Mom & Dad — Adaptive Retro Learning Arcade
// Continuous ramping mastery (auto levels UP on mastery, steps DOWN on misses!)
// 1. Math Meteors  — Starts with 1..5 + 1 = ? and builds through Times Tables
// 2. Spell-a-Saurus — 136 words across 10 adaptive phonics & spelling levels
// 3. Number Hop     — Clean lily pads, adaptive skip-counting 1s through 9s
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

const STORAGE_PREFIX = "rust_retro_arcade_v2_";

export function loadProfile(id) {
  const meta = PROFILES[id] || PROFILES.emmy;
  const base = {
    id: meta.id,
    name: meta.name,
    avatar: meta.avatar,
    color: meta.color,
    stars: 0,
    mathLevel: 1,
    spellLevel: 1,
    hopLevel: 1,
    mastered: {},
  };
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + id)
      || localStorage.getItem("rust_retro_arcade_v1_" + id);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      id: meta.id,
      name: meta.name,
      avatar: parsed.avatar || meta.avatar,
      color: meta.color,
      mathLevel: Math.max(1, Math.min(MATH_LEVELS.length, parsed.mathLevel || 1)),
      spellLevel: Math.max(1, Math.min(SPELL_LEVELS.length, parsed.spellLevel || 1)),
      hopLevel: Math.max(1, Math.min(HOP_LEVELS.length, parsed.hopLevel || 1)),
      mastered: parsed.mastered || {},
    };
  } catch {
    return base;
  }
}

export function saveProfile(data) {
  try {
    localStorage.setItem(STORAGE_PREFIX + data.id, JSON.stringify(data));
  } catch {}
}

export function setProfileAvatar(profile, avatar) {
  profile.avatar = avatar;
  saveProfile(profile);
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ============================================================================
// 1. MATH METEORS — 18 Smooth Adaptive Levels (Always A + B = ?, A - B = ?, A × B = ?)
// ============================================================================
export const MATH_LEVELS = [
  {
    name: "Level 1 · Numbers 1–5 (+1)",
    gen: () => {
      const a = randInt(1, 5);
      return { prompt: `${a} + 1 = ?`, answer: a + 1, explain: `${a} + 1 = ${a + 1}` };
    },
  },
  {
    name: "Level 2 · Numbers 1–5 (+1 or +2)",
    gen: () => {
      const a = randInt(1, 5);
      const b = randInt(1, 2);
      return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
  },
  {
    name: "Level 3 · Adding 1 to 5",
    gen: () => {
      const a = randInt(1, 5);
      const b = randInt(1, 5);
      return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
  },
  {
    name: "Level 4 · Adding up to 8",
    gen: () => {
      const a = randInt(2, 8);
      const b = randInt(1, 5);
      return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
  },
  {
    name: "Level 5 · Adding up to 10",
    gen: () => {
      const a = randInt(2, 10);
      const b = randInt(1, 10);
      return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
  },
  {
    name: "Level 6 · Subtract within 5",
    gen: () => {
      const a = randInt(2, 5);
      const b = randInt(1, a);
      return { prompt: `${a} - ${b} = ?`, answer: a - b, explain: `${a} - ${b} = ${a - b}` };
    },
  },
  {
    name: "Level 7 · Subtract within 10",
    gen: () => {
      const a = randInt(4, 10);
      const b = randInt(1, a);
      return { prompt: `${a} - ${b} = ?`, answer: a - b, explain: `${a} - ${b} = ${a - b}` };
    },
  },
  {
    name: "Level 8 · Doubles & Facts to 20",
    gen: () => {
      if (Math.random() < 0.5) {
        const a = randInt(2, 10);
        return { prompt: `${a} + ${a} = ?`, answer: a * 2, explain: `${a} + ${a} = ${a * 2}` };
      }
      const a = randInt(6, 15);
      const b = randInt(2, 8);
      if (Math.random() < 0.5) {
        return { prompt: `${a} + ${b} = ?`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
      }
      return { prompt: `${a} - ${b} = ?`, answer: a - b, explain: `${a} - ${b} = ${a - b}` };
    },
  },
  ...[2, 5, 10, 3, 4, 6, 7, 8, 9].map((n, idx) => ({
    name: `Level ${9 + idx} · ${n}× Times Table`,
    gen: () => {
      const b = randInt(1, 10);
      const flip = Math.random() < 0.3;
      const prompt = flip ? `${b} × ${n} = ?` : `${n} × ${b} = ?`;
      return { prompt, answer: n * b, explain: `${n} × ${b} = ${n * b}` };
    },
  })),
  {
    name: "Level 18 · Master Times Tables (2×–10×)",
    gen: () => {
      const a = randInt(2, 10);
      const b = randInt(2, 10);
      return { prompt: `${a} × ${b} = ?`, answer: a * b, explain: `${a} × ${b} = ${a * b}` };
    },
  },
];

function makeMathChoices(correct) {
  const set = new Set([correct]);
  let guard = 0;
  while (set.size < 4 && guard < 50) {
    guard++;
    const spread = correct <= 8 ? 3 : 6;
    const delta = randInt(-spread, spread);
    const cand = correct + (delta === 0 ? 1 : delta);
    if (cand >= 0) set.add(cand);
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

// ============================================================================
// 2. SPELL-A-SAURUS — 136 Words Across 10 Smooth Adaptive Levels!
// ============================================================================
export const SPELL_LEVELS = [
  {
    name: "Level 1 · Short A Words",
    words: [
      { w: "CAT", icon: "🐱" }, { w: "HAT", icon: "🎩" }, { w: "BAT", icon: "🦇" },
      { w: "MAT", icon: "🧘" }, { w: "SAT", icon: "🪑" }, { w: "RAT", icon: "🐀" },
      { w: "MAP", icon: "🗺️" }, { w: "CAP", icon: "🧢" }, { w: "PAN", icon: "🍳" },
      { w: "FAN", icon: "🌀" }, { w: "BAG", icon: "🎒" }, { w: "JAM", icon: "🍓" },
    ],
  },
  {
    name: "Level 2 · Short E & I Words",
    words: [
      { w: "BED", icon: "🛏️" }, { w: "RED", icon: "🔴" }, { w: "PEN", icon: "🖊️" },
      { w: "HEN", icon: "🐔" }, { w: "NET", icon: "🥅" }, { w: "PET", icon: "🐶" },
      { w: "PIG", icon: "🐷" }, { w: "BIG", icon: "🐘" }, { w: "DIG", icon: "⛏️" },
      { w: "FIN", icon: "🦈" }, { w: "PIN", icon: "📌" }, { w: "SIT", icon: "🪑" },
      { w: "WIN", icon: "🏆" }, { w: "WEB", icon: "🕸️" },
    ],
  },
  {
    name: "Level 3 · Short O & U Words",
    words: [
      { w: "DOG", icon: "🐶" }, { w: "LOG", icon: "🪵" }, { w: "HOG", icon: "🐗" },
      { w: "HOT", icon: "🔥" }, { w: "POT", icon: "🍲" }, { w: "TOP", icon: "🔝" },
      { w: "MOP", icon: "🧹" }, { w: "FOX", icon: "🦊" }, { w: "BOX", icon: "📦" },
      { w: "SUN", icon: "☀️" }, { w: "RUN", icon: "🏃" }, { w: "FUN", icon: "🎉" },
      { w: "CUP", icon: "🥤" }, { w: "HUG", icon: "🤗" }, { w: "BUG", icon: "🐞" },
    ],
  },
  {
    name: "Level 4 · Sight & Everyday Words",
    words: [
      { w: "THE", icon: "⭐" }, { w: "AND", icon: "➕" }, { w: "YOU", icon: "👉" },
      { w: "SEE", icon: "👀" }, { w: "CAN", icon: "💪" }, { w: "MOM", icon: "🦋" },
      { w: "DAD", icon: "🦁" }, { w: "PLAY", icon: "🎮" }, { w: "JUMP", icon: "🦘" },
      { w: "LIKE", icon: "❤️" }, { w: "LOVE", icon: "💖" }, { w: "STAR", icon: "🌟" },
      { w: "FISH", icon: "🐟" }, { w: "GOOD", icon: "👍" },
    ],
  },
  {
    name: "Level 5 · 4-Letter Fun Words",
    words: [
      { w: "FROG", icon: "🐸" }, { w: "CRAB", icon: "🦀" }, { w: "DUCK", icon: "🦆" },
      { w: "BEAR", icon: "🐻" }, { w: "LION", icon: "🦁" }, { w: "BIRD", icon: "🐦" },
      { w: "BOAT", icon: "⛵" }, { w: "SHIP", icon: "🚢" }, { w: "DRUM", icon: "🥁" },
      { w: "FLAG", icon: "🚩" }, { w: "GIFT", icon: "🎁" }, { w: "HAND", icon: "✋" },
      { w: "MILK", icon: "🥛" }, { w: "SNOW", icon: "❄️" },
    ],
  },
  {
    name: "Level 6 · Magic Silent-E Words",
    words: [
      { w: "CAKE", icon: "🎂" }, { w: "BAKE", icon: "🧁" }, { w: "LAKE", icon: "🏞️" },
      { w: "BIKE", icon: "🚲" }, { w: "KITE", icon: "🪁" }, { w: "HOME", icon: "🏠" },
      { w: "BONE", icon: "🦴" }, { w: "TIME", icon: "⏰" }, { w: "LINE", icon: "📏" },
      { w: "SMILE", icon: "😊" }, { w: "BRAVE", icon: "🛡️" }, { w: "FLAME", icon: "🔥" },
      { w: "WHALE", icon: "🐋" }, { w: "SNAKE", icon: "🐍" },
    ],
  },
  {
    name: "Level 7 · Vowel Teams (EE/EA/OO)",
    words: [
      { w: "TREE", icon: "🌳" }, { w: "BEE", icon: "🐝" }, { w: "FREE", icon: "🕊️" },
      { w: "GREEN", icon: "💚" }, { w: "SLEEP", icon: "😴" }, { w: "SWEET", icon: "🍬" },
      { w: "MOON", icon: "🌙" }, { w: "BOOK", icon: "📖" }, { w: "COOK", icon: "👨‍🍳" },
      { w: "FOOT", icon: "🦶" }, { w: "BEACH", icon: "🏖️" }, { w: "PEACH", icon: "🍑" },
      { w: "DREAM", icon: "💭" }, { w: "TEAM", icon: "🤝" },
    ],
  },
  {
    name: "Level 8 · Animals & Nature",
    words: [
      { w: "TIGER", icon: "🐯" }, { w: "PANDA", icon: "🐼" }, { w: "ZEBRA", icon: "🦓" },
      { w: "HORSE", icon: "🐴" }, { w: "SHARK", icon: "🦈" }, { w: "EAGLE", icon: "🦅" },
      { w: "RIVER", icon: "🏞️" }, { w: "CLOUD", icon: "☁️" }, { w: "EARTH", icon: "🌍" },
      { w: "PLANT", icon: "🪴" }, { w: "OCEAN", icon: "🌊" }, { w: "GRASS", icon: "🌿" },
      { w: "APPLE", icon: "🍎" }, { w: "WATER", icon: "💧" },
    ],
  },
  {
    name: "Level 9 · Space & Adventure",
    words: [
      { w: "FRIEND", icon: "🤝" }, { w: "SCHOOL", icon: "🏫" }, { w: "PLANET", icon: "🪐" },
      { w: "ROCKET", icon: "🚀" }, { w: "DRAGON", icon: "🐉" }, { w: "CASTLE", icon: "🏰" },
      { w: "WONDER", icon: "✨" }, { w: "BRIGHT", icon: "🌟" }, { w: "GALAXY", icon: "🌌" },
      { w: "GARDEN", icon: "🌻" }, { w: "ISLAND", icon: "🏝️" }, { w: "JUNGLE", icon: "🌴" },
      { w: "MONKEY", icon: "🐒" }, { w: "TURTLE", icon: "🐢" },
    ],
  },
  {
    name: "Level 10 · Master Speller",
    words: [
      { w: "UNICORN", icon: "🦄" }, { w: "RAINBOW", icon: "🌈" }, { w: "DOLPHIN", icon: "🐬" },
      { w: "PENGUIN", icon: "🐧" }, { w: "VOLCANO", icon: "🌋" }, { w: "DIAMOND", icon: "💎" },
      { w: "MONSTER", icon: "👾" }, { w: "CAPTAIN", icon: "👩‍✈️" }, { w: "CRYSTAL", icon: "🔮" },
      { w: "JOURNEY", icon: "🧭" }, { w: "MYSTERY", icon: "🔍" }, { w: "SCIENCE", icon: "🔬" },
    ],
  },
];

// ============================================================================
// 3. NUMBER HOP — 11 Smooth Adaptive Skip-Counting Levels
// ============================================================================
export const HOP_LEVELS = [
  { name: "Level 1 · Count by 1s (1–5)", step: 1, minStart: 1, maxStart: 2 },
  { name: "Level 2 · Count by 1s (to 20)", step: 1, minStart: 3, maxStart: 15 },
  { name: "Level 3 · Count by 2s", step: 2, minStart: 1, maxStart: 7 },
  { name: "Level 4 · Count by 5s", step: 5, minStart: 1, maxStart: 7 },
  { name: "Level 5 · Count by 10s", step: 10, minStart: 1, maxStart: 7 },
  { name: "Level 6 · Skip by 3s", step: 3, minStart: 1, maxStart: 7 },
  { name: "Level 7 · Skip by 4s", step: 4, minStart: 1, maxStart: 7 },
  { name: "Level 8 · Skip by 6s", step: 6, minStart: 1, maxStart: 7 },
  { name: "Level 9 · Skip by 7s", step: 7, minStart: 1, maxStart: 7 },
  { name: "Level 10 · Skip by 8s", step: 8, minStart: 1, maxStart: 7 },
  { name: "Level 11 · Skip by 9s", step: 9, minStart: 1, maxStart: 7 },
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
// ADAPTIVE EDUCATIONAL ARCADE CONTROLLER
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
    if (which === "math") this.startMathGame();
    if (which === "spell") this.startSpellGame();
    if (which === "hop") this.startHopGame();
  }

  handleKeyDown(e) {
    if (!this.activeGame) return false;

    if (this.activeGame === "math" && this.mathState && !this.mathState.locked) {
      const s = this.mathState;
      if (e.key >= "0" && e.key <= "9") {
        if (s.current && s.current.answer < 10) {
          s.typed = e.key;
          this.updateMathTyped();
          this.submitMathAnswer(Number(e.key));
        } else if (s.typed.length < 3) {
          s.typed += e.key;
          this.updateMathTyped();
        }
        return true;
      }
      if (e.key === "Backspace") {
        s.typed = s.typed.slice(0, -1);
        this.updateMathTyped();
        return true;
      }
      if (e.key === "Enter" && s.typed.length > 0) {
        this.submitMathAnswer(Number(s.typed));
        return true;
      }
    }

    if (this.activeGame === "spell" && this.spellState) {
      if (/^[a-zA-Z]$/.test(e.key)) {
        this.submitSpellLetter(e.key.toUpperCase());
        return true;
      }
      if (e.key === " ") {
        e.preventDefault();
        if (this.spellState.current) speakWord(this.spellState.current.w);
        return true;
      }
    }

    if (this.activeGame === "hop" && this.hopState && !this.hopState.locked) {
      const s = this.hopState;
      if (e.key >= "0" && e.key <= "9") {
        if (s.nextVal < 10) {
          s.typed = e.key;
          this.updateHopTyped();
          this.submitHopAnswer(Number(e.key));
        } else if (s.typed.length < 3) {
          s.typed += e.key;
          this.updateHopTyped();
        }
        return true;
      }
      if (e.key === "Backspace") {
        s.typed = s.typed.slice(0, -1);
        this.updateHopTyped();
        return true;
      }
      if (e.key === "Enter" && s.typed.length > 0) {
        this.submitHopAnswer(Number(s.typed));
        return true;
      }
    }

    return false;
  }

  // --------------------------------------------------------------------------
  // GAME 1: MATH METEORS (Wide Varied Space Scene + Auto Adaptive Levels!)
  // --------------------------------------------------------------------------
  startMathGame() {
    const lvl = this.profile?.mathLevel || 1;
    const goal = 8;
    // Generate varied parallax stars & background planets
    const stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * 760,
      y: Math.random() * 360,
      r: Math.random() < 0.25 ? 2.5 : 1.4,
      spd: 6 + Math.random() * 24,
      col: ["#ffffff", "#a8c7ff", "#ffe999", "#ffb8eb"][randInt(0, 3)],
    }));

    this.mathState = {
      level: lvl,
      goal,
      progress: 0,
      streak: 0,
      wrongStreak: 0,
      retryQueue: [],
      current: null,
      choices: [],
      typed: "",
      // Dynamic varied meteor position, velocity, style!
      meteorX: 380,
      meteorY: 60,
      meteorVx: 0.4,
      meteorStyle: 0,
      meteorAngle: 0,
      // Rocket smoothly flies to track the meteor!
      rocketX: 380,
      laserFlash: 0,
      laserTargetX: 380,
      laserTargetY: 120,
      shockwave: 0,
      shockX: 380,
      shockY: 120,
      shootingStar: { x: -40, y: 40, vx: 7, vy: 2.2, active: false },
      stars,
      locked: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="lvl-controls">
            <button class="lvl-nudge" id="mathLvlDown" title="Easier level">−</button>
            <div class="edu-pack-name" id="mathLvlName">☄️ ${MATH_LEVELS[lvl - 1].name}</div>
            <button class="lvl-nudge" id="mathLvlUp" title="Harder level">+</button>
          </div>
          <div class="edu-progress" id="mathProg">0 / ${goal} ★</div>
        </div>
        <canvas id="eduCanvas" width="760" height="360"></canvas>
        <div class="edu-feedback" id="mathFeedback">Press the answer number on your keyboard!</div>
        <div class="math-typed-row">
          <span class="typed-box" id="mathTyped">?</span>
          <span class="enter-hint" id="mathEnterHint"></span>
        </div>
        <div class="mobile-numpad" id="mathNumpad"></div>
      </div>
    `;

    this.root.querySelector("#mathLvlDown").addEventListener("click", () => this.nudgeMathLevel(-1));
    this.root.querySelector("#mathLvlUp").addEventListener("click", () => this.nudgeMathLevel(1));
    this.mountNumpad("#mathNumpad", (k) => this.handleKeyDown({ key: k, preventDefault() {} }));

    this.nextMathQuestion();
    this.startLoop(() => this.drawMathCanvas());
  }

  nudgeMathLevel(delta) {
    const s = this.mathState;
    if (!s) return;
    const next = Math.max(1, Math.min(MATH_LEVELS.length, s.level + delta));
    if (next === s.level) return;
    s.level = next;
    s.progress = 0;
    s.wrongStreak = 0;
    s.retryQueue = [];
    this.profile.mathLevel = next;
    saveProfile(this.profile);
    this.updateMathHeader();
    this.nextMathQuestion();
  }

  updateMathHeader() {
    const s = this.mathState;
    if (!s) return;
    const nm = this.root.querySelector("#mathLvlName");
    const pr = this.root.querySelector("#mathProg");
    if (nm) nm.textContent = `☄️ ${MATH_LEVELS[s.level - 1].name}`;
    if (pr) pr.textContent = `${s.progress} / ${s.goal} ★`;
  }

  nextMathQuestion() {
    const s = this.mathState;
    if (!s) return;
    s.locked = false;

    const lvlDef = MATH_LEVELS[s.level - 1];
    if (s.retryQueue.length > 0 && Math.random() < 0.65) {
      s.current = s.retryQueue.shift();
    } else {
      s.current = lvlDef.gen();
    }
    s.typed = "";

    // Varied meteor spawn across the wide starry sky!
    s.meteorX = randInt(130, 630);
    s.meteorY = randInt(56, 86);
    s.meteorVx = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.45);
    s.meteorStyle = randInt(0, 3); // 0: Fiery Rock, 1: Ice Crystal, 2: Cosmic Nebula, 3: Golden Star

    this.updateMathHeader();
    this.updateMathTyped();

    const eh = this.root.querySelector("#mathEnterHint");
    if (eh) {
      eh.textContent = s.current.answer < 10 ? "Press 0–9" : "Type number + ENTER";
    }
  }

  updateMathTyped() {
    const el = this.root.querySelector("#mathTyped");
    if (el && this.mathState) el.textContent = this.mathState.typed || "?";
  }

  submitMathAnswer(val) {
    const s = this.mathState;
    if (!s || s.locked) return;
    const fb = this.root.querySelector("#mathFeedback");

    if (val === s.current.answer) {
      s.locked = true;
      s.progress += 1;
      s.streak += 1;
      s.wrongStreak = 0;
      s.laserFlash = 0.32;
      s.laserTargetX = s.meteorX;
      s.laserTargetY = s.meteorY;
      s.shockwave = 1.0;
      s.shockX = s.meteorX;
      s.shockY = s.meteorY;

      this.spawnConfetti(s.meteorX, s.meteorY, 26);
      this.profile.stars += 1;

      if (s.progress >= s.goal) {
        this.playSfx(7);
        this.profile.stars += 5;
        if (s.level < MATH_LEVELS.length) {
          s.level += 1;
          this.profile.mathLevel = s.level;
          s.progress = 0;
          s.retryQueue = [];
          this.spawnConfetti(380, 160, 42);
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = `🎉 LEVEL UP! Welcome to ${MATH_LEVELS[s.level - 1].name}! (+5 Bonus ★)`;
          }
        } else {
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = `🏆 MASTER ROUND COMPLETE! (+5 Bonus ★)`;
          }
        }
        saveProfile(this.profile);
        this.onProfileUpdated();
        setTimeout(() => { if (this.mathState === s) this.nextMathQuestion(); }, 1350);
      } else {
        this.playSfx(s.streak >= 3 ? 12 : 4);
        saveProfile(this.profile);
        this.onProfileUpdated();
        if (fb) {
          fb.style.color = "#4ff5a5";
          fb.textContent = s.streak >= 3
            ? `🔥 SUPER! ${s.current.explain} (Streak ${s.streak}!)`
            : `★ YES! ${s.current.explain}!`;
        }
        setTimeout(() => { if (this.mathState === s) this.nextMathQuestion(); }, 420);
      }
    } else {
      s.locked = true;
      s.streak = 0;
      s.wrongStreak += 1;
      s.typed = "";
      this.updateMathTyped();
      s.retryQueue.push(s.current);
      this.playSfx(6);

      // Adaptive step-down if 3 misses in a row!
      if (s.wrongStreak >= 3 && s.level > 1) {
        s.level -= 1;
        s.progress = 0;
        s.wrongStreak = 0;
        s.retryQueue = [];
        this.profile.mathLevel = s.level;
        saveProfile(this.profile);
        this.updateMathHeader();
        if (fb) {
          fb.style.color = "#4fe8ff";
          fb.textContent = `${s.current.explain} · Let's warm up on ${MATH_LEVELS[s.level - 1].name} — you've got this!`;
        }
        setTimeout(() => { if (this.mathState === s) this.nextMathQuestion(); }, 1800);
      } else {
        if (fb) {
          fb.style.color = "#ffde42";
          fb.textContent = `Good try! ${s.current.explain} — we'll try that one again soon!`;
        }
        setTimeout(() => { if (this.mathState === s) this.nextMathQuestion(); }, 1450);
      }
    }
  }

  drawMathCanvas() {
    const canvas = this.root.querySelector("#eduCanvas");
    const s = this.mathState;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    // Varied scenic space sky per level tier!
    const palettes = [
      ["#080d26", "#162052"], // Deep Cosmos
      ["#150a2e", "#2d1452"], // Purple Nebula
      ["#071c2c", "#103a4f"], // Aurora Teal
      ["#1f0e1e", "#3d1b36"], // Sunset Galaxy
    ];
    const pal = palettes[(s.level - 1) % palettes.length];
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal[0]);
    bg.addColorStop(1, pal[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft glowing background nebula clouds
    ctx.fillStyle = "rgba(110, 80, 255, 0.12)";
    ctx.beginPath();
    ctx.arc(160 + Math.sin(this.animTime * 0.4) * 30, 110, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(45, 220, 255, 0.09)";
    ctx.beginPath();
    ctx.arc(600 + Math.cos(this.animTime * 0.35) * 30, 160, 125, 0, Math.PI * 2);
    ctx.fill();

    // Background Ringed Planet (Saturn!) & Moon for rich visual variety
    ctx.fillStyle = "rgba(255, 195, 95, 0.32)";
    ctx.beginPath();
    ctx.arc(645, 78, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 225, 150, 0.42)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(645, 78, 52, 11, -0.25, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(180, 215, 255, 0.25)";
    ctx.beginPath();
    ctx.arc(95, 90, 18, 0, Math.PI * 2);
    ctx.fill();

    // Multi-layer twinkling starfield
    for (const st of s.stars) {
      st.y += st.spd * 0.016;
      if (st.y > H) { st.y = 0; st.x = Math.random() * W; }
      ctx.fillStyle = st.col;
      ctx.fillRect(st.x, st.y, st.r, st.r);
    }

    // Occasional shooting star!
    if (!s.shootingStar.active && Math.random() < 0.008) {
      s.shootingStar = { x: randInt(0, 300), y: randInt(20, 120), vx: 8.5, vy: 2.8, active: true };
    }
    if (s.shootingStar.active) {
      const ss = s.shootingStar;
      ss.x += ss.vx;
      ss.y += ss.vy;
      ctx.strokeStyle = "rgba(255, 245, 190, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(ss.x - ss.vx * 4, ss.y - ss.vy * 4);
      ctx.stroke();
      if (ss.x > W + 40 || ss.y > H + 40) ss.active = false;
    }

    // Gentle varied meteor drift across sky
    if (!s.locked) {
      s.meteorX += s.meteorVx;
      if (s.meteorX < 105 || s.meteorX > W - 105) s.meteorVx = -s.meteorVx;
      s.meteorY = Math.min(220, s.meteorY + 0.14);
      s.meteorAngle += 0.012;
    }

    // Rocket smoothly tracks beneath meteor
    s.rocketX += (s.meteorX - s.rocketX) * 0.06;

    // Expanding shockwave ring on blast
    if (s.shockwave > 0) {
      s.shockwave = Math.max(0, s.shockwave - 0.045);
      const r = (1 - s.shockwave) * 110 + 20;
      ctx.strokeStyle = `rgba(255, 222, 66, ${s.shockwave})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.shockX, s.shockY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Angled Rainbow Laser from Rocket to Meteor!
    if (s.laserFlash > 0) {
      s.laserFlash -= 0.016;
      ctx.strokeStyle = "#4ff5a5";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(s.rocketX, H - 54);
      ctx.lineTo(s.laserTargetX, s.laserTargetY);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Draw Varied Math Meteor
    if (s.current && !s.locked) {
      const mx = s.meteorX, my = s.meteorY;
      const styles = [
        { outer: "#ff7d3b", inner: "#2c1a47", ring: "#ffde42" }, // Fiery Comet
        { outer: "#38d9ff", inner: "#13294b", ring: "#aef4ff" }, // Ice Asteroid
        { outer: "#d45bff", inner: "#261242", ring: "#ff9ce8" }, // Cosmic Crystal
        { outer: "#ffcf33", inner: "#30200d", ring: "#fff1a8" }, // Golden Star
      ];
      const st = styles[s.meteorStyle % styles.length];

      // Comet tail behind meteor
      ctx.fillStyle = st.outer + "33";
      ctx.beginPath();
      ctx.ellipse(mx - s.meteorVx * 25, my - 22, 34, 52, -s.meteorVx * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Main glowing meteor body
      ctx.fillStyle = st.outer;
      ctx.beginPath();
      ctx.arc(mx, my, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.inner;
      ctx.beginPath();
      ctx.arc(mx, my, 47, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = st.ring;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#ffde42";
      ctx.font = "bold 30px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.current.prompt, mx, my + 2);
    }

    // Player's Rocket Ship (colored to their profile!)
    const rx = s.rocketX, ry = H - 36;
    const col = this.profile?.color || "#4fe8ff";
    // Wings
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(rx - 28, ry + 12);
    ctx.lineTo(rx - 10, ry - 10);
    ctx.lineTo(rx + 10, ry - 10);
    ctx.lineTo(rx + 28, ry + 12);
    ctx.closePath();
    ctx.fill();
    // Hull
    ctx.fillStyle = "#eef4ff";
    ctx.fillRect(rx - 11, ry - 26, 22, 34);
    ctx.beginPath();
    ctx.moveTo(rx - 11, ry - 26);
    ctx.lineTo(rx, ry - 40);
    ctx.lineTo(rx + 11, ry - 26);
    ctx.closePath();
    ctx.fill();
    // Cockpit window with player's avatar!
    ctx.fillStyle = "#192d6b";
    ctx.beginPath();
    ctx.arc(rx, ry - 11, 8, 0, Math.PI * 2);
    ctx.fill();
    // Animated flame
    const fl = 10 + Math.sin(this.animTime * 24) * 5;
    ctx.fillStyle = "#ff7722";
    ctx.fillRect(rx - 7, ry + 8, 14, fl);
    ctx.fillStyle = "#ffde42";
    ctx.fillRect(rx - 3, ry + 8, 6, fl * 0.7);

    this.drawParticles(ctx);
  }

  // --------------------------------------------------------------------------
  // GAME 2: SPELL-A-SAURUS (136 Words · Auto Adaptive Levels!)
  // --------------------------------------------------------------------------
  startSpellGame() {
    const lvl = this.profile?.spellLevel || 1;
    this.spellState = {
      level: lvl,
      goal: 6,
      progress: 0,
      wrongStreak: 0,
      recentWords: [],
      current: null,
      letterIdx: 0,
      tiles: [],
      dinoHop: 0,
      locked: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="lvl-controls">
            <button class="lvl-nudge" id="spellLvlDown" title="Easier level">−</button>
            <div class="edu-pack-name" id="spellLvlName">🦕 ${SPELL_LEVELS[lvl - 1].name}</div>
            <button class="lvl-nudge" id="spellLvlUp" title="Harder level">+</button>
          </div>
          <div class="edu-progress" id="spellProg">0 / 6 ★</div>
        </div>
        <canvas id="eduCanvas" width="760" height="250"></canvas>
        <div class="spell-actions">
          <button class="speak-btn" id="hearBtn">🔊 Hear Word</button>
          <button class="hint-btn" id="hintBtn">💡 Hint</button>
        </div>
        <div class="spell-slots" id="spellSlots"></div>
        <div class="letter-tiles" id="letterTiles"></div>
        <div class="edu-feedback" id="spellFeedback">Tap the letters (or type on keyboard) to spell the word!</div>
      </div>
    `;

    this.root.querySelector("#spellLvlDown").addEventListener("click", () => this.nudgeSpellLevel(-1));
    this.root.querySelector("#spellLvlUp").addEventListener("click", () => this.nudgeSpellLevel(1));
    this.root.querySelector("#hearBtn").addEventListener("click", () => {
      if (this.spellState?.current) speakWord(this.spellState.current.w);
    });
    this.root.querySelector("#hintBtn").addEventListener("click", () => {
      if (this.spellState?.current && !this.spellState.locked) {
        const nextChar = this.spellState.current.w[this.spellState.letterIdx];
        this.submitSpellLetter(nextChar, -1, true);
      }
    });

    this.nextSpellWord();
    this.startLoop(() => this.drawSpellCanvas());
  }

  nudgeSpellLevel(delta) {
    const s = this.spellState;
    if (!s) return;
    const next = Math.max(1, Math.min(SPELL_LEVELS.length, s.level + delta));
    if (next === s.level) return;
    s.level = next;
    s.progress = 0;
    s.wrongStreak = 0;
    s.recentWords = [];
    this.profile.spellLevel = next;
    saveProfile(this.profile);
    this.nextSpellWord();
  }

  nextSpellWord() {
    const s = this.spellState;
    if (!s) return;
    s.locked = false;

    const pool = SPELL_LEVELS[s.level - 1].words;
    let avail = pool.filter((item) => !s.recentWords.includes(item.w));
    if (avail.length === 0) {
      s.recentWords = [];
      avail = pool;
    }
    s.current = avail[randInt(0, avail.length - 1)];
    s.recentWords.push(s.current.w);
    s.letterIdx = 0;

    // Shuffled letter tiles (word letters + 2 friendly distractors)
    const letters = s.current.w.split("");
    const extras = "AEIOURSTLNMPB";
    for (let i = 0; i < 2; i++) letters.push(extras[randInt(0, extras.length - 1)]);
    s.tiles = letters.sort(() => Math.random() - 0.5).map((ch, idx) => ({ ch, idx, used: false }));

    const nm = this.root.querySelector("#spellLvlName");
    const pr = this.root.querySelector("#spellProg");
    if (nm) nm.textContent = `🦕 ${SPELL_LEVELS[s.level - 1].name}`;
    if (pr) pr.textContent = `${s.progress} / ${s.goal} ★`;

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
        .map((ch, i) => `<div class="spell-slot ${i < s.letterIdx ? "filled" : ""}">${i < s.letterIdx ? ch : "_"}</div>`)
        .join("");
    }
    const tilesEl = this.root.querySelector("#letterTiles");
    if (tilesEl) {
      tilesEl.innerHTML = s.tiles
        .map((t) => `<button class="letter-btn ${t.used ? "used" : ""}" data-idx="${t.idx}" ${t.used ? "disabled" : ""}>${t.ch}</button>`)
        .join("");
      tilesEl.querySelectorAll(".letter-btn").forEach((b) => {
        b.addEventListener("click", () => this.submitSpellLetter(b.textContent, Number(b.dataset.idx), false));
      });
    }
  }

  submitSpellLetter(ch, tileIdx = -1, fromHint = false) {
    const s = this.spellState;
    if (!s || !s.current || s.locked) return;
    const expected = s.current.w[s.letterIdx];
    const fb = this.root.querySelector("#spellFeedback");

    if (ch === expected) {
      const tile =
        tileIdx >= 0
          ? s.tiles.find((t) => t.idx === tileIdx && !t.used)
          : s.tiles.find((t) => t.ch === ch && !t.used);
      if (tile) tile.used = true;

      s.letterIdx += 1;
      s.dinoHop = 1.0;
      if (!fromHint) s.wrongStreak = 0;
      this.playSfx(4);
      this.renderSpellUI();

      if (s.letterIdx >= s.current.w.length) {
        s.locked = true;
        s.progress += 1;
        this.profile.stars += 2;
        this.spawnConfetti(380, 120, 28);

        if (s.progress >= s.goal) {
          this.playSfx(7);
          this.profile.stars += 5;
          if (s.level < SPELL_LEVELS.length) {
            s.level += 1;
            this.profile.spellLevel = s.level;
            s.progress = 0;
            s.recentWords = [];
            if (fb) {
              fb.style.color = "#ffde42";
              fb.textContent = `🎉 LEVEL UP! Welcome to ${SPELL_LEVELS[s.level - 1].name}! (+5 Bonus ★)`;
            }
          } else {
            s.progress = 0;
            if (fb) {
              fb.style.color = "#ffde42";
              fb.textContent = `🏆 MASTER SPELLER! (+5 Bonus ★)`;
            }
          }
          saveProfile(this.profile);
          this.onProfileUpdated();
          setTimeout(() => { if (this.spellState === s) this.nextSpellWord(); }, 1400);
        } else {
          this.playSfx(12);
          saveProfile(this.profile);
          this.onProfileUpdated();
          if (fb) {
            fb.style.color = "#4ff5a5";
            fb.textContent = `★ AWESOME! ${s.current.icon} ${s.current.w}!`;
          }
          setTimeout(() => { if (this.spellState === s) this.nextSpellWord(); }, 950);
        }
      } else if (fb) {
        fb.style.color = "#4fe8ff";
        fb.textContent = "Nice letter! Keep going!";
      }
    } else {
      s.wrongStreak += 1;
      this.playSfx(6);
      if (s.wrongStreak >= 4 && s.level > 1) {
        s.locked = true;
        s.level -= 1;
        s.progress = 0;
        s.wrongStreak = 0;
        s.recentWords = [];
        this.profile.spellLevel = s.level;
        saveProfile(this.profile);
        if (fb) {
          fb.style.color = "#4fe8ff";
          fb.textContent = `Let's practice ${SPELL_LEVELS[s.level - 1].name} — you've got this!`;
        }
        setTimeout(() => { if (this.spellState === s) this.nextSpellWord(); }, 1500);
      } else if (fb) {
        fb.style.color = "#ffde42";
        fb.textContent = `Almost! Tap 🔊 Hear Word again or 💡 Hint!`;
      }
    }
  }

  drawSpellCanvas() {
    const canvas = this.root.querySelector("#eduCanvas");
    const s = this.spellState;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#4ea8ff");
    g.addColorStop(0.75, "#bfe8ff");
    g.addColorStop(1, "#52d97a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Drifting clouds
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 220 + this.animTime * 14) % (W + 100)) - 50;
      const cy = 32 + (i % 2) * 34;
      ctx.fillRect(cx, cy, 56, 16);
      ctx.fillRect(cx + 12, cy - 10, 32, 12);
    }

    ctx.fillStyle = "#44c76a";
    ctx.fillRect(0, H - 42, W, 42);

    if (s.current) {
      ctx.fillStyle = "rgba(17, 22, 44, 0.88)";
      ctx.fillRect(W / 2 - 64, 24, 128, 98);
      ctx.strokeStyle = "#ffde42";
      ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - 64, 24, 128, 98);
      ctx.font = "60px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.current.icon, W / 2, 74);
    }

    if (s.dinoHop > 0) s.dinoHop = Math.max(0, s.dinoHop - 0.06);
    const hopY = Math.sin(s.dinoHop * Math.PI) * 36;
    const dx = 120 + (s.progress / Math.max(1, s.goal)) * 480;
    const dy = H - 64 - hopY;

    ctx.fillStyle = "#2ed573";
    ctx.fillRect(dx - 22, dy, 38, 28);
    ctx.fillRect(dx + 6, dy - 22, 26, 24);
    ctx.fillRect(dx - 34, dy + 10, 14, 10);
    ctx.fillStyle = "#ffde42";
    ctx.fillRect(dx - 14, dy - 6, 8, 6);
    ctx.fillRect(dx - 2, dy - 6, 8, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(dx + 18, dy - 16, 6, 6);
    ctx.fillStyle = "#11162c";
    ctx.fillRect(dx + 21, dy - 14, 3, 3);

    this.drawParticles(ctx);
  }

  // --------------------------------------------------------------------------
  // GAME 3: NUMBER HOP (Direct Keyboard Entry — Instant 0–9, Enter for 10+!)
  // --------------------------------------------------------------------------
  startHopGame() {
    const lvl = this.profile?.hopLevel || 1;
    this.hopState = {
      level: lvl,
      goal: 8,
      progress: 0,
      wrongStreak: 0,
      seq: [],
      nextVal: 4,
      typed: "",
      frogX: 80,
      frogHop: 0,
      locked: false,
    };

    this.root.innerHTML = `
      <div class="edu-stage">
        <div class="edu-topbar">
          <div class="lvl-controls">
            <button class="lvl-nudge" id="hopLvlDown" title="Easier level">−</button>
            <div class="edu-pack-name" id="hopLvlName">🐸 ${HOP_LEVELS[lvl - 1].name}</div>
            <button class="lvl-nudge" id="hopLvlUp" title="Harder level">+</button>
          </div>
          <div class="edu-progress" id="hopProg">0 / 8 ★</div>
        </div>
        <canvas id="eduCanvas" width="760" height="270"></canvas>
        <div class="edu-feedback" id="hopFeedback">Press the next number on your keyboard!</div>
        <div class="math-typed-row">
          <span class="typed-box" id="hopTyped">?</span>
          <span class="enter-hint" id="hopEnterHint"></span>
        </div>
        <div class="mobile-numpad" id="hopNumpad"></div>
      </div>
    `;

    this.root.querySelector("#hopLvlDown").addEventListener("click", () => this.nudgeHopLevel(-1));
    this.root.querySelector("#hopLvlUp").addEventListener("click", () => this.nudgeHopLevel(1));
    this.mountNumpad("#hopNumpad", (k) => this.handleKeyDown({ key: k, preventDefault() {} }));

    this.nextHopQuestion();
    this.startLoop(() => this.drawHopCanvas());
  }

  updateHopTyped() {
    const el = this.root.querySelector("#hopTyped");
    if (el && this.hopState) el.textContent = this.hopState.typed || "?";
  }

  nudgeHopLevel(delta) {
    const s = this.hopState;
    if (!s) return;
    const next = Math.max(1, Math.min(HOP_LEVELS.length, s.level + delta));
    if (next === s.level) return;
    s.level = next;
    s.progress = 0;
    s.wrongStreak = 0;
    this.profile.hopLevel = next;
    saveProfile(this.profile);
    this.nextHopQuestion();
  }

  nextHopQuestion() {
    const s = this.hopState;
    if (!s) return;
    s.locked = false;

    const def = HOP_LEVELS[s.level - 1];
    const step = def.step;
    const startMult = randInt(def.minStart, def.maxStart);
    s.seq = [startMult * step, (startMult + 1) * step, (startMult + 2) * step];
    s.nextVal = (startMult + 3) * step;
    s.typed = "";

    const nm = this.root.querySelector("#hopLvlName");
    const pr = this.root.querySelector("#hopProg");
    const eh = this.root.querySelector("#hopEnterHint");
    if (nm) nm.textContent = `🐸 ${def.name}`;
    if (pr) pr.textContent = `${s.progress} / ${s.goal} ★`;
    if (eh) eh.textContent = s.nextVal < 10 ? "Press 0–9" : "Type number + ENTER";
    this.updateHopTyped();
  }

  submitHopAnswer(chosen) {
    const s = this.hopState;
    if (!s || s.locked) return;
    const fb = this.root.querySelector("#hopFeedback");

    if (chosen === s.nextVal) {
      s.locked = true;
      s.progress += 1;
      s.wrongStreak = 0;
      s.frogHop = 1.0;
      this.profile.stars += 1;
      this.spawnConfetti(80 + s.progress * 74, 175, 20);

      if (s.progress >= s.goal) {
        this.playSfx(7);
        this.profile.stars += 5;
        if (s.level < HOP_LEVELS.length) {
          s.level += 1;
          this.profile.hopLevel = s.level;
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = `🎉 LEVEL UP! Welcome to ${HOP_LEVELS[s.level - 1].name}! (+5 Bonus ★)`;
          }
        } else {
          s.progress = 0;
          if (fb) {
            fb.style.color = "#ffde42";
            fb.textContent = `🏆 POND MASTER! (+5 Bonus ★)`;
          }
        }
        saveProfile(this.profile);
        this.onProfileUpdated();
        setTimeout(() => { if (this.hopState === s) this.nextHopQuestion(); }, 1350);
      } else {
        this.playSfx(1);
        saveProfile(this.profile);
        this.onProfileUpdated();
        if (fb) {
          fb.style.color = "#4ff5a5";
          fb.textContent = `🐸 RIBBIT! ${s.seq.join(", ")}, ${s.nextVal}!`;
        }
        setTimeout(() => { if (this.hopState === s) this.nextHopQuestion(); }, 380);
      }
    } else {
      s.wrongStreak += 1;
      s.typed = "";
      this.updateHopTyped();
      this.playSfx(6);
      const step = HOP_LEVELS[s.level - 1].step;
      if (s.wrongStreak >= 3 && s.level > 1) {
        s.locked = true;
        s.level -= 1;
        s.progress = 0;
        s.wrongStreak = 0;
        this.profile.hopLevel = s.level;
        saveProfile(this.profile);
        if (fb) {
          fb.style.color = "#4fe8ff";
          fb.textContent = `After ${s.seq[2]} comes ${s.nextVal}! Let's practice ${HOP_LEVELS[s.level - 1].name}!`;
        }
        setTimeout(() => { if (this.hopState === s) this.nextHopQuestion(); }, 1700);
      } else if (fb) {
        fb.style.color = "#ffde42";
        fb.textContent = `Splash! Count by ${step}s: after ${s.seq[2]} comes ${s.nextVal}!`;
      }
    }
  }

  drawHopCanvas() {
    const canvas = this.root.querySelector("#eduCanvas");
    const s = this.hopState;
    if (!canvas || !s) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#153f7a");
    g.addColorStop(1, "#1e81b0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle water sparkles
    ctx.fillStyle = "rgba(180, 240, 255, 0.25)";
    for (let i = 0; i < 12; i++) {
      const wx = (i * 71 + this.animTime * 16) % W;
      const wy = 115 + (i % 4) * 36;
      ctx.fillRect(wx, wy, 18, 2);
    }

    // Sequence banner
    ctx.fillStyle = "rgba(15, 22, 48, 0.88)";
    ctx.fillRect(90, 22, W - 180, 62);
    ctx.strokeStyle = "#4ff5a5";
    ctx.lineWidth = 3;
    ctx.strokeRect(90, 22, W - 180, 62);
    ctx.fillStyle = "#ffde42";
    ctx.font = "bold 32px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${s.seq.join("  ,  ")}  ,  ?`, W / 2, 54);

    // Lily pads across the pond
    for (let i = 0; i <= s.goal; i++) {
      const lx = 80 + i * 74;
      const ly = 198 + Math.sin(this.animTime * 2 + i) * 3;
      ctx.fillStyle = i <= s.progress ? "#4ff5a5" : "#25965a";
      ctx.beginPath();
      ctx.ellipse(lx, ly, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Frog!
    if (s.frogHop > 0) s.frogHop = Math.max(0, s.frogHop - 0.06);
    const targetX = 80 + s.progress * 74;
    s.frogX += (targetX - s.frogX) * 0.2;
    const fy = 178 - Math.sin(s.frogHop * Math.PI) * 50;

    ctx.fillStyle = "#62ff87";
    ctx.beginPath();
    ctx.arc(s.frogX, fy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(s.frogX - 10, fy - 16, 8, 8);
    ctx.fillRect(s.frogX + 3, fy - 16, 8, 8);
    ctx.fillStyle = "#11162c";
    ctx.fillRect(s.frogX - 8, fy - 14, 4, 4);
    ctx.fillRect(s.frogX + 5, fy - 14, 4, 4);

    this.drawParticles(ctx);
  }

  // --------------------------------------------------------------------------
  // MOBILE TOUCH NUMBER PAD (0–9, Backspace, Enter)
  // --------------------------------------------------------------------------
  mountNumpad(selector, onKey) {
    const el = this.root.querySelector(selector);
    if (!el) return;
    const keys = [
      ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"],
      ["6", "6"], ["7", "7"], ["8", "8"], ["9", "9"], ["0", "0"],
      ["⌫", "Backspace"], ["GO ↵", "Enter"],
    ];
    el.innerHTML = keys
      .map(([label, val]) => `<button class="num-btn ${val === "Enter" ? "num-go" : ""}" data-k="${val}">${label}</button>`)
      .join("");
    el.querySelectorAll(".num-btn").forEach((btn) => {
      btn.addEventListener("click", () => onKey(btn.dataset.k));
    });
  }

  // --------------------------------------------------------------------------
  // PARTICLES & LOOP
  // --------------------------------------------------------------------------
  spawnConfetti(x, y, count) {
    const colors = ["#ffde42", "#4fe8ff", "#ff72d2", "#4ff5a5", "#ff9933"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2.5,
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
      p.life -= 0.024;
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
