#!/bin/bash
set -euo pipefail
cargo build --target wasm32-unknown-unknown --release
mkdir -p site
cp target/wasm32-unknown-unknown/release/rust_retro_arcade.wasm site/arcade.wasm
echo "Built site/arcade.wasm ($(ls -lh site/arcade.wasm | awk '{print $5}'))"
