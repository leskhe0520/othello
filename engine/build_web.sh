#!/bin/sh
# engine.wasm 을 만든다. clang 과 wasm-ld 만 있으면 된다.
cd "$(dirname "$0")"
clang --target=wasm32 -O3 -msimd128 -mbulk-memory -ffast-math -ffreestanding -fno-builtin-memset -nostdlib -w -fvisibility=hidden othello.c -o engine.wasm \
 -Wl,--no-entry,--strip-all,-z,stack-size=1048576,--initial-memory=33554432 $(for f in init clear result evalnow go solveTo legal_lo legal_hi;do printf ' -Wl,--export=%s' $f;done)
ls -l engine.wasm
