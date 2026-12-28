mkdir -p out; seq 4481 4481 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-254.mjs --lieu detour --plans assaut,vivres --graines {} --ecarts 0,4 > out/l-{}.txt"
cat out/l-*.txt > out/c-r4-bras-detour.jsonl; node tools/sondes/bras-254.mjs --resumer out/c-r4-bras-detour.jsonl
