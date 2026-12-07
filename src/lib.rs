mod astro_buddies;
mod canvas;
mod hop_hero;
mod input;
mod neon_tetris;

use std::cell::RefCell;

use crate::astro_buddies::AstroBuddies;
use crate::canvas::{Canvas, FB_H, FB_W};
use crate::hop_hero::HopHero;
use crate::neon_tetris::NeonTetris;

struct Arcade {
    active_game: u32, // 0 = Hop Hero, 1 = Astro Buddies, 2 = Neon Tetris
    held_keys: u32,
    canvas: Canvas,
    sfx_queue: Vec<u32>,
    hop: HopHero,
    astro: AstroBuddies,
    tetris: NeonTetris,
}

impl Arcade {
    fn new(seed: u32) -> Self {
        Self {
            active_game: 0,
            held_keys: 0,
            canvas: Canvas::new(),
            sfx_queue: Vec::with_capacity(16),
            hop: HopHero::new(seed),
            astro: AstroBuddies::new(seed),
            tetris: NeonTetris::new(seed),
        }
    }
}

thread_local! {
    static ARCADE: RefCell<Option<Arcade>> = const { RefCell::new(None) };
}

#[unsafe(no_mangle)]
pub extern "C" fn init(seed: u32) {
    ARCADE.with(|cell| {
        let mut a = Arcade::new(seed);
        a.hop.render(&mut a.canvas);
        *cell.borrow_mut() = Some(a);
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn select_game(game_id: u32) {
    ARCADE.with(|cell| {
        if let Some(a) = cell.borrow_mut().as_mut() {
            a.active_game = game_id.min(2);
            a.held_keys = 0;
            a.sfx_queue.clear();
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn set_held(mask: u32) {
    ARCADE.with(|cell| {
        if let Some(a) = cell.borrow_mut().as_mut() {
            a.held_keys = mask;
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn key_press(code: u32) {
    ARCADE.with(|cell| {
        if let Some(a) = cell.borrow_mut().as_mut() {
            match a.active_game {
                0 => a.hop.key_press(code, &mut a.sfx_queue),
                1 => a.astro.key_press(code, &mut a.sfx_queue),
                _ => a.tetris.key_press(code, &mut a.sfx_queue),
            }
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn tick(dt: f32) {
    let dt = dt.clamp(0.0, 0.05);
    ARCADE.with(|cell| {
        if let Some(a) = cell.borrow_mut().as_mut() {
            match a.active_game {
                0 => {
                    a.hop.update(dt, a.held_keys, &mut a.sfx_queue);
                    a.hop.render(&mut a.canvas);
                }
                1 => {
                    a.astro.update(dt, a.held_keys, &mut a.sfx_queue);
                    a.astro.render(&mut a.canvas);
                }
                _ => {
                    a.tetris.update(dt, a.held_keys, &mut a.sfx_queue);
                    a.tetris.render(&mut a.canvas);
                }
            }
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn fb_ptr() -> *const u8 {
    ARCADE.with(|cell| {
        cell.borrow()
            .as_ref()
            .map(|a| a.canvas.rgba.as_ptr())
            .unwrap_or(core::ptr::null())
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn fb_w() -> u32 {
    FB_W as u32
}

#[unsafe(no_mangle)]
pub extern "C" fn fb_h() -> u32 {
    FB_H as u32
}

#[unsafe(no_mangle)]
pub extern "C" fn pop_sfx() -> u32 {
    ARCADE.with(|cell| {
        cell.borrow_mut()
            .as_mut()
            .and_then(|a| {
                if a.sfx_queue.is_empty() {
                    None
                } else {
                    Some(a.sfx_queue.remove(0))
                }
            })
            .unwrap_or(0)
    })
}
