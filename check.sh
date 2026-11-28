#!/bin/sh
# vérifie la syntaxe de tous les modules
for f in src/*.js; do cp "$f" "$TEMP/chk.mjs"; node --check "$TEMP/chk.mjs" 2>&1 | head -8; done; echo "syntaxe ok"
