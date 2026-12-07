pub const FB_W: usize = 320;
pub const FB_H: usize = 240;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Rgb(pub u8, pub u8, pub u8);

impl Rgb {
    pub fn lerp(self, other: Rgb, t: f32) -> Rgb {
        let t = t.clamp(0.0, 1.0);
        Rgb(
            (self.0 as f32 + (other.0 as f32 - self.0 as f32) * t) as u8,
            (self.1 as f32 + (other.1 as f32 - self.1 as f32) * t) as u8,
            (self.2 as f32 + (other.2 as f32 - self.2 as f32) * t) as u8,
        )
    }

    pub fn scale(self, f: f32) -> Rgb {
        Rgb(
            ((self.0 as f32) * f).clamp(0.0, 255.0) as u8,
            ((self.1 as f32) * f).clamp(0.0, 255.0) as u8,
            ((self.2 as f32) * f).clamp(0.0, 255.0) as u8,
        )
    }

    pub fn rainbow(phase: f32) -> Rgb {
        let r = (phase.sin() * 0.5 + 0.5) * 255.0;
        let g = ((phase + 2.094).sin() * 0.5 + 0.5) * 255.0;
        let b = ((phase + 4.188).sin() * 0.5 + 0.5) * 255.0;
        Rgb(r as u8, g as u8, b as u8)
    }
}

pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u32) -> Self {
        let s = (seed as u64) ^ 0x9E37_79B9_7F4A_7C15;
        Self(if s == 0 { 0xCAFE_BABE_1234_5678 } else { s })
    }

    pub fn next_u64(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.0 = x;
        x.wrapping_mul(0x2545_F491_4F6C_DD1D)
    }

    pub fn next_f32(&mut self) -> f32 {
        ((self.next_u64() >> 40) as f32) / ((1u32 << 24) as f32)
    }
}

pub struct Canvas {
    pub rgba: Vec<u8>,
}

impl Canvas {
    pub fn new() -> Self {
        let mut rgba = vec![0u8; FB_W * FB_H * 4];
        for px in rgba.chunks_exact_mut(4) {
            px[3] = 255;
        }
        Self { rgba }
    }

    pub fn clear(&mut self, col: Rgb) {
        for px in self.rgba.chunks_exact_mut(4) {
            px[0] = col.0;
            px[1] = col.1;
            px[2] = col.2;
            px[3] = 255;
        }
    }

    pub fn fill_gradient_v(&mut self, top: Rgb, bot: Rgb) {
        for y in 0..FB_H {
            let col = top.lerp(bot, y as f32 / FB_H as f32);
            let row = y * FB_W * 4;
            for x in 0..FB_W {
                let i = row + x * 4;
                self.rgba[i] = col.0;
                self.rgba[i + 1] = col.1;
                self.rgba[i + 2] = col.2;
                self.rgba[i + 3] = 255;
            }
        }
    }

    #[inline]
    pub fn px(&mut self, x: i32, y: i32, col: Rgb) {
        if x >= 0 && y >= 0 && (x as usize) < FB_W && (y as usize) < FB_H {
            let i = (y as usize * FB_W + x as usize) * 4;
            self.rgba[i] = col.0;
            self.rgba[i + 1] = col.1;
            self.rgba[i + 2] = col.2;
            self.rgba[i + 3] = 255;
        }
    }

    #[inline]
    pub fn px_alpha(&mut self, x: i32, y: i32, col: Rgb, alpha: f32) {
        if x >= 0 && y >= 0 && (x as usize) < FB_W && (y as usize) < FB_H {
            let i = (y as usize * FB_W + x as usize) * 4;
            let a = alpha.clamp(0.0, 1.0);
            let inv = 1.0 - a;
            self.rgba[i] = (self.rgba[i] as f32 * inv + col.0 as f32 * a) as u8;
            self.rgba[i + 1] = (self.rgba[i + 1] as f32 * inv + col.1 as f32 * a) as u8;
            self.rgba[i + 2] = (self.rgba[i + 2] as f32 * inv + col.2 as f32 * a) as u8;
        }
    }

    pub fn rect(&mut self, x: i32, y: i32, w: i32, h: i32, col: Rgb) {
        let x0 = x.max(0);
        let y0 = y.max(0);
        let x1 = (x + w).min(FB_W as i32);
        let y1 = (y + h).min(FB_H as i32);
        for py in y0..y1 {
            let row = py as usize * FB_W * 4;
            for px in x0..x1 {
                let i = row + px as usize * 4;
                self.rgba[i] = col.0;
                self.rgba[i + 1] = col.1;
                self.rgba[i + 2] = col.2;
                self.rgba[i + 3] = 255;
            }
        }
    }

    pub fn rect_alpha(&mut self, x: i32, y: i32, w: i32, h: i32, col: Rgb, alpha: f32) {
        let x0 = x.max(0);
        let y0 = y.max(0);
        let x1 = (x + w).min(FB_W as i32);
        let y1 = (y + h).min(FB_H as i32);
        for py in y0..y1 {
            for px in x0..x1 {
                self.px_alpha(px, py, col, alpha);
            }
        }
    }

    pub fn rect_outline(&mut self, x: i32, y: i32, w: i32, h: i32, col: Rgb) {
        self.rect(x, y, w, 1, col);
        self.rect(x, y + h - 1, w, 1, col);
        self.rect(x, y, 1, h, col);
        self.rect(x + w - 1, y, 1, h, col);
    }

    pub fn bevel_block(&mut self, x: i32, y: i32, w: i32, h: i32, col: Rgb) {
        let hi = col.lerp(Rgb(255, 255, 255), 0.45);
        let sh = col.scale(0.55);
        self.rect(x, y, w, h, col);
        self.rect(x, y, w, 1, hi);
        self.rect(x, y, 1, h, hi);
        self.rect(x, y + h - 1, w, 1, sh);
        self.rect(x + w - 1, y, 1, h, sh);
    }

    pub fn circle_outline(&mut self, cx: i32, cy: i32, r: i32, col: Rgb) {
        let steps = (r * 8).max(16);
        for i in 0..steps {
            let a = (i as f32 / steps as f32) * core::f32::consts::TAU;
            let px = cx + (a.cos() * r as f32) as i32;
            let py = cy + (a.sin() * r as f32) as i32;
            self.px(px, py, col);
        }
    }

    /// Draws crisp 5x7 retro arcade text at `(x, y)` with integer `scale`.
    pub fn text(&mut self, x: i32, y: i32, s: &str, col: Rgb, scale: i32) {
        let mut cx = x;
        for ch in s.chars() {
            let glyph = glyph_5x7(ch.to_ascii_uppercase());
            for (row, &bits) in glyph.iter().enumerate() {
                for col_i in 0..5 {
                    if (bits >> (4 - col_i)) & 1 == 1 {
                        self.rect(
                            cx + col_i * scale,
                            y + (row as i32) * scale,
                            scale,
                            scale,
                            col,
                        );
                    }
                }
            }
            cx += 6 * scale;
        }
    }

    pub fn text_centered(&mut self, cy_x: i32, y: i32, s: &str, col: Rgb, scale: i32) {
        let w = (s.chars().count() as i32) * 6 * scale - scale;
        self.text(cy_x - w / 2, y, s, col, scale);
    }
}

fn glyph_5x7(c: char) -> [u8; 7] {
    match c {
        'A' => [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
        'B' => [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
        'C' => [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
        'D' => [0b11100, 0b10010, 0b10001, 0b10001, 0b10001, 0b10010, 0b11100],
        'E' => [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
        'F' => [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
        'G' => [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
        'H' => [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
        'I' => [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
        'J' => [0b00111, 0b00010, 0b00010, 0b00010, 0b10010, 0b10010, 0b01100],
        'K' => [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
        'L' => [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
        'M' => [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
        'N' => [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
        'O' => [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
        'P' => [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
        'Q' => [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
        'R' => [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
        'S' => [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
        'T' => [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
        'U' => [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
        'V' => [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
        'W' => [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
        'X' => [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
        'Y' => [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
        'Z' => [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
        '0' => [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
        '1' => [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
        '2' => [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
        '3' => [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
        '4' => [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
        '5' => [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
        '6' => [0b01110, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b01110],
        '7' => [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
        '8' => [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
        '9' => [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
        '!' => [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00000, 0b00100],
        ':' => [0b00000, 0b00100, 0b00100, 0b00000, 0b00100, 0b00100, 0b00000],
        '-' => [0b00000, 0b00000, 0b00000, 0b11111, 0b00000, 0b00000, 0b00000],
        '+' => [0b00000, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0b00000],
        '/' => [0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b00000, 0b00000],
        '.' => [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b01100, 0b01100],
        '*' => [0b00100, 0b10101, 0b01110, 0b11111, 0b01110, 0b10101, 0b00100],
        '>' => [0b10000, 0b01000, 0b00100, 0b00010, 0b00100, 0b01000, 0b10000],
        '<' => [0b00001, 0b00010, 0b00100, 0b01000, 0b00100, 0b00010, 0b00001],
        '(' => [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
        ')' => [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
        '[' => [0b01110, 0b01000, 0b01000, 0b01000, 0b01000, 0b01000, 0b01110],
        ']' => [0b01110, 0b00010, 0b00010, 0b00010, 0b00010, 0b00010, 0b01110],
        '%' => [0b11001, 0b11010, 0b00100, 0b01000, 0b10110, 0b00110, 0b00000],
        _ => [0, 0, 0, 0, 0, 0, 0],
    }
}
