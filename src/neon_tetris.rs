use crate::canvas::{Canvas, FB_H, FB_W, Rgb, Rng};
use crate::input::*;

const W: usize = 10;
const H: usize = 24;
const VIS_START: usize = 4;
const VIS_H: usize = 20;
const CELL: i32 = 10; // 10x10 px blocks -> 100x200 playfield centered in 320x240!

#[derive(Clone, Copy, PartialEq, Eq)]
enum Kind {
    I,
    O,
    T,
    S,
    Z,
    J,
    L,
}

impl Kind {
    const ALL: [Kind; 7] = [Kind::I, Kind::O, Kind::T, Kind::S, Kind::Z, Kind::J, Kind::L];
    fn idx(self) -> usize {
        self as usize
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Rot {
    R0,
    R90,
    R180,
    R270,
}

impl Rot {
    fn cw(self) -> Self {
        match self {
            Rot::R0 => Rot::R90,
            Rot::R90 => Rot::R180,
            Rot::R180 => Rot::R270,
            Rot::R270 => Rot::R0,
        }
    }
    fn ccw(self) -> Self {
        match self {
            Rot::R0 => Rot::R270,
            Rot::R90 => Rot::R0,
            Rot::R180 => Rot::R90,
            Rot::R270 => Rot::R180,
        }
    }
    fn flip(self) -> Self {
        self.cw().cw()
    }
}

fn local_cells(k: Kind, r: Rot) -> [(i32, i32); 4] {
    match k {
        Kind::I => match r {
            Rot::R0 => [(0, 1), (1, 1), (2, 1), (3, 1)],
            Rot::R90 => [(2, 0), (2, 1), (2, 2), (2, 3)],
            Rot::R180 => [(0, 2), (1, 2), (2, 2), (3, 2)],
            Rot::R270 => [(1, 0), (1, 1), (1, 2), (1, 3)],
        },
        Kind::O => [(1, 0), (2, 0), (1, 1), (2, 1)],
        Kind::T => match r {
            Rot::R0 => [(1, 0), (0, 1), (1, 1), (2, 1)],
            Rot::R90 => [(1, 0), (1, 1), (2, 1), (1, 2)],
            Rot::R180 => [(0, 1), (1, 1), (2, 1), (1, 2)],
            Rot::R270 => [(1, 0), (0, 1), (1, 1), (1, 2)],
        },
        Kind::S => match r {
            Rot::R0 => [(1, 0), (2, 0), (0, 1), (1, 1)],
            Rot::R90 => [(1, 0), (1, 1), (2, 1), (2, 2)],
            Rot::R180 => [(1, 1), (2, 1), (0, 2), (1, 2)],
            Rot::R270 => [(0, 0), (0, 1), (1, 1), (1, 2)],
        },
        Kind::Z => match r {
            Rot::R0 => [(0, 0), (1, 0), (1, 1), (2, 1)],
            Rot::R90 => [(2, 0), (1, 1), (2, 1), (1, 2)],
            Rot::R180 => [(0, 1), (1, 1), (1, 2), (2, 2)],
            Rot::R270 => [(1, 0), (0, 1), (1, 1), (0, 2)],
        },
        Kind::J => match r {
            Rot::R0 => [(0, 0), (0, 1), (1, 1), (2, 1)],
            Rot::R90 => [(1, 0), (2, 0), (1, 1), (1, 2)],
            Rot::R180 => [(0, 1), (1, 1), (2, 1), (2, 2)],
            Rot::R270 => [(1, 0), (1, 1), (0, 2), (1, 2)],
        },
        Kind::L => match r {
            Rot::R0 => [(2, 0), (0, 1), (1, 1), (2, 1)],
            Rot::R90 => [(1, 0), (1, 1), (1, 2), (2, 2)],
            Rot::R180 => [(0, 1), (1, 1), (2, 1), (0, 2)],
            Rot::R270 => [(0, 0), (1, 0), (1, 1), (1, 2)],
        },
    }
}

fn kicks(k: Kind, from: Rot, to: Rot) -> &'static [(i32, i32)] {
    if k == Kind::O {
        return &[(0, 0)];
    }
    if from.flip() == to {
        return &[(0, 0), (0, -1), (1, -1), (-1, -1), (0, 1)];
    }
    if k == Kind::I {
        match (from, to) {
            (Rot::R0, Rot::R90) => &[(0, 0), (-2, 0), (1, 0), (-2, 1), (1, -2)],
            (Rot::R90, Rot::R0) => &[(0, 0), (2, 0), (-1, 0), (2, -1), (-1, 2)],
            (Rot::R90, Rot::R180) => &[(0, 0), (-1, 0), (2, 0), (-1, -2), (2, 1)],
            (Rot::R180, Rot::R90) => &[(0, 0), (1, 0), (-2, 0), (1, 2), (-2, -1)],
            (Rot::R180, Rot::R270) => &[(0, 0), (2, 0), (-1, 0), (2, -1), (-1, 2)],
            (Rot::R270, Rot::R180) => &[(0, 0), (-2, 0), (1, 0), (-2, 1), (1, -2)],
            (Rot::R270, Rot::R0) => &[(0, 0), (1, 0), (-2, 0), (1, 2), (-2, -1)],
            (Rot::R0, Rot::R270) => &[(0, 0), (-1, 0), (2, 0), (-1, -2), (2, 1)],
            _ => &[(0, 0)],
        }
    } else {
        match (from, to) {
            (Rot::R0, Rot::R90) | (Rot::R180, Rot::R90) => &[(0, 0), (-1, 0), (-1, -1), (0, 2), (-1, 2)],
            (Rot::R90, Rot::R0) | (Rot::R90, Rot::R180) => &[(0, 0), (1, 0), (1, 1), (0, -2), (1, -2)],
            (Rot::R180, Rot::R270) | (Rot::R0, Rot::R270) => &[(0, 0), (1, 0), (1, -1), (0, 2), (1, 2)],
            (Rot::R270, Rot::R180) | (Rot::R270, Rot::R0) => &[(0, 0), (-1, 0), (-1, 1), (0, -2), (-1, -2)],
            _ => &[(0, 0)],
        }
    }
}

#[derive(Clone, Copy)]
struct Theme {
    name: &'static str,
    bg: Rgb,
    board: Rgb,
    border: Rgb,
    zone: Rgb,
    accent: Rgb,
    pieces: [Rgb; 7],
}

const THEMES: [Theme; 4] = [
    Theme {
        name: "NEON CYBER",
        bg: Rgb(10, 12, 22),
        board: Rgb(16, 20, 36),
        border: Rgb(0, 220, 255),
        zone: Rgb(255, 220, 70),
        accent: Rgb(255, 55, 180),
        pieces: [
            Rgb(0, 240, 255),
            Rgb(255, 225, 40),
            Rgb(200, 65, 255),
            Rgb(50, 255, 130),
            Rgb(255, 55, 95),
            Rgb(55, 125, 255),
            Rgb(255, 145, 35),
        ],
    },
    Theme {
        name: "SYNTHWAVE",
        bg: Rgb(18, 10, 28),
        board: Rgb(26, 14, 42),
        border: Rgb(255, 70, 195),
        zone: Rgb(80, 255, 240),
        accent: Rgb(255, 180, 60),
        pieces: [
            Rgb(65, 250, 245),
            Rgb(255, 230, 95),
            Rgb(255, 80, 210),
            Rgb(115, 255, 180),
            Rgb(255, 75, 120),
            Rgb(135, 110, 255),
            Rgb(255, 140, 75),
        ],
    },
    Theme {
        name: "SOLAR FLARE",
        bg: Rgb(18, 12, 10),
        board: Rgb(28, 18, 14),
        border: Rgb(255, 120, 35),
        zone: Rgb(255, 245, 140),
        accent: Rgb(255, 200, 60),
        pieces: [
            Rgb(255, 235, 125),
            Rgb(255, 195, 45),
            Rgb(255, 90, 120),
            Rgb(190, 235, 75),
            Rgb(255, 50, 50),
            Rgb(255, 125, 40),
            Rgb(245, 165, 75),
        ],
    },
    Theme {
        name: "RETRO DMG",
        bg: Rgb(15, 34, 15),
        board: Rgb(22, 46, 20),
        border: Rgb(139, 172, 15),
        zone: Rgb(202, 220, 159),
        accent: Rgb(155, 188, 15),
        pieces: [
            Rgb(185, 215, 95),
            Rgb(155, 188, 15),
            Rgb(130, 168, 35),
            Rgb(170, 205, 65),
            Rgb(115, 155, 40),
            Rgb(145, 180, 55),
            Rgb(202, 220, 130),
        ],
    },
];

#[derive(Clone, Copy, PartialEq, Eq)]
enum Cell {
    Empty,
    Block(Kind),
    Zone,
}

#[derive(Clone, Copy)]
struct Active {
    kind: Kind,
    rot: Rot,
    x: i32,
    y: i32,
}

impl Active {
    fn spawn(kind: Kind) -> Self {
        Self { kind, rot: Rot::R0, x: 3, y: 2 }
    }
    fn cells(&self) -> [(i32, i32); 4] {
        let l = local_cells(self.kind, self.rot);
        [
            (self.x + l[0].0, self.y + l[0].1),
            (self.x + l[1].0, self.y + l[1].1),
            (self.x + l[2].0, self.y + l[2].1),
            (self.x + l[3].0, self.y + l[3].1),
        ]
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum State {
    Title,
    Playing,
    Paused,
    GameOver,
}

struct Particle {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    col: Rgb,
    life: f32,
}

pub struct NeonTetris {
    pub state: State,
    board: [[Cell; W]; H],
    active: Active,
    hold: Option<Kind>,
    hold_used: bool,
    queue: Vec<Kind>,
    rng: Rng,
    score: u32,
    lines: u32,
    level: u32,
    combo: i32,
    grav_t: f32,
    lock_t: f32,
    lock_resets: u8,
    zone_charge: f32,
    zone_active: bool,
    zone_t: f32,
    zone_max: f32,
    zone_lines: u32,
    theme_idx: usize,
    particles: Vec<Particle>,
    callout: Option<(String, Rgb, f32)>,
    time: f32,
    das_dir: i32,
    das_t: f32,
}

impl NeonTetris {
    pub fn new(seed: u32) -> Self {
        let mut g = Self {
            state: State::Title,
            board: [[Cell::Empty; W]; H],
            active: Active::spawn(Kind::T),
            hold: None,
            hold_used: false,
            queue: Vec::new(),
            rng: Rng::new(seed ^ 0x1337),
            score: 0,
            lines: 0,
            level: 1,
            combo: -1,
            grav_t: 0.0,
            lock_t: 0.0,
            lock_resets: 0,
            zone_charge: 0.0,
            zone_active: false,
            zone_t: 0.0,
            zone_max: 1.0,
            zone_lines: 0,
            theme_idx: 0,
            particles: Vec::new(),
            callout: None,
            time: 0.0,
            das_dir: 0,
            das_t: 0.0,
        };
        g.refill();
        g.refill();
        let first = g.pop_next();
        g.active = Active::spawn(first);
        g
    }

    fn theme(&self) -> Theme {
        THEMES[self.theme_idx]
    }

    fn refill(&mut self) {
        let mut bag = Kind::ALL;
        for i in (1..7).rev() {
            let j = (self.rng.next_u64() as usize) % (i + 1);
            bag.swap(i, j);
        }
        self.queue.extend_from_slice(&bag);
    }

    fn pop_next(&mut self) -> Kind {
        if self.queue.len() <= 7 {
            self.refill();
        }
        self.queue.remove(0)
    }

    fn start(&mut self) {
        self.board = [[Cell::Empty; W]; H];
        self.queue.clear();
        self.refill();
        self.refill();
        let first = self.pop_next();
        self.active = Active::spawn(first);
        self.hold = None;
        self.hold_used = false;
        self.score = 0;
        self.lines = 0;
        self.level = 1;
        self.combo = -1;
        self.grav_t = 0.0;
        self.lock_t = 0.0;
        self.lock_resets = 0;
        self.zone_charge = 0.0;
        self.zone_active = false;
        self.zone_t = 0.0;
        self.zone_lines = 0;
        self.particles.clear();
        self.callout = None;
        self.state = State::Playing;
    }

    fn fits(&self, p: &Active) -> bool {
        for (x, y) in p.cells() {
            if x < 0 || x >= W as i32 || y < 0 || y >= H as i32 {
                return false;
            }
            if self.board[y as usize][x as usize] != Cell::Empty {
                return false;
            }
        }
        true
    }

    fn ghost(&self) -> Active {
        let mut g = self.active;
        loop {
            let mut n = g;
            n.y += 1;
            if self.fits(&n) {
                g = n;
            } else {
                return g;
            }
        }
    }

    fn shift(&mut self, dx: i32) {
        let mut m = self.active;
        m.x += dx;
        if self.fits(&m) {
            self.active = m;
            self.on_move();
        }
    }

    fn rotate(&mut self, dir: i32) {
        let from = self.active.rot;
        let to = match dir {
            1 => from.cw(),
            -1 => from.ccw(),
            _ => from.flip(),
        };
        for &(dx, dy) in kicks(self.active.kind, from, to) {
            let mut c = self.active;
            c.rot = to;
            c.x += dx;
            c.y += dy;
            if self.fits(&c) {
                self.active = c;
                self.on_move();
                return;
            }
        }
    }

    fn on_move(&mut self) {
        let mut below = self.active;
        below.y += 1;
        if !self.fits(&below) && self.lock_resets < 15 {
            self.lock_t = 0.0;
            self.lock_resets += 1;
        }
    }

    fn hard_drop(&mut self, sfx: &mut Vec<u32>) {
        let g = self.ghost();
        let dist = (g.y - self.active.y).max(0) as u32;
        self.active = g;
        self.score += dist * 2;
        sfx.push(SFX_DROP);
        self.lock(sfx);
    }

    fn lock(&mut self, sfx: &mut Vec<u32>) {
        for (x, y) in self.active.cells() {
            if (0..W as i32).contains(&x) && (0..H as i32).contains(&y) {
                self.board[y as usize][x as usize] = Cell::Block(self.active.kind);
            }
        }

        if self.zone_active {
            let mut full = Vec::new();
            for y in 0..H {
                if self.board[y].iter().all(|c| matches!(c, Cell::Block(_))) {
                    full.push(y);
                }
            }
            if !full.is_empty() {
                self.zone_lines += full.len() as u32;
                let mut kept = Vec::new();
                let mut existing_z = 0usize;
                for y in 0..H {
                    if full.contains(&y) {
                        continue;
                    }
                    if self.board[y][0] == Cell::Zone {
                        existing_z += 1;
                    } else {
                        kept.push(self.board[y]);
                    }
                }
                let total_z = existing_z + full.len();
                let mut nb = [[Cell::Empty; W]; H];
                let mut dst = H;
                for _ in 0..total_z.min(H) {
                    dst -= 1;
                    nb[dst] = [Cell::Zone; W];
                }
                for row in kept.into_iter().rev() {
                    if dst == 0 {
                        break;
                    }
                    dst -= 1;
                    nb[dst] = row;
                }
                self.board = nb;
                sfx.push(SFX_CLEAR);
            }
        } else {
            let mut full = Vec::new();
            for y in 0..H {
                if self.board[y].iter().all(|c| *c != Cell::Empty) {
                    full.push(y);
                }
            }
            let cl = full.len() as u32;
            if cl > 0 {
                let th = self.theme();
                for &y in &full {
                    for x in 0..W {
                        let px = 110.0 + x as f32 * CELL as f32 + 5.0;
                        let py = 20.0 + (y.saturating_sub(VIS_START)) as f32 * CELL as f32 + 5.0;
                        let col = match self.board[y][x] {
                            Cell::Block(k) => th.pieces[k.idx()],
                            _ => th.zone,
                        };
                        for _ in 0..2 {
                            self.particles.push(Particle {
                                x: px,
                                y: py,
                                vx: (self.rng.next_f32() - 0.5) * 140.0,
                                vy: -30.0 - self.rng.next_f32() * 90.0,
                                col,
                                life: 0.45,
                            });
                        }
                    }
                }
                let mut nb = [[Cell::Empty; W]; H];
                let mut dst = H;
                for y in (0..H).rev() {
                    if !full.contains(&y) {
                        dst -= 1;
                        nb[dst] = self.board[y];
                    }
                }
                self.board = nb;
                self.lines += cl;
                self.level = 1 + self.lines / 10;
                self.combo += 1;
                let base = match cl {
                    1 => 100,
                    2 => 300,
                    3 => 500,
                    _ => 800,
                };
                self.score += base * self.level + (self.combo.max(0) as u32) * 50 * self.level;
                self.zone_charge = (self.zone_charge + cl as f32 * 14.0).min(100.0);
                let label = match cl {
                    1 => "SINGLE",
                    2 => "DOUBLE!",
                    3 => "TRIPLE!",
                    _ => "TETRIS!",
                };
                self.callout = Some((label.into(), if cl == 4 { th.zone } else { th.accent }, 1.2));
                sfx.push(SFX_CLEAR);
            } else {
                self.combo = -1;
            }
        }

        self.hold_used = false;
        let next = self.pop_next();
        self.active = Active::spawn(next);
        self.grav_t = 0.0;
        self.lock_t = 0.0;
        self.lock_resets = 0;
        if !self.fits(&self.active) {
            if self.zone_active {
                self.finish_zone(sfx);
            }
            if !self.fits(&self.active) {
                self.state = State::GameOver;
            }
        }
    }

    fn finish_zone(&mut self, sfx: &mut Vec<u32>) {
        self.zone_active = false;
        let cl = self.zone_lines;
        self.zone_lines = 0;
        let mut nb = [[Cell::Empty; W]; H];
        let mut dst = H;
        for y in (0..H).rev() {
            if self.board[y][0] != Cell::Zone && dst > 0 {
                dst -= 1;
                nb[dst] = self.board[y];
            }
        }
        self.board = nb;
        if cl > 0 {
            self.lines += cl;
            self.level = 1 + self.lines / 10;
            self.score += cl * cl * 250 * self.level;
            let th = self.theme();
            self.callout = Some((format!("ZONE +{cl}!"), th.zone, 1.5));
            sfx.push(SFX_WIN);
        }
    }

    pub fn key_press(&mut self, code: u32, sfx: &mut Vec<u32>) {
        if code == KEY_T {
            self.theme_idx = (self.theme_idx + 1) % THEMES.len();
            return;
        }
        match self.state {
            State::Title => {
                if code == KEY_ENTER || code == KEY_SPACE {
                    self.start();
                    sfx.push(SFX_POWERUP);
                }
            }
            State::Playing => match code {
                KEY_LEFT | KEY_A => self.shift(-1),
                KEY_RIGHT | KEY_D => self.shift(1),
                KEY_UP | KEY_X | KEY_W => self.rotate(1),
                KEY_Z => self.rotate(-1),
                KEY_F => self.rotate(2),
                KEY_SPACE => self.hard_drop(sfx),
                KEY_C => {
                    if !self.hold_used {
                        let cur = self.active.kind;
                        let nxt = self.hold.unwrap_or_else(|| self.pop_next());
                        self.hold = Some(cur);
                        self.hold_used = true;
                        self.active = Active::spawn(nxt);
                        self.lock_t = 0.0;
                    }
                }
                KEY_V | KEY_ENTER => {
                    if self.zone_active {
                        self.finish_zone(sfx);
                    } else if self.zone_charge >= 25.0 {
                        let dur = (self.zone_charge / 100.0) * 14.0;
                        self.zone_active = true;
                        self.zone_t = dur;
                        self.zone_max = dur;
                        self.zone_charge = 0.0;
                        self.zone_lines = 0;
                        let zc = self.theme().zone;
                        self.callout = Some(("ZONE OVERDRIVE!".into(), zc, 1.4));
                        sfx.push(SFX_POWERUP);
                    }
                }
                KEY_P => self.state = State::Paused,
                KEY_R => self.start(),
                _ => {}
            },
            State::Paused => {
                if code == KEY_P || code == KEY_SPACE || code == KEY_ENTER {
                    self.state = State::Playing;
                }
            }
            State::GameOver => {
                if code == KEY_ENTER || code == KEY_SPACE || code == KEY_R {
                    self.start();
                }
            }
        }
    }

    pub fn update(&mut self, dt: f32, held: u32, sfx: &mut Vec<u32>) {
        self.time += dt;
        for p in &mut self.particles {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 260.0 * dt;
            p.life -= dt;
        }
        self.particles.retain(|p| p.life > 0.0);

        if let Some((_, _, ref mut l)) = self.callout {
            *l -= dt;
            if *l <= 0.0 {
                self.callout = None;
            }
        }

        if self.state != State::Playing {
            return;
        }

        // Smooth DAS auto-repeat for held Left/Right
        let dir = if (held & (HELD_LEFT | HELD_A)) != 0 {
            -1
        } else if (held & (HELD_RIGHT | HELD_D)) != 0 {
            1
        } else {
            0
        };
        if dir != 0 {
            if dir != self.das_dir {
                self.das_dir = dir;
                self.das_t = 0.16;
            } else {
                self.das_t -= dt;
                if self.das_t <= 0.0 {
                    self.shift(dir);
                    self.das_t = 0.045;
                }
            }
        } else {
            self.das_dir = 0;
        }

        if self.zone_active {
            self.zone_t -= dt;
            if self.zone_t <= 0.0 {
                self.finish_zone(sfx);
            }
            return;
        }

        let soft = (held & (HELD_DOWN | HELD_S)) != 0;
        let mut below = self.active;
        below.y += 1;
        let grounded = !self.fits(&below);

        if grounded {
            self.lock_t += dt;
            if self.lock_t >= 0.5 {
                self.lock(sfx);
            }
        } else {
            let lvl = (self.level.saturating_sub(1)).min(19) as f32;
            let mut interval = (0.8 - lvl * 0.007).powf(lvl).max(0.02);
            if soft {
                interval = interval.min(0.04);
            }
            self.grav_t += dt;
            while self.grav_t >= interval {
                self.grav_t -= interval;
                let mut n = self.active;
                n.y += 1;
                if self.fits(&n) {
                    self.active = n;
                    if soft {
                        self.score += 1;
                    }
                } else {
                    break;
                }
            }
        }
    }

    pub fn render(&self, c: &mut Canvas) {
        let th = self.theme();
        c.clear(th.bg);

        let bx = 110;
        let by = 20;
        let bw = W as i32 * CELL;
        let bh = VIS_H as i32 * CELL;

        // Header
        c.text_centered(160, 6, "NEON TETRIS", if self.zone_active { th.zone } else { th.border }, 1);
        c.text(224, 6, th.name, Rgb(140, 155, 190), 1);

        // Board
        c.rect(bx, by, bw, bh, th.board);
        c.rect_outline(bx - 2, by - 2, bw + 4, bh + 4, if self.zone_active { th.zone } else { th.border });

        // Grid dots
        for y in 0..VIS_H {
            for x in 0..W {
                c.px(bx + x as i32 * CELL + 5, by + y as i32 * CELL + 5, Rgb(42, 50, 78));
            }
        }

        // Locked cells
        for vy in 0..VIS_H {
            let r = VIS_START + vy;
            for col in 0..W {
                match self.board[r][col] {
                    Cell::Block(k) => {
                        c.bevel_block(bx + col as i32 * CELL, by + vy as i32 * CELL, CELL, CELL, th.pieces[k.idx()]);
                    }
                    Cell::Zone => {
                        c.bevel_block(bx + col as i32 * CELL, by + vy as i32 * CELL, CELL, CELL, th.zone);
                    }
                    Cell::Empty => {}
                }
            }
        }

        // Ghost & Active
        if self.state == State::Playing || self.state == State::Paused {
            let col = th.pieces[self.active.kind.idx()];
            for (x, y) in self.ghost().cells() {
                if y >= VIS_START as i32 {
                    c.rect_outline(bx + x * CELL + 1, by + (y - VIS_START as i32) * CELL + 1, CELL - 2, CELL - 2, col.scale(0.55));
                }
            }
            for (x, y) in self.active.cells() {
                if y >= VIS_START as i32 {
                    c.bevel_block(bx + x * CELL, by + (y - VIS_START as i32) * CELL, CELL, CELL, col);
                }
            }
        }

        // Left Panel: HOLD + STATS + ZONE
        c.rect(12, 20, 88, 48, th.board);
        c.rect_outline(12, 20, 88, 48, th.border);
        c.text(20, 26, "HOLD [C]", Rgb(160, 175, 210), 1);
        if let Some(k) = self.hold {
            let col = if self.hold_used { th.pieces[k.idx()].scale(0.35) } else { th.pieces[k.idx()] };
            for (x, y) in local_cells(k, Rot::R0) {
                c.bevel_block(34 + x * 8, 38 + y * 8, 8, 8, col);
            }
        }

        c.rect(12, 78, 88, 74, th.board);
        c.rect_outline(12, 78, 88, 74, th.border);
        c.text(18, 86, "SCORE", Rgb(140, 155, 190), 1);
        c.text(18, 96, &format!("{}", self.score), Rgb(245, 248, 255), 1);
        c.text(18, 112, &format!("LVL {}", self.level), th.border, 1);
        c.text(18, 126, &format!("LNS {}", self.lines), Rgb(245, 248, 255), 1);

        c.rect(12, 162, 88, 58, th.board);
        c.rect_outline(12, 162, 88, 58, if self.zone_active || self.zone_charge >= 25.0 { th.zone } else { Rgb(90, 100, 130) });
        c.text(18, 170, "ZONE [V]", th.zone, 1);
        let zr = if self.zone_active { (self.zone_t / self.zone_max).clamp(0.0, 1.0) } else { self.zone_charge / 100.0 };
        c.rect(18, 184, 76, 10, Rgb(30, 36, 58));
        c.rect(18, 184, (76.0 * zr) as i32, 10, th.zone);
        c.text(18, 200, if self.zone_active { "ACTIVE!" } else if self.zone_charge >= 25.0 { "READY!" } else { "CHARGE" }, Rgb(240, 245, 255), 1);

        // Right Panel: NEXT 4 + THEME
        c.rect(220, 20, 88, 146, th.board);
        c.rect_outline(220, 20, 88, 146, th.border);
        c.text(228, 26, "NEXT", Rgb(160, 175, 210), 1);
        for (i, &k) in self.queue.iter().take(4).enumerate() {
            let col = th.pieces[k.idx()];
            for (x, y) in local_cells(k, Rot::R0) {
                c.bevel_block(242 + x * 8, 42 + i as i32 * 30 + y * 8, 8, 8, col);
            }
        }
        c.rect(220, 174, 88, 46, th.board);
        c.rect_outline(220, 174, 88, 46, Rgb(90, 100, 130));
        c.text(226, 182, "[T] THEME", th.accent, 1);
        c.text(226, 196, "[Z/X] ROT", Rgb(160, 175, 210), 1);
        c.text(226, 208, "[SPC] DROP", Rgb(160, 175, 210), 1);

        for p in &self.particles {
            c.rect(p.x as i32 - 1, p.y as i32 - 1, 3, 3, p.col);
        }

        if let Some((ref t, col, _)) = self.callout {
            c.text_centered(160, 34, t, col, 1);
        }

        match self.state {
            State::Title => {
                c.rect_alpha(52, 68, 216, 104, th.bg, 0.92);
                c.rect_outline(52, 68, 216, 104, th.accent);
                c.text_centered(160, 84, "NEON TETRIS", th.border, 2);
                c.text_centered(160, 112, "SRS - ZONE OVERDRIVE", th.zone, 1);
                c.text_centered(160, 138, "PRESS SPACE TO PLAY!", Rgb(245, 248, 255), 1);
            }
            State::Paused => {
                c.rect_alpha(70, 86, 180, 68, th.bg, 0.92);
                c.rect_outline(70, 86, 180, 68, th.zone);
                c.text_centered(160, 98, "PAUSED", th.zone, 2);
                c.text_centered(160, 126, "SPACE TO RESUME", Rgb(245, 248, 255), 1);
            }
            State::GameOver => {
                c.rect_alpha(54, 72, 212, 96, th.bg, 0.92);
                c.rect_outline(54, 72, 212, 96, th.accent);
                c.text_centered(160, 86, "GAME OVER", th.accent, 2);
                c.text_centered(160, 114, &format!("SCORE: {}", self.score), Rgb(245, 248, 255), 1);
                c.text_centered(160, 138, "SPACE TO PLAY AGAIN!", th.zone, 1);
            }
            _ => {}
        }
    }
}
