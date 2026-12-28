mkdir -p out; seq 501 520 | xargs -P 4 -I{} bash -c "node tools/sondes/loupe-240.mjs --plans trancher --graines {} --ecarts 0,8 > out/l-{}.txt"
cat out/l-*.txt > out/c-r4-loupe-trancher.jsonl; node tools/sondes/loupe-240.mjs --resumer out/c-r4-loupe-trancher.jsonl
