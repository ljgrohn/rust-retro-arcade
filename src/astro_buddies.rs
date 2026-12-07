use crate::canvas::{Canvas, FB_H, FB_W, Rgb, Rng};
use crate::input::*;

const SPACE_BG: Rgb = Rgb(10, 12, 28);
const HUD_BG: Rgb = Rgb(16, 20, 44);
const WHITE: Rgb = Rgb(245, 248, 255);
const GOLD: Rgb = Rgb(255, 220, 65);
const HEART_RED: Rgb = Rgb(255, 70, 110);
const MINT: Rgb = Rgb(75, 245, 165);
const CYAN: Rgb = Rgb(50, 230, 255);
const PINK: Rgb = Rgb(255, 105, 210);
const PURPLE: Rgb = Rgb(190, 95, 255);
const ORANGE: Rgb = Rgb(255, 155, 50);

const PLAYER_Y: f32 = 212.0;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    StarEasy,
    HeroMode,
    BuddyCoop,
}

impl Mode {
    const ALL: [Mode; 3] = [Mode::StarEasy, Mode::HeroMode, Mode::BuddyCoop];
    fn label(self) -> &'static str {
        match self {
            Mode::StarEasy => "STAR MODE (1P EASY - AGE 5+)",
            Mode::HeroMode => "HERO MODE (1P NORMAL - AGE 8+)",
            Mode::BuddyCoop => "BUDDY CO-OP (2P TOGETHER!)",
        }
    }
    fn speed(self) -> f32 {
        match self {
            Mode::StarEasy => 0.72,
            Mode::BuddyCoop => 0.88,
            Mode::HeroMode => 1.0,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum State {
    Title,
    Playing,
    Paused,
    GameOver,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum EnemyKind {
    Bloop,
    Zippy,
    Chomper,
    Boss,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum PowerKind {
    Heart,
    Triple,
    Shield,
    Rainbow,
}

struct Player {
    x: f32,
    col: Rgb,
    hearts: i32,
    max_hearts: i32,
    alive: bool,
    shield: bool,
    invuln: f32,
    fire_cd: f32,
    triple_t: f32,
    rainbow_t: f32,
    blast: f32,
}

struct Enemy {
    kind: EnemyKind,
    x: f32,
    y: f32,
    home_y: f32,
    vx: f32,
    phase: f32,
    hp: i32,
    max_hp: i32,
    flash: f32,
    shoot_cd: f32,
}

struct Bullet {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    from_p: bool,
    col: Rgb,
    rainbow: bool,
    dmg: i32,
}

struct PowerUp {
    kind: PowerKind,
    x: f32,
    y: f32,
    phase: f32,
}

struct Particle {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    col: Rgb,
    life: f32,
}

struct Shockwave {
    x: f32,
    y: f32,
    r: f32,
    life: f32,
}

pub struct AstroBuddies {
    pub state: State,
    mode: Mode,
    players: Vec<Player>,
    enemies: Vec<Enemy>,
    bullets: Vec<Bullet>,
    powerups: Vec<PowerUp>,
    particles: Vec<Particle>,
    waves: Vec<Shockwave>,
    stars: Vec<(f32, f32, f32, u8)>,
    wave: u32,
    wave_delay: f32,
    score: u32,
    zapped: u32,
    time: f32,
    banner: Option<(String, String, Rgb, f32)>,
    rng: Rng,
}

impl AstroBuddies {
    pub fn new(seed: u32) -> Self {
        let mut rng = Rng::new(seed ^ 0x55AA);
        let mut stars = Vec::with_capacity(55);
        for _ in 0..55 {
            stars.push((
                rng.next_f32() * FB_W as f32,
                rng.next_f32() * FB_H as f32,
                15.0 + rng.next_f32() * 45.0,
                (90.0 + rng.next_f32() * 165.0) as u8,
            ));
        }
        Self {
            state: State::Title,
            mode: Mode::StarEasy,
            players: Vec::new(),
            enemies: Vec::new(),
            bullets: Vec::new(),
            powerups: Vec::new(),
            particles: Vec::new(),
            waves: Vec::new(),
            stars,
            wave: 0,
            wave_delay: 0.0,
            score: 0,
            zapped: 0,
            time: 0.0,
            banner: None,
            rng,
        }
    }

    fn start(&mut self) {
        self.players.clear();
        let (h, mh) = match self.mode {
            Mode::StarEasy | Mode::BuddyCoop => (5, 6),
            Mode::HeroMode => (3, 5),
        };
        let make_p = |x: f32, col: Rgb, shield: bool| Player {
            x,
            col,
            hearts: h,
            max_hearts: mh,
            alive: true,
            shield,
            invuln: 0.0,
            fire_cd: 0.0,
            triple_t: 0.0,
            rainbow_t: 0.0,
            blast: 100.0,
        };
        if self.mode == Mode::BuddyCoop {
            self.players.push(make_p(106.0, CYAN, false));
            self.players.push(make_p(214.0, PINK, false));
        } else {
            self.players.push(make_p(160.0, CYAN, self.mode == Mode::StarEasy));
        }
        self.enemies.clear();
        self.bullets.clear();
        self.powerups.clear();
        self.particles.clear();
        self.waves.clear();
        self.wave = 0;
        self.wave_delay = 0.5;
        self.score = 0;
        self.zapped = 0;
        self.state = State::Playing;
        self.banner = Some(("BLAST OFF!".into(), "GET READY, SPACE HERO!".into(), GOLD, 1.5));
    }

    fn trigger_blast(&mut self, idx: usize, sfx: &mut Vec<u32>) {
        let Some(p) = self.players.get_mut(idx) else {
            return;
        };
        if !p.alive || p.blast < 100.0 {
            return;
        }
        p.blast = 0.0;
        let px = p.x;
        self.waves.push(Shockwave {
            x: px,
            y: PLAYER_Y,
            r: 8.0,
            life: 0.65,
        });
        self.bullets.retain(|b| b.from_p);
        for e in &mut self.enemies {
            e.hp -= if e.kind == EnemyKind::Boss { 6 } else { 4 };
            e.flash = 0.25;
        }
        self.spawn_fireworks(px, PLAYER_Y, 26);
        self.banner = Some(("STAR BLAST!".into(), "BOOM! GO HERO!".into(), GOLD, 1.3));
        sfx.push(SFX_BOOM);
    }

    pub fn key_press(&mut self, code: u32, sfx: &mut Vec<u32>) {
        match self.state {
            State::Title => match code {
                KEY_UP | KEY_W | KEY_LEFT | KEY_A => {
                    let i = Mode::ALL.iter().position(|&m| m == self.mode).unwrap_or(0);
                    self.mode = Mode::ALL[(i + 2) % 3];
                }
                KEY_DOWN | KEY_S | KEY_RIGHT | KEY_D => {
                    let i = Mode::ALL.iter().position(|&m| m == self.mode).unwrap_or(0);
                    self.mode = Mode::ALL[(i + 1) % 3];
                }
                KEY_1 => self.mode = Mode::StarEasy,
                KEY_2 => self.mode = Mode::HeroMode,
                KEY_3 => self.mode = Mode::BuddyCoop,
                KEY_ENTER | KEY_SPACE => {
                    self.start();
                    sfx.push(SFX_POWERUP);
                }
                _ => {}
            },
            State::Playing => match code {
                KEY_P => self.state = State::Paused,
                KEY_M => self.state = State::Title,
                KEY_W => {
                    self.trigger_blast(0, sfx);
                }
                KEY_UP | KEY_SPACE => {
                    let idx = if self.mode == Mode::BuddyCoop { 1 } else { 0 };
                    self.trigger_blast(idx, sfx);
                }
                _ => {}
            },
            State::Paused => match code {
                KEY_P | KEY_SPACE | KEY_ENTER => self.state = State::Playing,
                KEY_M => self.state = State::Title,
                _ => {}
            },
            State::GameOver => match code {
                KEY_ENTER | KEY_SPACE | KEY_R => {
                    self.start();
                    sfx.push(SFX_POWERUP);
                }
                KEY_M => self.state = State::Title,
                _ => {}
            },
        }
    }

    pub fn update(&mut self, dt: f32, held: u32, sfx: &mut Vec<u32>) {
        self.time += dt;
        for s in &mut self.stars {
            s.1 += s.2 * dt;
            if s.1 >= FB_H as f32 {
                s.1 = 20.0;
                s.0 = self.rng.next_f32() * FB_W as f32;
            }
        }
        for p in &mut self.particles {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.life -= dt;
        }
        self.particles.retain(|p| p.life > 0.0);

        if self.state != State::Playing {
            return;
        }

        if let Some((_, _, _, ref mut l)) = self.banner {
            *l -= dt;
            if *l <= 0.0 {
                self.banner = None;
            }
        }

        for sw in &mut self.waves {
            sw.r += 320.0 * dt;
            sw.life -= dt;
        }
        self.waves.retain(|sw| sw.life > 0.0);

        // Simultaneous smooth player movement!
        let spd = 155.0;
        if self.mode == Mode::BuddyCoop {
            if let Some(p1) = self.players.get_mut(0)
                && p1.alive
            {
                if (held & HELD_A) != 0 {
                    p1.x = (p1.x - spd * dt).max(16.0);
                }
                if (held & HELD_D) != 0 {
                    p1.x = (p1.x + spd * dt).min(FB_W as f32 - 16.0);
                }
            }
            if let Some(p2) = self.players.get_mut(1)
                && p2.alive
            {
                if (held & HELD_LEFT) != 0 {
                    p2.x = (p2.x - spd * dt).max(16.0);
                }
                if (held & HELD_RIGHT) != 0 {
                    p2.x = (p2.x + spd * dt).min(FB_W as f32 - 16.0);
                }
            }
        } else if let Some(p1) = self.players.get_mut(0)
            && p1.alive
        {
            if (held & (HELD_LEFT | HELD_A)) != 0 {
                p1.x = (p1.x - spd * dt).max(16.0);
            }
            if (held & (HELD_RIGHT | HELD_D)) != 0 {
                p1.x = (p1.x + spd * dt).min(FB_W as f32 - 16.0);
            }
        }

        // Auto-fire lasers!
        let mut fired = false;
        let has_enemies = !self.enemies.is_empty();
        for p in &mut self.players {
            if !p.alive {
                continue;
            }
            if p.invuln > 0.0 {
                p.invuln = (p.invuln - dt).max(0.0);
            }
            if p.triple_t > 0.0 {
                p.triple_t = (p.triple_t - dt).max(0.0);
            }
            if p.rainbow_t > 0.0 {
                p.rainbow_t = (p.rainbow_t - dt).max(0.0);
            }
            p.blast = (p.blast + 9.0 * dt).min(100.0);

            p.fire_cd -= dt;
            if p.fire_cd <= 0.0 && has_enemies {
                let rb = p.rainbow_t > 0.0;
                p.fire_cd = if rb { 0.14 } else { 0.24 };
                let col = if rb { Rgb::rainbow(self.time * 8.0) } else { p.col };
                let dmg = if rb { 2 } else { 1 };
                self.bullets.push(Bullet {
                    x: p.x,
                    y: PLAYER_Y - 12.0,
                    vx: 0.0,
                    vy: -220.0,
                    from_p: true,
                    col,
                    rainbow: rb,
                    dmg,
                });
                if p.triple_t > 0.0 {
                    for vx in [-52.0, 52.0] {
                        self.bullets.push(Bullet {
                            x: p.x,
                            y: PLAYER_Y - 10.0,
                            vx,
                            vy: -205.0,
                            from_p: true,
                            col: GOLD,
                            rainbow: rb,
                            dmg: 1,
                        });
                    }
                }
                fired = true;
            }
        }
        if fired {
            sfx.push(SFX_LASER);
        }

        if self.enemies.is_empty() {
            self.wave_delay -= dt;
            if self.wave_delay <= 0.0 {
                self.spawn_wave();
            }
        }

        // Update enemies
        let sscale = self.mode.speed();
        let mut shots = Vec::new();
        for e in &mut self.enemies {
            e.phase += dt * 2.5;
            if e.flash > 0.0 {
                e.flash = (e.flash - dt).max(0.0);
            }
            if e.y < e.home_y {
                e.y = (e.y + 60.0 * dt).min(e.home_y);
            } else {
                let margin = if e.kind == EnemyKind::Boss { 34.0 } else { 18.0 };
                e.x += e.vx * sscale * dt;
                e.y = e.home_y + (e.phase * 1.6).sin() * 8.0;
                if e.x < margin || e.x > FB_W as f32 - margin {
                    e.vx = -e.vx;
                    e.x = e.x.clamp(margin, FB_W as f32 - margin);
                    if e.kind != EnemyKind::Boss {
                        e.home_y = (e.home_y + 6.0).min(PLAYER_Y - 46.0);
                    }
                }
            }

            if self.wave >= 2 && e.y >= e.home_y - 2.0 {
                e.shoot_cd -= dt;
                if e.shoot_cd <= 0.0 {
                    let base = match e.kind {
                        EnemyKind::Bloop => 4.2,
                        EnemyKind::Zippy => 3.2,
                        EnemyKind::Chomper => 2.8,
                        EnemyKind::Boss => 1.5,
                    };
                    e.shoot_cd = (base / sscale) + self.rng.next_f32() * 1.4;
                    let vy = (65.0 + self.wave as f32 * 4.0).min(125.0) * sscale;
                    if e.kind == EnemyKind::Boss {
                        for vx in [-36.0, 0.0, 36.0] {
                            shots.push(Bullet {
                                x: e.x,
                                y: e.y + 18.0,
                                vx,
                                vy,
                                from_p: false,
                                col: ORANGE,
                                rainbow: false,
                                dmg: 1,
                            });
                        }
                    } else {
                        shots.push(Bullet {
                            x: e.x,
                            y: e.y + 10.0,
                            vx: 0.0,
                            vy,
                            from_p: false,
                            col: PINK,
                            rainbow: false,
                            dmg: 1,
                        });
                    }
                }
            }
        }
        self.bullets.extend(shots);

        for b in &mut self.bullets {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
        }
        self.bullets
            .retain(|b| b.x >= -6.0 && b.x <= FB_W as f32 + 6.0 && b.y >= 16.0 && b.y <= FB_H as f32 + 6.0);

        for pu in &mut self.powerups {
            pu.y += 42.0 * dt;
            pu.phase += dt * 4.0;
        }
        self.powerups.retain(|pu| pu.y <= FB_H as f32 + 12.0);

        // Player bullets vs enemies
        let mut used = vec![false; self.bullets.len()];
        for (bi, b) in self.bullets.iter().enumerate() {
            if !b.from_p {
                continue;
            }
            for e in &mut self.enemies {
                if e.hp <= 0 {
                    continue;
                }
                let (hw, hh) = if e.kind == EnemyKind::Boss { (26.0, 18.0) } else { (13.0, 10.0) };
                if (b.x - e.x).abs() <= hw && (b.y - e.y).abs() <= hh {
                    e.hp -= b.dmg;
                    e.flash = 0.12;
                    used[bi] = true;
                    break;
                }
            }
        }
        let mut bi = 0;
        self.bullets.retain(|_| {
            let k = !used[bi];
            bi += 1;
            k
        });

        // Defeated enemies
        let mut dead = Vec::new();
        self.enemies.retain(|e| {
            if e.hp <= 0 {
                dead.push((e.kind, e.x, e.y));
                false
            } else {
                true
            }
        });
        for (kind, ex, ey) in dead {
            self.zapped += 1;
            let mult = if self.mode == Mode::HeroMode { 2 } else { 1 };
            self.score += mult * match kind {
                EnemyKind::Bloop => 100,
                EnemyKind::Zippy => 200,
                EnemyKind::Chomper => 300,
                EnemyKind::Boss => 2000,
            };
            for p in &mut self.players {
                if p.alive {
                    p.blast = (p.blast + 8.0).min(100.0);
                }
            }
            if kind == EnemyKind::Boss {
                self.spawn_fireworks(ex, ey, 40);
                self.banner = Some(("BOSS DEFEATED!".into(), "YOU ARE AMAZING!".into(), GOLD, 2.2));
                self.powerups.push(PowerUp { kind: PowerKind::Heart, x: ex - 18.0, y: ey, phase: 0.0 });
                self.powerups.push(PowerUp { kind: PowerKind::Rainbow, x: ex + 18.0, y: ey, phase: 0.0 });
                sfx.push(SFX_WIN);
            } else {
                let col = match kind {
                    EnemyKind::Bloop => MINT,
                    EnemyKind::Zippy => GOLD,
                    _ => PURPLE,
                };
                self.spawn_burst(ex, ey, col, 12);
                sfx.push(SFX_BOOM);
                let dc = if self.mode == Mode::StarEasy { 0.26 } else { 0.18 };
                if self.rng.next_f32() < dc {
                    let r = self.rng.next_f32();
                    let pk = if r < 0.28 {
                        PowerKind::Heart
                    } else if r < 0.56 {
                        PowerKind::Triple
                    } else if r < 0.80 {
                        PowerKind::Shield
                    } else {
                        PowerKind::Rainbow
                    };
                    self.powerups.push(PowerUp { kind: pk, x: ex, y: ey, phase: 0.0 });
                }
            }
        }

        if self.enemies.is_empty() && self.wave > 0 && self.wave_delay <= 0.0 {
            self.wave_delay = 1.6;
            for p in &mut self.players {
                if !p.alive {
                    p.alive = true;
                    p.hearts = 2;
                    p.invuln = 1.8;
                }
            }
            if self.banner.is_none() {
                self.banner = Some((format!("WAVE {} CLEAR!", self.wave), "GREAT JOB!".into(), MINT, 1.5));
            }
        }

        // Powerups vs players
        let mut caught = Vec::new();
        self.powerups.retain(|pu| {
            for (pi, p) in self.players.iter().enumerate() {
                if p.alive && (pu.x - p.x).abs() <= 18.0 && (pu.y - PLAYER_Y).abs() <= 18.0 {
                    caught.push((pi, pu.kind, pu.x, pu.y));
                    return false;
                }
            }
            true
        });
        for (pi, kind, x, y) in caught {
            self.spawn_burst(x, y, GOLD, 12);
            self.score += 150;
            sfx.push(SFX_POWERUP);
            match kind {
                PowerKind::Heart => {
                    if let Some(d) = self.players.iter_mut().find(|p| !p.alive) {
                        d.alive = true;
                        d.hearts = 2;
                        d.invuln = 2.0;
                        self.banner = Some(("BUDDY REVIVED!".into(), "TEAMWORK!".into(), HEART_RED, 1.4));
                    } else if let Some(p) = self.players.get_mut(pi) {
                        p.hearts = (p.hearts + 1).min(p.max_hearts);
                        self.banner = Some(("EXTRA HEART!".into(), "+1 HEALTH".into(), HEART_RED, 1.2));
                    }
                }
                PowerKind::Triple => {
                    if let Some(p) = self.players.get_mut(pi) {
                        p.triple_t = 10.0;
                        self.banner = Some(("TRIPLE LASERS!".into(), "SPREAD SHOT!".into(), GOLD, 1.2));
                    }
                }
                PowerKind::Shield => {
                    if let Some(p) = self.players.get_mut(pi) {
                        p.shield = true;
                        self.banner = Some(("BUBBLE SHIELD!".into(), "PROTECTED!".into(), CYAN, 1.2));
                    }
                }
                PowerKind::Rainbow => {
                    if let Some(p) = self.players.get_mut(pi) {
                        p.rainbow_t = 9.0;
                        p.blast = 100.0;
                        self.banner = Some(("RAINBOW POWER!".into(), "SUPER FAST!".into(), PINK, 1.2));
                    }
                }
            }
        }

        // Enemy bullets vs players
        let mut hits = Vec::new();
        self.bullets.retain(|b| {
            if b.from_p {
                return true;
            }
            for (pi, p) in self.players.iter().enumerate() {
                if p.alive && p.invuln <= 0.0 && (b.x - p.x).abs() <= 9.0 && (b.y - PLAYER_Y).abs() <= 9.0 {
                    hits.push(pi);
                    return false;
                }
            }
            true
        });
        for pi in hits {
            if let Some(p) = self.players.get_mut(pi) {
                let px = p.x;
                if p.shield {
                    p.shield = false;
                    p.invuln = 1.8;
                    self.spawn_burst(px, PLAYER_Y, CYAN, 14);
                    self.banner = Some(("SHIELD SAVED YOU!".into(), "NICE DODGE!".into(), CYAN, 1.1));
                    sfx.push(SFX_POWERUP);
                } else {
                    p.hearts -= 1;
                    p.invuln = 2.0;
                    if p.hearts <= 0 {
                        p.alive = false;
                    }
                    self.spawn_burst(px, PLAYER_Y, HEART_RED, 14);
                    sfx.push(SFX_HURT);
                }
            }
        }

        if !self.players.is_empty() && self.players.iter().all(|p| !p.alive) {
            self.state = State::GameOver;
        }
    }

    fn spawn_wave(&mut self) {
        self.wave += 1;
        let w = self.wave;
        if w % 5 == 0 {
            let bn = w / 5;
            let hp = 24 + bn as i32 * 12;
            self.enemies.push(Enemy {
                kind: EnemyKind::Boss,
                x: 160.0,
                y: 0.0,
                home_y: 62.0,
                vx: 52.0 + bn as f32 * 10.0,
                phase: 0.0,
                hp,
                max_hp: hp,
                flash: 0.0,
                shoot_cd: 1.8,
            });
            self.banner = Some(("KING OCTO-BOT!".into(), "BOSS WAVE!".into(), ORANGE, 1.8));
            return;
        }

        let count = match w {
            1 => 4,
            2 => 6,
            3 => 8,
            4 => 10,
            _ => (10 + (w - 4) * 2).min(18) as usize,
        };
        let cols = count.min(6);
        let rows = count.div_ceil(cols);
        let sp = (FB_W as f32 - 72.0) / cols.max(2) as f32;
        let mut n = 0;
        for r in 0..rows {
            for c in 0..cols {
                if n >= count {
                    break;
                }
                let kind = if w == 1 {
                    EnemyKind::Bloop
                } else if w == 2 && r == 0 && c == cols / 2 {
                    EnemyKind::Zippy
                } else if w >= 4 && (r + c) % 3 == 0 {
                    EnemyKind::Chomper
                } else if w >= 3 && r == 0 {
                    EnemyKind::Zippy
                } else {
                    EnemyKind::Bloop
                };
                let hp = match kind {
                    EnemyKind::Bloop => 1,
                    EnemyKind::Zippy => 2,
                    _ => if w >= 6 { 3 } else { 2 },
                };
                let vx = (32.0 + w as f32 * 3.0) * if r % 2 == 0 { 1.0 } else { -1.0 };
                self.enemies.push(Enemy {
                    kind,
                    x: 42.0 + c as f32 * sp,
                    y: -16.0 - r as f32 * 24.0,
                    home_y: 44.0 + r as f32 * 30.0,
                    vx,
                    phase: c as f32 * 0.7,
                    hp,
                    max_hp: hp,
                    flash: 0.0,
                    shoot_cd: 2.0 + self.rng.next_f32() * 2.5,
                });
                n += 1;
            }
        }
        self.banner = Some((format!("WAVE {w}"), "BLAST THOSE ALIENS!".into(), CYAN, 1.4));
    }

    fn spawn_burst(&mut self, x: f32, y: f32, col: Rgb, count: usize) {
        for _ in 0..count {
            let a = self.rng.next_f32() * core::f32::consts::TAU;
            let spd = 25.0 + self.rng.next_f32() * 85.0;
            self.particles.push(Particle {
                x,
                y,
                vx: a.cos() * spd,
                vy: a.sin() * spd,
                col,
                life: 0.35 + self.rng.next_f32() * 0.35,
            });
        }
    }

    fn spawn_fireworks(&mut self, x: f32, y: f32, count: usize) {
        for i in 0..count {
            let a = (i as f32 / count as f32) * core::f32::consts::TAU;
            let spd = 35.0 + self.rng.next_f32() * 95.0;
            self.particles.push(Particle {
                x,
                y,
                vx: a.cos() * spd,
                vy: a.sin() * spd,
                col: Rgb::rainbow(i as f32 * 0.45),
                life: 0.55 + self.rng.next_f32() * 0.45,
            });
        }
    }

    pub fn render(&self, c: &mut Canvas) {
        c.clear(SPACE_BG);
        for &(x, y, _, b) in &self.stars {
            c.rect(x as i32, y as i32, 2, 2, Rgb(b / 2, (b as u16 * 3 / 4) as u8, b));
        }

        for sw in &self.waves {
            c.circle_outline(sw.x as i32, sw.y as i32, sw.r as i32, Rgb::rainbow(self.time * 10.0));
        }

        // Powerups
        for pu in &self.powerups {
            let x = pu.x as i32;
            let y = (pu.y + pu.phase.sin() * 3.0) as i32;
            let col = match pu.kind {
                PowerKind::Heart => HEART_RED,
                PowerKind::Triple => GOLD,
                PowerKind::Shield => CYAN,
                PowerKind::Rainbow => Rgb::rainbow(self.time * 8.0),
            };
            c.bevel_block(x - 6, y - 6, 12, 12, col);
            let ch = match pu.kind {
                PowerKind::Heart => "+",
                PowerKind::Triple => "*",
                PowerKind::Shield => "O",
                PowerKind::Rainbow => "R",
            };
            c.text(x - 2, y - 3, ch, WHITE, 1);
        }

        // Enemies
        for e in &self.enemies {
            let x = e.x as i32;
            let y = e.y as i32;
            let fl = e.flash > 0.0;
            match e.kind {
                EnemyKind::Bloop => {
                    let b = if fl { WHITE } else { MINT };
                    c.rect(x - 10, y - 7, 20, 12, b);
                    c.rect(x - 7, y - 9, 14, 3, if fl { WHITE } else { Rgb(175, 255, 215) });
                    c.rect(x - 6, y - 4, 4, 4, WHITE);
                    c.rect(x + 2, y - 4, 4, 4, WHITE);
                    c.rect(x - 4, y - 3, 2, 2, SPACE_BG);
                    c.rect(x + 4, y - 3, 2, 2, SPACE_BG);
                    c.rect(x - 9, y + 5, 4, 3, b);
                    c.rect(x - 2, y + 5, 4, 3, b);
                    c.rect(x + 5, y + 5, 4, 3, b);
                }
                EnemyKind::Zippy => {
                    let b = if fl { WHITE } else { GOLD };
                    c.rect(x - 7, y - 9, 14, 5, CYAN);
                    c.rect(x - 13, y - 4, 26, 8, b);
                    c.rect(x - 9, y - 1, 3, 2, ORANGE);
                    c.rect(x - 1, y - 1, 3, 2, ORANGE);
                    c.rect(x + 7, y - 1, 3, 2, ORANGE);
                }
                EnemyKind::Chomper => {
                    let b = if fl { WHITE } else { PURPLE };
                    c.rect(x - 11, y - 8, 22, 14, b);
                    c.rect(x - 6, y - 4, 4, 4, WHITE);
                    c.rect(x + 2, y - 4, 4, 4, WHITE);
                    c.rect(x - 5, y - 3, 2, 2, SPACE_BG);
                    c.rect(x + 3, y - 3, 2, 2, SPACE_BG);
                    c.rect(x - 5, y + 2, 10, 2, GOLD);
                }
                EnemyKind::Boss => {
                    let b = if fl { WHITE } else { ORANGE };
                    c.rect(x - 14, y - 24, 28, 6, GOLD);
                    c.rect(x - 24, y - 18, 48, 30, b);
                    c.rect(x - 14, y - 10, 8, 8, WHITE);
                    c.rect(x + 6, y - 10, 8, 8, WHITE);
                    c.rect(x - 11, y - 7, 4, 4, SPACE_BG);
                    c.rect(x + 9, y - 7, 4, 4, SPACE_BG);
                    c.rect(x - 8, y + 4, 16, 4, HEART_RED);
                    // Boss HP bar
                    let ratio = (e.hp as f32 / e.max_hp.max(1) as f32).clamp(0.0, 1.0);
                    c.rect(80, 24, 160, 6, HUD_BG);
                    c.rect(81, 25, (158.0 * ratio) as i32, 4, HEART_RED.lerp(GOLD, ratio));
                }
            }
        }

        // Bullets
        for b in &self.bullets {
            let x = b.x as i32;
            let y = b.y as i32;
            let col = if b.rainbow { Rgb::rainbow(self.time * 12.0 + b.y * 0.1) } else { b.col };
            if b.from_p {
                c.rect(x - 1, y - 4, 3, 8, col);
                c.rect(x, y - 4, 1, 4, WHITE);
            } else {
                c.rect(x - 3, y - 3, 6, 6, col);
                c.rect(x - 1, y - 1, 2, 2, WHITE);
            }
        }

        // Players (solid, never flickering!)
        for p in &self.players {
            let x = p.x as i32;
            let y = PLAYER_Y as i32;
            if !p.alive {
                c.rect(x - 4, y - 4, 8, 8, GOLD);
                continue;
            }
            let col = if p.rainbow_t > 0.0 {
                Rgb::rainbow(self.time * 9.0)
            } else if p.invuln > 0.0 {
                GOLD
            } else {
                p.col
            };
            // Rocket body
            c.rect(x - 2, y - 12, 4, 4, WHITE);
            c.rect(x - 5, y - 8, 10, 10, WHITE);
            c.rect(x - 11, y - 2, 22, 8, col);
            c.rect(x - 3, y - 5, 6, 4, Rgb(40, 110, 220));
            let f_h = if ((self.time * 12.0) as i32) % 2 == 0 { 6 } else { 4 };
            c.rect(x - 3, y + 6, 6, f_h, ORANGE);
            c.rect(x - 1, y + 6, 2, f_h - 1, GOLD);
            if p.shield {
                c.circle_outline(x, y - 1, 16, CYAN);
            }
        }

        for pt in &self.particles {
            c.rect(pt.x as i32 - 1, pt.y as i32 - 1, 3, 3, pt.col);
        }

        // Top HUD
        c.rect(0, 0, FB_W as i32, 20, HUD_BG);
        c.rect(0, 19, FB_W as i32, 1, CYAN);
        if let Some(p1) = self.players.first() {
            for i in 0..p1.max_hearts {
                let col = if i < p1.hearts { HEART_RED } else { Rgb(65, 75, 105) };
                c.rect(6 + i * 9, 6, 6, 6, col);
            }
        }
        c.text_centered(160, 6, &format!("W{}  SCORE {}", self.wave.max(1), self.score), GOLD, 1);
        if let Some(p2) = self.players.get(1) {
            for i in 0..p2.max_hearts {
                let col = if i < p2.hearts { PINK } else { Rgb(65, 75, 105) };
                c.rect(FB_W as i32 - 12 - i * 9, 6, 6, 6, col);
            }
        }

        if self.state == State::Playing
            && let Some((ref t, ref s, col, _)) = self.banner
        {
            c.rect_alpha(40, 34, 240, 24, HUD_BG, 0.72);
            c.text_centered(160, 38, t, col, 1);
            c.text_centered(160, 48, s, WHITE, 1);
        }

        match self.state {
            State::Title => {
                c.rect_alpha(20, 34, 280, 176, HUD_BG, 0.90);
                c.rect_outline(20, 34, 280, 176, GOLD);
                c.text_centered(160, 46, "ASTRO BUDDIES", GOLD, 2);
                c.text_centered(160, 70, "CHOOSE MODE (UP/DOWN OR 1/2/3):", CYAN, 1);
                for (i, &m) in Mode::ALL.iter().enumerate() {
                    let sel = m == self.mode;
                    let s = if sel { format!("> {} <", m.label()) } else { m.label().into() };
                    c.text_centered(160, 92 + i as i32 * 18, &s, if sel { GOLD } else { WHITE }, 1);
                }
                let pulse = (self.time * 4.5).sin() > 0.0;
                c.text_centered(160, 162, "PRESS ENTER OR SPACE TO START!", if pulse { MINT } else { WHITE }, 1);
                c.text_centered(160, 182, "2P CO-OP: P1 A/D+W  P2 ARROWS+UP", Rgb(160, 175, 215), 1);
            }
            State::Paused => {
                c.rect_alpha(70, 80, 180, 76, HUD_BG, 0.92);
                c.rect_outline(70, 80, 180, 76, GOLD);
                c.text_centered(160, 92, "PAUSED", GOLD, 2);
                c.text_centered(160, 120, "SPACE: RESUME  M: MENU", WHITE, 1);
            }
            State::GameOver => {
                c.rect_alpha(40, 56, 240, 126, HUD_BG, 0.92);
                c.rect_outline(40, 56, 240, 126, PINK);
                c.text_centered(160, 70, "GREAT JOB, SPACE HERO!", GOLD, 1);
                c.text_centered(160, 92, &format!("SCORE: {}   WAVE: {}", self.score, self.wave), WHITE, 1);
                c.text_centered(160, 110, &format!("ALIENS ZAPPED: {}", self.zapped), MINT, 1);
                c.text_centered(160, 142, "SPACE: PLAY AGAIN  M: MENU", GOLD, 1);
            }
            _ => {}
        }
    }
}
