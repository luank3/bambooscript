#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.cargo/bin:$PATH"

echo "==> [1/4] Kiểm tra Rust & rustup..."
if ! command -v rustup >/dev/null 2>&1; then
  echo "Cài đặt Rust (rustup minimal)..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
  export PATH="$HOME/.cargo/bin:$PATH"
fi

echo "==> [2/4] Cài đặt target wasm32-unknown-unknown..."
rustup target add wasm32-unknown-unknown

echo "==> [3/4] Kiểm tra wasm-pack..."
if ! command -v wasm-pack >/dev/null 2>&1; then
  echo "Cài đặt wasm-pack prebuilt..."
  curl --proto '=https' --tlsv1.2 -sSf https://rustwasm.github.io/wasm-pack/installer/init.sh | sh
fi

echo "==> [4/4] Build bamboo-wasm và ứng dụng web..."
wasm-pack build crates/bamboo-wasm --target web --release --out-dir ../../web/src/wasm

cd web
npm ci
npm run build

echo "Hoàn tất build Cloudflare Pages tại web/dist!"
