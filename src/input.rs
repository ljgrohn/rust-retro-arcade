// Held key bitmask (simultaneous keys from browser keydown/keyup!)
pub const HELD_LEFT: u32 = 1 << 0;
pub const HELD_RIGHT: u32 = 1 << 1;
pub const HELD_UP: u32 = 1 << 2;
pub const HELD_DOWN: u32 = 1 << 3;
pub const HELD_SPACE: u32 = 1 << 4;
pub const HELD_A: u32 = 1 << 5;
pub const HELD_D: u32 = 1 << 6;
pub const HELD_W: u32 = 1 << 7;
pub const HELD_S: u32 = 1 << 8;

// Edge-triggered key codes
pub const KEY_LEFT: u32 = 1;
pub const KEY_RIGHT: u32 = 2;
pub const KEY_UP: u32 = 3;
pub const KEY_DOWN: u32 = 4;
pub const KEY_SPACE: u32 = 5;
pub const KEY_ENTER: u32 = 6;
pub const KEY_A: u32 = 7;
pub const KEY_D: u32 = 8;
pub const KEY_W: u32 = 9;
pub const KEY_S: u32 = 10;
pub const KEY_Z: u32 = 11;
pub const KEY_X: u32 = 12;
pub const KEY_C: u32 = 13;
pub const KEY_V: u32 = 14;
pub const KEY_F: u32 = 15;
pub const KEY_T: u32 = 16;
pub const KEY_P: u32 = 17;
pub const KEY_R: u32 = 18;
pub const KEY_M: u32 = 19;
pub const KEY_1: u32 = 20;
pub const KEY_2: u32 = 21;
pub const KEY_3: u32 = 22;

// Sound effect IDs popped by JavaScript Web Audio synth
pub const SFX_JUMP: u32 = 1;
pub const SFX_DJUMP: u32 = 2;
pub const SFX_SPRING: u32 = 3;
pub const SFX_STAR: u32 = 4;
pub const SFX_STOMP: u32 = 5;
pub const SFX_HURT: u32 = 6;
pub const SFX_WIN: u32 = 7;
pub const SFX_LASER: u32 = 8;
pub const SFX_BOOM: u32 = 9;
pub const SFX_POWERUP: u32 = 10;
pub const SFX_DROP: u32 = 11;
pub const SFX_CLEAR: u32 = 12;
