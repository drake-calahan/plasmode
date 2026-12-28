mkdir -p out; seq 4461 4480 | xargs -P 4 -I{} bash -c "node tools/sondes/sol-260.mjs --plans trancher --graines {} > out/l-{}.txt"
cat out/l-*.txt > out/c-r4-sol-trancher.jsonl; node tools/sondes/sol-260.mjs --resumer out/c-r4-sol-trancher.jsonl
