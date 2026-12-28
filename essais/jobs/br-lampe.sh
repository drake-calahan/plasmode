mkdir -p out; seq 4479 4480 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-254.mjs --lieu lampe --plans assaut,vivres --graines {} --ecarts 0,4 > out/l-{}.txt"
cat out/l-*.txt > out/c-r4-bras-lampe.jsonl; node tools/sondes/bras-254.mjs --resumer out/c-r4-bras-lampe.jsonl
