use crate::canvas::{Canvas, FB_H, FB_W, Rgb, Rng};
use crate::input::*;

const TILE: f32 = 16.0;
const GRAVITY: f32 = 420.0;
const JUMP_VY: f32 = -170.0;
const DJUMP_VY: f32 = -152.0;
const SPRING_VY: f32 = -285.0;
const STOMP_VY: f32 = -155.0;
const MAX_VX: f32 = 96.0;
const ACCEL_GROUND: f32 = 640.0;
const ACCEL_AIR: f32 = 480.0;
const FRIC_GROUND: f32 = 720.0;
const FRIC_AIR: f32 = 120.0;
const CLIMB_SPEED: f32 = 72.0;

const HUD_BG: Rgb = Rgb(18, 24, 48);
const WHITE: Rgb = Rgb(248, 250, 255);
const GOLD: Rgb = Rgb(255, 222, 65);
const HEART_RED: Rgb = Rgb(255, 70, 110);
const MINT: Rgb = Rgb(80, 240, 155);
const CYAN: Rgb = Rgb(80, 220, 255);
const ORANGE: Rgb = Rgb(255, 145, 50);

#[derive(Clone, Copy, PartialEq, Eq)]
enum Sky {
    Sunny,
    Cloud,
    Canyon,
    Twilight,
    Rainbow,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Tile {
    Air,
    Solid,
    Cloud,
    Vine,
    Spring,
    Goal,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum State {
    Title,
    Playing,
    Paused,
    LevelClear,
    Victory,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum EnemyKind {
    Slime,
    Hopper,
    MegaSlime,
}

struct LevelDef {
    name: &'static str,
    hint: &'static str,
    sky: Sky,
    rows: &'static [&'static str],
}

const LEVELS: [LevelDef; 8] = [
    LevelDef {
        name: "1: SUNNY MEADOW",
        hint: "RUN + JUMP! TAP SPACE TWICE TO DOUBLE JUMP!",
        sky: Sky::Sunny,
        rows: &[
            "........................................",
            "........................................",
            "......................***...............",
            ".....................=====..............",
            ".............***........................",
            "............=====...............*....F..",
            "......***....................=======####",
            ".....=====.......*....^..*..............",
            "..P..........*..====..#..===............",
            "########################################",
            "########################################",
        ],
    },
    LevelDef {
        name: "2: CLOUD CLIMB",
        hint: "CLIMB VINES WITH UP/DOWN + BOUNCE ON SPRINGS!",
        sky: Sky::Cloud,
        rows: &[
            "........................",
            "..........*..F..*.......",
            "........=========.......",
            "........................",
            "....***..........^......",
            "...=====.......=====....",
            "..............H.........",
            ".........*....H.........",
            ".......=====..H.........",
            "..............H.........",
            "..^...*.......H...***...",
            ".======.......========..",
            "....H...................",
            "....H........***........",
            "....H.......=====.......",
            "....H...................",
            "....H....*.........^....",
            "..========........====..",
            "..............***.......",
            ".............=====......",
            "......***...............",
            ".....=====....^.........",
            "..P..........====.......",
            "########################",
            "########################",
        ],
    },
    LevelDef {
        name: "3: BOUNCE CANYON",
        hint: "USE CHECKPOINTS, SPRINGS, AND DOUBLE JUMPS!",
        sky: Sky::Canyon,
        rows: &[
            "................................................",
            "................................................",
            "........................***.....................",
            ".......................=====....................",
            "..............***..................***..........",
            ".............=====.......H........=====.........",
            ".........................H......................",
            "......*..................H....*.............F...",
            "....=====.......^..C.....H..=====.....*..#######",
            "..P............######..===..........=====.......",
            "#########.....########............###...........",
            "#########.....########............###...........",
        ],
    },
    LevelDef {
        name: "4: SLIME GARDEN",
        hint: "JUMP ON TOP OF GREEN SLIMES TO BOUNCE THEM!",
        sky: Sky::Sunny,
        rows: &[
            "....................................................",
            "....................................................",
            "..................***...............................",
            ".................=====..............................",
            ".....................................***............",
            ".......***..........................=====...........",
            "......=====..............*....................*..F..",
            "........................===.......+.........########",
            "..P..........e...............C....e......e..........",
            "################...###################..############",
            "################...###################..############",
        ],
    },
    LevelDef {
        name: "5: VINE TOWER",
        hint: "CLIMB HIGH AND STOMP SLIMES ON THE CLOUDS!",
        sky: Sky::Cloud,
        rows: &[
            "............................",
            ".............*..F..*........",
            "...........=========........",
            "............................",
            ".....*.......e.......^......",
            "...=========###....=====....",
            "...................H........",
            ".............+.....H........",
            "........=========..H........",
            "...................H........",
            "..^...C.....e......H..***...",
            ".#################=======...",
            "....H.......................",
            "....H.........***...........",
            "....H........=====..........",
            "....H.......................",
            "....H.....e.........^.......",
            "..###########......====.....",
            ".................*..........",
            "..............=======.......",
            "......***...................",
            ".....=====........e.........",
            "..P............########.....",
            "############################",
            "############################",
        ],
    },
    LevelDef {
        name: "6: MUSHROOM VALLEY",
        hint: "WATCH FOR BOUNCY ORANGE HOPPERS!",
        sky: Sky::Canyon,
        rows: &[
            "........................................................",
            "........................................................",
            "....................***.................................",
            "...................=====................................",
            "..........................................***...........",
            ".........***....................*........=====..........",
            "........=====........H........=====.....................",
            ".....................H............................*..F..",
            "......e..........C...H....b..........+....e..b..########",
            "..P..####....^..#####H..#####...^..#####################",
            "###########..#########..#####..#########################",
            "###########..#########..#####..#########################",
        ],
    },
    LevelDef {
        name: "7: STARLIGHT PEAKS",
        hint: "CLIMB THE STARLIGHT MOUNTAIN TO THE SUMMIT!",
        sky: Sky::Twilight,
        rows: &[
            "..........................................",
            "...................................*..F...",
            ".................................#######..",
            ".....................***..................",
            "....................=====.....^...........",
            ".............e..............=====.........",
            "..........#######...........H.............",
            "......^.....................H...***.......",
            "....=====......*............H..=====......",
            "..............===......C....H.............",
            "......................######H......b......",
            ".............b..............############..",
            ".........########....^....................",
            "....................====..................",
            ".....H......*....................+........",
            ".....H....=====...............=======.....",
            ".....H...............e....................",
            ".....H...........########.................",
            "..P..H...*....................e...........",
            "###############.....#############.........",
            "###############.....#############.........",
        ],
    },
    LevelDef {
        name: "8: RAINBOW CASTLE",
        hint: "STOMP KING MEGA-SLIME 3 TIMES TO WIN!",
        sky: Sky::Rainbow,
        rows: &[
            "........................................................",
            "........................................................",
            "................................................*...F...",
            "..............................................#########.",
            "........................................^...............",
            ".........................***..........=====.............",
            "........................=====...........................",
            "........................................................",
            "..........***.....................*.......+.............",
            ".........=====.......H...........===....=====...........",
            ".....................H..................................",
            "......e..........C...H....b.................B...........",
            "..P..####....^..#####H..#####...^..#####################",
            "###########..#########..#####..#########################",
            "###########..#########..#####..#########################",
        ],
    },
];

struct Enemy {
    kind: EnemyKind,
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    hp: i32,
    hit_flash: f32,
    hop_timer: f32,
    alive: bool,
}

impl Enemy {
    fn size(&self) -> (f32, f32) {
        match self.kind {
            EnemyKind::Slime => (14.0, 12.0),
            EnemyKind::Hopper => (14.0, 14.0),
            EnemyKind::MegaSlime => (28.0, 24.0),
        }
    }
}

struct Item {
    x: f32,
    y: f32,
    is_heart: bool,
    taken: bool,
}

struct Checkpoint {
    x: f32,
    y: f32,
    active: bool,
}

struct Particle {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    col: Rgb,
    life: f32,
}

pub struct HopHero {
    pub state: State,
    level_idx: usize,
    sky: Sky,
    map_w: usize,
    map_h: usize,
    tiles: Vec<Vec<Tile>>,

    px: f32,
    py: f32,
    pvx: f32,
    pvy: f32,
    facing: i8,
    grounded: bool,
    climbing: bool,
    coyote: f32,
    jump_buf: f32,
    djump: bool,
    invuln: f32,
    hearts: i32,
    run_phase: f32,
    spawn_x: f32,
    spawn_y: f32,

    enemies: Vec<Enemy>,
    items: Vec<Item>,
    checkpoints: Vec<Checkpoint>,
    particles: Vec<Particle>,

    cam_x: f32,
    cam_y: f32,
    score: u32,
    stars: u32,
    total_stars: u32,
    time: f32,
    clear_timer: f32,
    banner: Option<(String, String, Rgb, f32)>,
    rng: Rng,
}

const HALF_W: f32 = 5.5;
const HERO_H: f32 = 15.0;

impl HopHero {
    pub fn new(seed: u32) -> Self {
        let mut g = Self {
            state: State::Title,
            level_idx: 0,
            sky: Sky::Sunny,
            map_w: 0,
            map_h: 0,
            tiles: Vec::new(),
            px: 32.0,
            py: 120.0,
            pvx: 0.0,
            pvy: 0.0,
            facing: 1,
            grounded: false,
            climbing: false,
            coyote: 0.0,
            jump_buf: 0.0,
            djump: true,
            invuln: 0.0,
            hearts: 5,
            run_phase: 0.0,
            spawn_x: 32.0,
            spawn_y: 120.0,
            enemies: Vec::new(),
            items: Vec::new(),
            checkpoints: Vec::new(),
            particles: Vec::new(),
            cam_x: 0.0,
            cam_y: 0.0,
            score: 0,
            stars: 0,
            total_stars: 0,
            time: 0.0,
            clear_timer: 0.0,
            banner: None,
            rng: Rng::new(seed),
        };
        g.load_level(0);
        g
    }

    fn load_level(&mut self, idx: usize) {
        let def = &LEVELS[idx.min(LEVELS.len() - 1)];
        self.level_idx = idx.min(LEVELS.len() - 1);
        self.sky = def.sky;
        self.map_h = def.rows.len();
        self.map_w = def.rows.iter().map(|r| r.len()).max().unwrap_or(16);
        self.tiles = vec![vec![Tile::Air; self.map_w]; self.map_h];
        self.enemies.clear();
        self.items.clear();
        self.checkpoints.clear();
        self.particles.clear();
        self.stars = 0;
        self.total_stars = 0;

        let mut sx = 2.0 * TILE;
        let mut sy = (self.map_h.saturating_sub(2) as f32) * TILE;

        for (ry, row) in def.rows.iter().enumerate() {
            for (rx, ch) in row.chars().enumerate() {
                let cx = (rx as f32 + 0.5) * TILE;
                let by = (ry as f32 + 1.0) * TILE;
                match ch {
                    '#' => self.tiles[ry][rx] = Tile::Solid,
                    '=' => self.tiles[ry][rx] = Tile::Cloud,
                    'H' => self.tiles[ry][rx] = Tile::Vine,
                    '^' => self.tiles[ry][rx] = Tile::Spring,
                    'F' => self.tiles[ry][rx] = Tile::Goal,
                    'P' => {
                        sx = cx;
                        sy = by;
                    }
                    '*' => {
                        self.total_stars += 1;
                        self.items.push(Item {
                            x: cx,
                            y: (ry as f32 + 0.5) * TILE,
                            is_heart: false,
                            taken: false,
                        });
                    }
                    '+' => {
                        self.items.push(Item {
                            x: cx,
                            y: (ry as f32 + 0.5) * TILE,
                            is_heart: true,
                            taken: false,
                        });
                    }
                    'C' => self.checkpoints.push(Checkpoint {
                        x: cx,
                        y: by,
                        active: false,
                    }),
                    'e' => self.enemies.push(Enemy {
                        kind: EnemyKind::Slime,
                        x: cx,
                        y: by,
                        vx: 26.0,
                        vy: 0.0,
                        hp: 1,
                        hit_flash: 0.0,
                        hop_timer: 0.0,
                        alive: true,
                    }),
                    'b' => self.enemies.push(Enemy {
                        kind: EnemyKind::Hopper,
                        x: cx,
                        y: by,
                        vx: 30.0,
                        vy: 0.0,
                        hp: 1,
                        hit_flash: 0.0,
                        hop_timer: 1.2,
                        alive: true,
                    }),
                    'B' => self.enemies.push(Enemy {
                        kind: EnemyKind::MegaSlime,
                        x: cx,
                        y: by,
                        vx: 32.0,
                        vy: 0.0,
                        hp: 3,
                        hit_flash: 0.0,
                        hop_timer: 2.0,
                        alive: true,
                    }),
                    _ => {}
                }
            }
        }

        self.px = sx;
        self.py = sy;
        self.spawn_x = sx;
        self.spawn_y = sy;
        self.pvx = 0.0;
        self.pvy = 0.0;
        self.facing = 1;
        self.grounded = false;
        self.climbing = false;
        self.coyote = 0.0;
        self.jump_buf = 0.0;
        self.djump = true;
        self.invuln = 0.0;
        self.snap_camera();
        self.banner = Some((def.name.into(), def.hint.into(), GOLD, 2.5));
    }

    fn tile_at(&self, tx: i32, ty: i32) -> Tile {
        if tx < 0 || ty < 0 || tx >= self.map_w as i32 || ty >= self.map_h as i32 {
            return Tile::Air;
        }
        self.tiles[ty as usize][tx as usize]
    }

    fn touching_vine(&self) -> bool {
        let tx = (self.px / TILE).floor() as i32;
        let t1 = ((self.py - HERO_H + 2.0) / TILE).floor() as i32;
        let t2 = ((self.py - 2.0) / TILE).floor() as i32;
        self.tile_at(tx, t1) == Tile::Vine || self.tile_at(tx, t2) == Tile::Vine
    }

    pub fn key_press(&mut self, code: u32, sfx: &mut Vec<u32>) {
        match self.state {
            State::Title => match code {
                KEY_UP | KEY_W => {
                    let n = LEVELS.len();
                    self.level_idx = (self.level_idx + n - 1) % n;
                    self.load_level(self.level_idx);
                }
                KEY_DOWN | KEY_S => {
                    self.level_idx = (self.level_idx + 1) % LEVELS.len();
                    self.load_level(self.level_idx);
                }
                KEY_ENTER | KEY_SPACE => {
                    self.score = 0;
                    self.hearts = 5;
                    self.load_level(self.level_idx);
                    self.state = State::Playing;
                    sfx.push(SFX_JUMP);
                }
                _ => {}
            },
            State::Playing => match code {
                KEY_SPACE => {
                    if self.climbing {
                        self.climbing = false;
                        self.pvy = JUMP_VY;
                        self.djump = true;
                        sfx.push(SFX_JUMP);
                    } else {
                        self.jump_buf = 0.14;
                    }
                }
                KEY_UP | KEY_W => {
                    if !self.touching_vine() {
                        self.jump_buf = 0.14;
                    }
                }
                KEY_P => self.state = State::Paused,
                KEY_R => {
                    let i = self.level_idx;
                    self.load_level(i);
                }
                KEY_M => self.state = State::Title,
                _ => {}
            },
            State::Paused => match code {
                KEY_P | KEY_SPACE | KEY_ENTER => self.state = State::Playing,
                KEY_M => self.state = State::Title,
                _ => {}
            },
            State::LevelClear => {}
            State::Victory => match code {
                KEY_ENTER | KEY_SPACE => {
                    self.level_idx = 0;
                    self.score = 0;
                    self.hearts = 5;
                    self.load_level(0);
                    self.state = State::Playing;
                }
                KEY_M => self.state = State::Title,
                _ => {}
            },
        }
    }

    pub fn update(&mut self, dt: f32, held: u32, sfx: &mut Vec<u32>) {
        self.time += dt;
        for p in &mut self.particles {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 180.0 * dt;
            p.life -= dt;
        }
        self.particles.retain(|p| p.life > 0.0);

        if self.state == State::LevelClear {
            self.clear_timer -= dt;
            if self.clear_timer <= 0.0 {
                if self.level_idx + 1 < LEVELS.len() {
                    self.load_level(self.level_idx + 1);
                    self.state = State::Playing;
                } else {
                    self.state = State::Victory;
                }
            }
            return;
        }

        if self.state == State::Victory {
            if ((self.time * 4.0) as i32) != (((self.time - dt) * 4.0) as i32) {
                let fx = self.cam_x + 40.0 + self.rng.next_f32() * (FB_W as f32 - 80.0);
                let fy = self.cam_y + 30.0 + self.rng.next_f32() * 90.0;
                self.spawn_fireworks(fx, fy, 20);
            }
            return;
        }

        if self.state != State::Playing {
            return;
        }

        if let Some((_, _, _, ref mut l)) = self.banner {
            *l -= dt;
            if *l <= 0.0 {
                self.banner = None;
            }
        }

        if self.invuln > 0.0 {
            self.invuln = (self.invuln - dt).max(0.0);
        }

        // Real simultaneous held-key horizontal control (works smoothly while jumping!)
        let move_left = (held & (HELD_LEFT | HELD_A)) != 0;
        let move_right = (held & (HELD_RIGHT | HELD_D)) != 0;
        let move_up = (held & (HELD_UP | HELD_W)) != 0;
        let move_down = (held & (HELD_DOWN | HELD_S)) != 0;

        let accel = if self.grounded { ACCEL_GROUND } else { ACCEL_AIR };
        let fric = if self.grounded { FRIC_GROUND } else { FRIC_AIR };

        if move_left && !move_right {
            self.pvx = (self.pvx - accel * dt).max(-MAX_VX);
            self.facing = -1;
        } else if move_right && !move_left {
            self.pvx = (self.pvx + accel * dt).min(MAX_VX);
            self.facing = 1;
        } else {
            if self.pvx > 0.0 {
                self.pvx = (self.pvx - fric * dt).max(0.0);
            } else if self.pvx < 0.0 {
                self.pvx = (self.pvx + fric * dt).min(0.0);
            }
        }

        // Vine climbing
        if self.touching_vine() && (move_up || move_down) {
            self.climbing = true;
            self.djump = true;
        }
        if self.climbing {
            if !self.touching_vine() {
                self.climbing = false;
            } else if move_up {
                self.pvy = -CLIMB_SPEED;
            } else if move_down {
                self.pvy = CLIMB_SPEED;
            } else {
                self.pvy = 0.0;
            }
        }

        // Coyote time + Jump buffer + Double Jump!
        if self.grounded {
            self.coyote = 0.16;
            self.djump = true;
        } else {
            self.coyote = (self.coyote - dt).max(0.0);
        }

        if self.jump_buf > 0.0 {
            if self.coyote > 0.0 {
                self.pvy = JUMP_VY;
                self.grounded = false;
                self.coyote = 0.0;
                self.jump_buf = 0.0;
                self.spawn_burst(self.px, self.py, WHITE, 6);
                sfx.push(SFX_JUMP);
            } else if self.djump {
                self.pvy = DJUMP_VY;
                self.djump = false;
                self.jump_buf = 0.0;
                self.spawn_burst(self.px, self.py, GOLD, 10);
                sfx.push(SFX_DJUMP);
            } else {
                self.jump_buf = (self.jump_buf - dt).max(0.0);
            }
        }

        if !self.climbing {
            self.pvy = (self.pvy + GRAVITY * dt).min(300.0);
        }

        // Integrate X & Y with tile collisions
        let nx = self.px + self.pvx * dt;
        self.move_x(nx);
        if self.pvx.abs() > 8.0 && self.grounded {
            self.run_phase += dt * 14.0;
        }

        let old_y = self.py;
        let ny = self.py + self.pvy * dt;
        self.move_y(old_y, ny);

        // Spring pad bounce
        let tx = (self.px / TILE).floor() as i32;
        let ty = ((self.py - 1.0) / TILE).floor() as i32;
        if self.tile_at(tx, ty) == Tile::Spring
            || (self.tile_at(tx, ty + 1) == Tile::Spring && self.grounded)
        {
            self.pvy = SPRING_VY;
            self.grounded = false;
            self.climbing = false;
            self.djump = true;
            self.spawn_burst(self.px, self.py, GOLD, 14);
            self.banner = Some(("BOING!".into(), "SUPER SPRING!".into(), GOLD, 0.9));
            sfx.push(SFX_SPRING);
        }

        // Gentle pit rescue
        let world_h = (self.map_h as f32) * TILE;
        if self.py > world_h + 24.0 {
            self.px = self.spawn_x;
            self.py = self.spawn_y;
            self.pvx = 0.0;
            self.pvy = -60.0;
            self.climbing = false;
            self.invuln = 1.5;
            self.spawn_burst(self.px, self.py, CYAN, 14);
            self.banner = Some(("WHOOPS!".into(), "TRY AGAIN, HERO!".into(), CYAN, 1.2));
            sfx.push(SFX_HURT);
        }

        self.update_enemies(dt, sfx);
        self.check_items(sfx);
        self.check_goal(sfx);
        self.update_camera(dt);
    }

    fn move_x(&mut self, target_x: f32) {
        let world_w = (self.map_w as f32) * TILE;
        let clamped = target_x.clamp(HALF_W + 1.0, world_w - HALF_W - 1.0);
        let t_top = ((self.py - HERO_H + 2.0) / TILE).floor() as i32;
        let t_bot = ((self.py - 1.5) / TILE).floor() as i32;

        if clamped > self.px {
            let rtx = ((clamped + HALF_W) / TILE).floor() as i32;
            for ty in t_top..=t_bot {
                if self.tile_at(rtx, ty) == Tile::Solid {
                    self.px = (rtx as f32) * TILE - HALF_W - 0.1;
                    self.pvx = 0.0;
                    return;
                }
            }
        } else if clamped < self.px {
            let ltx = ((clamped - HALF_W) / TILE).floor() as i32;
            for ty in t_top..=t_bot {
                if self.tile_at(ltx, ty) == Tile::Solid {
                    self.px = ((ltx + 1) as f32) * TILE + HALF_W + 0.1;
                    self.pvx = 0.0;
                    return;
                }
            }
        }
        self.px = clamped;
    }

    fn move_y(&mut self, old_y: f32, target_y: f32) {
        let ltx = ((self.px - HALF_W + 0.5) / TILE).floor() as i32;
        let rtx = ((self.px + HALF_W - 0.5) / TILE).floor() as i32;
        self.grounded = false;

        if target_y >= old_y {
            let bty = (target_y / TILE).floor() as i32;
            for tx in ltx..=rtx {
                let tile = self.tile_at(tx, bty);
                let top = (bty as f32) * TILE;
                if tile == Tile::Solid {
                    self.py = top;
                    self.pvy = 0.0;
                    self.grounded = true;
                    return;
                }
                if tile == Tile::Cloud && !self.climbing && old_y <= top + 3.0 {
                    self.py = top;
                    self.pvy = 0.0;
                    self.grounded = true;
                    return;
                }
            }
        } else {
            let tty = ((target_y - HERO_H) / TILE).floor() as i32;
            for tx in ltx..=rtx {
                if self.tile_at(tx, tty) == Tile::Solid {
                    self.py = ((tty + 1) as f32) * TILE + HERO_H + 0.1;
                    self.pvy = 0.0;
                    return;
                }
            }
        }
        self.py = target_y;
    }

    fn update_enemies(&mut self, dt: f32, sfx: &mut Vec<u32>) {
        let mut stomped = Vec::new();
        let mut bumped = false;

        for i in 0..self.enemies.len() {
            if !self.enemies[i].alive {
                continue;
            }
            if self.enemies[i].hit_flash > 0.0 {
                self.enemies[i].hit_flash = (self.enemies[i].hit_flash - dt).max(0.0);
            }
            let kind = self.enemies[i].kind;
            let (ew, eh) = self.enemies[i].size();
            let hw = ew * 0.5;

            if kind == EnemyKind::Hopper || kind == EnemyKind::MegaSlime {
                self.enemies[i].hop_timer -= dt;
                if self.enemies[i].hop_timer <= 0.0 && self.enemies[i].vy.abs() < 0.5 {
                    self.enemies[i].vy = if kind == EnemyKind::MegaSlime { -110.0 } else { -98.0 };
                    self.enemies[i].hop_timer = if kind == EnemyKind::MegaSlime { 2.2 } else { 1.6 };
                }
            }

            self.enemies[i].vy = (self.enemies[i].vy + GRAVITY * dt).min(240.0);
            let ny = self.enemies[i].y + self.enemies[i].vy * dt;
            let bty = (ny / TILE).floor() as i32;
            let ctx = (self.enemies[i].x / TILE).floor() as i32;
            let below = self.tile_at(ctx, bty);
            if self.enemies[i].vy >= 0.0 && (below == Tile::Solid || below == Tile::Cloud) {
                self.enemies[i].y = (bty as f32) * TILE;
                self.enemies[i].vy = 0.0;
            } else {
                self.enemies[i].y = ny;
            }

            let nx = self.enemies[i].x + self.enemies[i].vx * dt;
            let ahead_x = if self.enemies[i].vx > 0.0 { nx + hw } else { nx - hw };
            let atx = (ahead_x / TILE).floor() as i32;
            let body_ty = ((self.enemies[i].y - 4.0) / TILE).floor() as i32;
            let floor_ty = ((self.enemies[i].y + 2.0) / TILE).floor() as i32;
            let wall = atx < 0 || atx >= self.map_w as i32 || self.tile_at(atx, body_ty) == Tile::Solid;
            let fl = self.tile_at(atx, floor_ty);
            let ledge = self.enemies[i].vy.abs() < 0.5 && fl != Tile::Solid && fl != Tile::Cloud;

            if wall || ledge {
                self.enemies[i].vx = -self.enemies[i].vx;
            } else {
                self.enemies[i].x = nx;
            }

            let dx = (self.px - self.enemies[i].x).abs();
            let p_top = self.py - HERO_H;
            let e_top = self.enemies[i].y - eh;
            if dx < (HALF_W + hw - 1.0) && self.py > e_top && p_top < self.enemies[i].y {
                if self.pvy > 0.0 || self.py <= e_top + eh * 0.65 {
                    stomped.push(i);
                } else if self.invuln <= 0.0 {
                    bumped = true;
                }
            }
        }

        for idx in stomped {
            let ex = self.enemies[idx].x;
            let ey = self.enemies[idx].y - 5.0;
            let kind = self.enemies[idx].kind;
            self.enemies[idx].hp -= 1;
            self.enemies[idx].hit_flash = 0.2;
            self.pvy = STOMP_VY;
            self.grounded = false;
            self.djump = true;
            sfx.push(SFX_STOMP);

            if self.enemies[idx].hp <= 0 {
                self.enemies[idx].alive = false;
                self.score += match kind {
                    EnemyKind::Slime => 100,
                    EnemyKind::Hopper => 150,
                    EnemyKind::MegaSlime => 1000,
                };
                if kind == EnemyKind::MegaSlime {
                    self.spawn_fireworks(ex, ey, 36);
                    self.banner = Some(("KING MEGA-SLIME DEFEATED!".into(), "NOW REACH THE FLAG!".into(), GOLD, 2.4));
                    sfx.push(SFX_WIN);
                } else {
                    self.spawn_burst(ex, ey, MINT, 14);
                    self.banner = Some(("BOING! +100".into(), "NICE STOMP!".into(), MINT, 0.9));
                }
            } else {
                self.spawn_burst(ex, ey, ORANGE, 12);
                self.banner = Some((format!("STOMP! {} LEFT!", self.enemies[idx].hp), "BOUNCE AGAIN!".into(), GOLD, 1.0));
            }
        }

        if bumped && self.invuln <= 0.0 {
            self.invuln = 1.8;
            self.pvy = -100.0;
            self.pvx = -(self.facing as f32) * 70.0;
            self.hearts = (self.hearts - 1).max(0);
            self.spawn_burst(self.px, self.py - 8.0, HEART_RED, 12);
            sfx.push(SFX_HURT);
            if self.hearts <= 0 {
                self.hearts = 5;
                self.px = self.spawn_x;
                self.py = self.spawn_y;
                self.banner = Some(("TRY AGAIN!".into(), "HEARTS REFILLED!".into(), HEART_RED, 1.5));
            } else {
                self.banner = Some(("BONK! JUMP ON TOP!".into(), "YOU GOT THIS!".into(), ORANGE, 1.1));
            }
        }
    }

    fn check_items(&mut self, sfx: &mut Vec<u32>) {
        let mut picked = Vec::new();
        for it in &mut self.items {
            if !it.taken && (it.x - self.px).abs() <= 11.0 && (it.y - (self.py - 7.0)).abs() <= 12.0 {
                it.taken = true;
                picked.push((it.x, it.y, it.is_heart));
            }
        }
        for (x, y, heart) in picked {
            if heart {
                self.hearts = (self.hearts + 1).min(5);
                self.score += 100;
                self.spawn_burst(x, y, HEART_RED, 10);
                self.banner = Some(("EXTRA HEART!".into(), "+1 HEALTH".into(), HEART_RED, 1.1));
                sfx.push(SFX_POWERUP);
            } else {
                self.stars += 1;
                self.score += 50;
                self.spawn_burst(x, y, GOLD, 8);
                sfx.push(SFX_STAR);
            }
        }

        let mut cp_hit = None;
        for cp in &mut self.checkpoints {
            if !cp.active && (cp.x - self.px).abs() <= 12.0 && (cp.y - self.py).abs() <= 16.0 {
                cp.active = true;
                cp_hit = Some((cp.x, cp.y));
            }
        }
        if let Some((cx, cy)) = cp_hit {
            self.spawn_x = cx;
            self.spawn_y = cy;
            self.spawn_burst(cx, cy - 8.0, GOLD, 14);
            self.banner = Some(("CHECKPOINT!".into(), "PROGRESS SAVED!".into(), GOLD, 1.3));
            sfx.push(SFX_POWERUP);
        }
    }

    fn check_goal(&mut self, sfx: &mut Vec<u32>) {
        let tx = (self.px / TILE).floor() as i32;
        let ty = ((self.py - 6.0) / TILE).floor() as i32;
        if self.tile_at(tx, ty) == Tile::Goal {
            self.score += 500;
            self.spawn_fireworks(self.px, self.py - 10.0, 32);
            self.state = State::LevelClear;
            self.clear_timer = 1.9;
            self.banner = Some(("LEVEL COMPLETE!".into(), "AWESOME JUMPING!".into(), GOLD, 1.9));
            sfx.push(SFX_WIN);
        }
    }

    fn snap_camera(&mut self) {
        let max_x = ((self.map_w as f32) * TILE - FB_W as f32).max(0.0);
        let max_y = ((self.map_h as f32) * TILE - (FB_H as f32 - 20.0)).max(0.0);
        self.cam_x = (self.px - FB_W as f32 * 0.45).clamp(0.0, max_x);
        self.cam_y = (self.py - (FB_H as f32 - 20.0) * 0.6).clamp(0.0, max_y);
    }

    fn update_camera(&mut self, dt: f32) {
        let max_x = ((self.map_w as f32) * TILE - FB_W as f32).max(0.0);
        let max_y = ((self.map_h as f32) * TILE - (FB_H as f32 - 20.0)).max(0.0);
        let tx = (self.px - FB_W as f32 * 0.45).clamp(0.0, max_x);
        let ty = (self.py - (FB_H as f32 - 20.0) * 0.6).clamp(0.0, max_y);
        let s = (8.0 * dt).min(1.0);
        self.cam_x += (tx - self.cam_x) * s;
        self.cam_y += (ty - self.cam_y) * s;
    }

    fn spawn_burst(&mut self, x: f32, y: f32, col: Rgb, count: usize) {
        for _ in 0..count {
            let a = self.rng.next_f32() * core::f32::consts::TAU;
            let spd = 25.0 + self.rng.next_f32() * 65.0;
            self.particles.push(Particle {
                x,
                y,
                vx: a.cos() * spd,
                vy: a.sin() * spd - 35.0,
                col,
                life: 0.35 + self.rng.next_f32() * 0.3,
            });
        }
    }

    fn spawn_fireworks(&mut self, x: f32, y: f32, count: usize) {
        for i in 0..count {
            let a = (i as f32 / count as f32) * core::f32::consts::TAU;
            let spd = 35.0 + self.rng.next_f32() * 80.0;
            self.particles.push(Particle {
                x,
                y,
                vx: a.cos() * spd,
                vy: a.sin() * spd - 40.0,
                col: Rgb::rainbow(i as f32 * 0.45),
                life: 0.55 + self.rng.next_f32() * 0.4,
            });
        }
    }

    pub fn render(&self, c: &mut Canvas) {
        let (top, bot, dark) = match self.sky {
            Sky::Sunny => (Rgb(55, 165, 250), Rgb(170, 230, 255), false),
            Sky::Cloud => (Rgb(75, 145, 245), Rgb(235, 200, 248), false),
            Sky::Canyon => (Rgb(115, 75, 185), Rgb(255, 180, 120), false),
            Sky::Twilight => (Rgb(22, 24, 65), Rgb(80, 62, 138), true),
            Sky::Rainbow => (Rgb(42, 22, 88), Rgb(150, 68, 170), true),
        };
        c.fill_gradient_v(top, bot);

        // Background clouds or stars
        if dark {
            for i in 0..32 {
                let sx = ((i * 53 + 17) as f32 - self.cam_x * 0.2).rem_euclid(FB_W as f32) as i32;
                let sy = 24 + ((i * 29) % (FB_H - 60)) as i32;
                let tw = (self.time * 3.0 + i as f32).sin() * 0.5 + 0.5;
                c.rect(sx, sy, 2, 2, Rgb(140, 155, 210).lerp(WHITE, tw));
            }
        } else {
            for i in 0..6 {
                let cx = ((i * 68) as f32 - self.cam_x * 0.25 + self.time * 5.0)
                    .rem_euclid((FB_W + 40) as f32) as i32
                    - 20;
                let cy = 30 + (i as i32 * 23) % 70;
                c.rect(cx + 4, cy, 18, 6, WHITE);
                c.rect(cx, cy + 4, 26, 6, Rgb(235, 246, 255));
            }
        }

        let cx = self.cam_x.round() as i32;
        let cy = self.cam_y.round() as i32 - 20;

        let stx = (cx / 16 - 1).max(0);
        let etx = ((cx + FB_W as i32) / 16 + 1).min(self.map_w as i32 - 1);
        let sty = (cy / 16 - 1).max(0);
        let ety = ((cy + FB_H as i32) / 16 + 1).min(self.map_h as i32 - 1);

        for ty in sty..=ety {
            for tx in stx..=etx {
                let t = self.tile_at(tx, ty);
                if t == Tile::Air {
                    continue;
                }
                let sx = tx * 16 - cx;
                let sy = ty * 16 - cy;
                match t {
                    Tile::Solid => {
                        let grass = self.tile_at(tx, ty - 1) != Tile::Solid;
                        let (g, b, d) = match self.sky {
                            Sky::Rainbow => (Rgb(255, 120, 210), Rgb(120, 85, 175), Rgb(85, 55, 135)),
                            Sky::Twilight => (Rgb(95, 220, 175), Rgb(78, 72, 115), Rgb(52, 48, 82)),
                            Sky::Canyon => (Rgb(115, 210, 85), Rgb(185, 110, 65), Rgb(140, 75, 42)),
                            _ => (Rgb(75, 215, 95), Rgb(155, 102, 62), Rgb(115, 72, 42)),
                        };
                        c.rect(sx, sy, 16, 16, b);
                        c.rect(sx + 2, sy + 6, 4, 3, d);
                        c.rect(sx + 10, sy + 11, 4, 3, d);
                        if grass {
                            c.rect(sx, sy, 16, 4, g);
                            c.rect(sx, sy, 16, 2, g.lerp(WHITE, 0.25));
                        }
                    }
                    Tile::Cloud => {
                        c.rect(sx + 1, sy, 14, 5, WHITE);
                        c.rect(sx, sy + 2, 16, 5, Rgb(215, 238, 255));
                        c.rect(sx + 2, sy + 6, 12, 2, Rgb(165, 205, 245));
                    }
                    Tile::Vine => {
                        c.rect(sx + 6, sy, 4, 16, Rgb(45, 175, 80));
                        c.rect(sx + 7, sy, 2, 16, Rgb(85, 225, 115));
                        if ty % 2 == 0 {
                            c.rect(sx + 2, sy + 3, 4, 3, MINT);
                            c.rect(sx + 10, sy + 10, 4, 3, MINT);
                        } else {
                            c.rect(sx + 10, sy + 3, 4, 3, MINT);
                            c.rect(sx + 2, sy + 10, 4, 3, MINT);
                        }
                    }
                    Tile::Spring => {
                        c.rect(sx + 1, sy + 13, 14, 3, Rgb(140, 150, 170));
                        c.rect(sx + 4, sy + 9, 8, 4, GOLD);
                        c.rect(sx, sy + 5, 16, 4, HEART_RED);
                        c.rect(sx + 2, sy + 5, 12, 2, Rgb(255, 130, 155));
                    }
                    Tile::Goal => {
                        c.rect(sx + 3, sy - 16, 3, 32, GOLD);
                        c.rect(sx + 2, sy - 19, 5, 4, WHITE);
                        let w = ((self.time * 6.0).sin() * 2.0) as i32;
                        for r in 0..3 {
                            for col in 0..4 {
                                let fc = if (r + col) % 2 == 0 {
                                    Rgb::rainbow(self.time * 5.0 + col as f32)
                                } else {
                                    WHITE
                                };
                                c.rect(sx + 6 + col * 3, sy - 15 + r * 3 + if col > 1 { w } else { 0 }, 3, 3, fc);
                            }
                        }
                    }
                    Tile::Air => {}
                }
            }
        }

        // Checkpoints
        for cp in &self.checkpoints {
            let sx = cp.x.round() as i32 - cx;
            let sy = cp.y.round() as i32 - cy;
            c.rect(sx - 1, sy - 16, 2, 16, WHITE);
            let fc = if cp.active { GOLD } else { Rgb(175, 190, 215) };
            c.rect(sx + 1, sy - 16, 8, 6, fc);
        }

        // Items
        for it in &self.items {
            if it.taken {
                continue;
            }
            let bob = (self.time * 4.5 + it.x * 0.1).sin() * 2.5;
            let sx = it.x.round() as i32 - cx;
            let sy = (it.y + bob).round() as i32 - cy;
            if it.is_heart {
                c.rect(sx - 4, sy - 3, 3, 3, HEART_RED);
                c.rect(sx + 1, sy - 3, 3, 3, HEART_RED);
                c.rect(sx - 4, sy - 1, 8, 3, HEART_RED);
                c.rect(sx - 2, sy + 2, 4, 2, HEART_RED);
                c.rect(sx - 3, sy - 2, 2, 1, WHITE);
            } else {
                let col = GOLD.lerp(WHITE, ((self.time * 6.0 + it.x).sin() * 0.5 + 0.5) * 0.4);
                c.rect(sx - 1, sy - 4, 3, 9, col);
                c.rect(sx - 4, sy - 1, 9, 3, col);
                c.rect(sx - 1, sy - 1, 3, 3, WHITE);
            }
        }

        // Enemies
        for e in &self.enemies {
            if !e.alive {
                continue;
            }
            let sx = e.x.round() as i32 - cx;
            let sy = e.y.round() as i32 - cy;
            let fl = e.hit_flash > 0.0;
            match e.kind {
                EnemyKind::Slime => {
                    let b = if fl { WHITE } else { MINT };
                    let sq = if ((self.time * 4.0) as i32) % 2 == 0 { 0 } else { 2 };
                    c.rect(sx - 7, sy - 11 + sq, 14, 11 - sq, b);
                    c.rect(sx - 5, sy - 13 + sq, 10, 3, if fl { WHITE } else { Rgb(175, 255, 215) });
                    c.rect(sx - 4, sy - 9 + sq, 3, 3, WHITE);
                    c.rect(sx + 2, sy - 9 + sq, 3, 3, WHITE);
                    c.rect(sx - 3, sy - 8 + sq, 2, 2, HUD_BG);
                    c.rect(sx + 3, sy - 8 + sq, 2, 2, HUD_BG);
                }
                EnemyKind::Hopper => {
                    let cap = if fl { WHITE } else { ORANGE };
                    c.rect(sx - 7, sy - 14, 14, 7, cap);
                    c.rect(sx - 5, sy - 12, 3, 3, WHITE);
                    c.rect(sx + 2, sy - 12, 3, 3, WHITE);
                    c.rect(sx - 5, sy - 7, 10, 5, Rgb(255, 235, 195));
                    c.rect(sx - 3, sy - 6, 2, 2, HUD_BG);
                    c.rect(sx + 2, sy - 6, 2, 2, HUD_BG);
                    c.rect(sx - 5, sy - 2, 3, 2, cap);
                    c.rect(sx + 2, sy - 2, 3, 2, cap);
                }
                EnemyKind::MegaSlime => {
                    let b = if fl { WHITE } else { Rgb(85, 235, 135) };
                    c.rect(sx - 8, sy - 28, 16, 4, GOLD);
                    c.rect(sx - 8, sy - 31, 3, 3, GOLD);
                    c.rect(sx - 1, sy - 32, 3, 4, GOLD);
                    c.rect(sx + 5, sy - 31, 3, 3, GOLD);
                    c.rect(sx - 14, sy - 24, 28, 24, b);
                    c.rect(sx - 10, sy - 26, 20, 4, Rgb(185, 255, 205));
                    c.rect(sx - 8, sy - 18, 5, 5, WHITE);
                    c.rect(sx + 4, sy - 18, 5, 5, WHITE);
                    c.rect(sx - 6, sy - 16, 3, 3, HUD_BG);
                    c.rect(sx + 6, sy - 16, 3, 3, HUD_BG);
                    c.rect(sx - 4, sy - 10, 8, 3, HEART_RED);
                }
            }
        }

        // Hero (ALWAYS solidly drawn — zero flickering!)
        let hx = self.px.round() as i32 - cx;
        let hy = self.py.round() as i32 - cy;
        let cap = if self.invuln > 0.0 { GOLD } else { HEART_RED };
        let skin = Rgb(255, 220, 185);
        let suit = Rgb(55, 145, 255);
        // Red cap + visor
        c.rect(hx - 6, hy - 15, 12, 4, cap);
        c.rect(if self.facing > 0 { hx + 2 } else { hx - 8 }, hy - 13, 6, 2, cap);
        // Face + bright eye
        c.rect(hx - 5, hy - 11, 10, 5, skin);
        let ex = if self.facing > 0 { hx + 2 } else { hx - 4 };
        c.rect(ex, hy - 10, 2, 3, HUD_BG);
        // Blue hero outfit
        c.rect(hx - 5, hy - 6, 10, 4, suit);
        // Arms up when jumping!
        if !self.grounded {
            c.rect(hx - 7, hy - 10, 2, 4, skin);
            c.rect(hx + 5, hy - 10, 2, 4, skin);
        } else {
            c.rect(hx - 7, hy - 6, 2, 4, skin);
            c.rect(hx + 5, hy - 6, 2, 4, skin);
        }
        // Animated running shoes
        let step = if self.grounded && self.pvx.abs() > 8.0 {
            (self.run_phase.sin() * 2.0) as i32
        } else {
            0
        };
        c.rect(hx - 5 - step, hy - 2, 4, 2, GOLD);
        c.rect(hx + 1 + step, hy - 2, 4, 2, GOLD);

        // Particles
        for p in &self.particles {
            let sx = p.x.round() as i32 - cx;
            let sy = p.y.round() as i32 - cy;
            c.rect(sx - 1, sy - 1, 3, 3, p.col);
        }

        // Top HUD Bar
        c.rect(0, 0, FB_W as i32, 20, HUD_BG);
        c.rect(0, 19, FB_W as i32, 1, CYAN);
        for i in 0..5 {
            let col = if i < self.hearts { HEART_RED } else { Rgb(65, 75, 105) };
            c.rect(8 + i * 10, 6, 7, 7, col);
        }
        c.text_centered(FB_W as i32 / 2, 6, LEVELS[self.level_idx].name, GOLD, 1);
        let sc = format!("*{}/{}  {}", self.stars, self.total_stars, self.score);
        c.text(FB_W as i32 - (sc.len() as i32 * 6) - 6, 6, &sc, WHITE, 1);

        // Floating Banner
        if (self.state == State::Playing || self.state == State::LevelClear)
            && let Some((ref t, ref s, col, _)) = self.banner
        {
            c.rect_alpha(20, 26, FB_W as i32 - 40, 26, HUD_BG, 0.72);
            c.text_centered(FB_W as i32 / 2, 30, t, col, 1);
            c.text_centered(FB_W as i32 / 2, 41, s, WHITE, 1);
        }

        // Overlays
        match self.state {
            State::Title => {
                c.rect_alpha(24, 28, FB_W as i32 - 48, 192, HUD_BG, 0.90);
                c.rect_outline(24, 28, FB_W as i32 - 48, 192, GOLD);
                c.text_centered(FB_W as i32 / 2, 38, "HOP HERO", GOLD, 2);
                c.text_centered(FB_W as i32 / 2, 58, "PICK LEVEL (UP/DOWN):", CYAN, 1);
                for (i, l) in LEVELS.iter().enumerate() {
                    let sel = i == self.level_idx;
                    let tag = if i < 3 { " [COURSE]" } else { " [SLIMES]" };
                    let s = if sel {
                        format!("> {}{} <", l.name, tag)
                    } else {
                        format!("{}{}", l.name, tag)
                    };
                    c.text_centered(
                        FB_W as i32 / 2,
                        72 + i as i32 * 13,
                        &s,
                        if sel { GOLD } else { WHITE },
                        1,
                    );
                }
                let pulse = (self.time * 4.5).sin() > 0.0;
                c.text_centered(
                    FB_W as i32 / 2,
                    188,
                    "PRESS ENTER OR SPACE TO PLAY!",
                    if pulse { MINT } else { WHITE },
                    1,
                );
                c.text_centered(
                    FB_W as i32 / 2,
                    202,
                    "HOLD LEFT/RIGHT + SPACE TO JUMP!",
                    Rgb(160, 175, 215),
                    1,
                );
            }
            State::Paused => {
                c.rect_alpha(70, 80, 180, 76, HUD_BG, 0.92);
                c.rect_outline(70, 80, 180, 76, GOLD);
                c.text_centered(160, 92, "PAUSED", GOLD, 2);
                c.text_centered(160, 120, "SPACE: RESUME  M: MENU", WHITE, 1);
            }
            State::Victory => {
                c.rect_alpha(36, 54, 248, 128, HUD_BG, 0.92);
                c.rect_outline(36, 54, 248, 128, GOLD);
                c.text_centered(160, 68, "YOU BEAT HOP HERO!", GOLD, 1);
                c.text_centered(160, 88, "ALL 8 LEVELS COMPLETE!", MINT, 1);
                c.text_centered(160, 110, &format!("FINAL SCORE: {}", self.score), WHITE, 1);
                c.text_centered(160, 140, "SPACE: PLAY AGAIN  M: MENU", GOLD, 1);
            }
            _ => {}
        }
    }
}
