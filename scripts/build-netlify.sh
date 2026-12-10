#!/usr/bin/env bash
set -euo pipefail

# Pin the compiler so local and hosted builds use the same WebAssembly toolchain.
sdk_version=4.0.21
sdk_dir="${NETLIFY_BUILD_BASE:-${HOME}/.cache}/battleship-emsdk"
if ! command -v em++ >/dev/null 2>&1; then
  if [ ! -f "$sdk_dir/emsdk" ]; then
    git clone --depth 1 --branch "$sdk_version" https://github.com/emscripten-core/emsdk.git "$sdk_dir"
  fi
  "$sdk_dir/emsdk" install "$sdk_version"
  "$sdk_dir/emsdk" activate "$sdk_version"
  source "$sdk_dir/emsdk_env.sh"
fi
make gui
