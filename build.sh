#!/usr/bin/env bash
# Kompilasi src/faktorial.cpp menjadi WebAssembly, lalu bungkus sebagai
# js/faktorial-wasm.js supaya index.html bisa dibuka langsung tanpa server.
# Butuh: clang++ dan wasm-ld (paket clang + lld).
set -euo pipefail
cd "$(dirname "$0")"
clang++ --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti \
        -Wl,--no-entry -o wasm/faktorial.wasm src/faktorial.cpp
python3 - <<'PY'
import base64
b = base64.b64encode(open("wasm/faktorial.wasm", "rb").read()).decode()
open("js/faktorial-wasm.js", "w").write(
    "/* Dibuat otomatis oleh build.sh dari src/faktorial.cpp. Jangan diedit manual. */\n"
    f'window.FAKTORIAL_WASM_B64="{b}";\n')
PY
echo "Selesai: wasm/faktorial.wasm dan js/faktorial-wasm.js diperbarui."
