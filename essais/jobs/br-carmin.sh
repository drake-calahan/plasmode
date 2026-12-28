mkdir -p out; seq 4482 4482 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-254.mjs --lieu carmin --plans assaut,vivres --graines {} --ecarts 0,4 > out/l-{}.txt"
cat out/l-*.txt > out/c-r4-bras-carmin.jsonl; node tools/sondes/bras-254.mjs --resumer out/c-r4-bras-carmin.jsonl
