# ★ Rust Retro Arcade ★

Three zero-dependency retro games written in pure Rust and compiled directly to WebAssembly (`~123 KB` total!) with crisp 60 FPS pixel-art Canvas rendering and synthesized 8-bit Web Audio sound effects:

1. **🦘 Hop Hero** — Kid-friendly retro platformer with smooth midair control, Double Jump, vertical vine climbing, spring pads, 3 pure obstacle-course levels, and 5 ramping enemy levels featuring slow stompable Slimes, bouncy Hoppers, and King Mega-Slime!
2. **🚀 Astro Buddies (1P / 2P Co-Op)** — Retro pixel-art space adventure with Auto-Lasers, Star Mode (Easy 5+), Hero Mode (8+), and simultaneous **2-Player Co-Op** on one keyboard!
3. **🟦 Neon Tetris** — Modern Guideline Tetris with SRS wall kicks, Ghost piece, Hold, Next 4, Zone Overdrive, and 4 live-switchable RGB themes.

## Build & Run Locally

```bash
rustup target add wasm32-unknown-unknown
./build.sh
python3 -m http.server 8080 -d site
```
Then open `http://localhost:8080`.
