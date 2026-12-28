mkdir -p out; seq 4461 4464 | xargs -P 4 -I{} bash -c "node tools/sondes/sol-260.mjs --lieux --plans trancher --graines {} --ecarts 0,4 --tailles 390x844,360x740,412x915 > out/l-{}.txt"
cat out/l-*.txt > out/c-r1-lieux-trancher.jsonl; wc -l out/c-r1-lieux-trancher.jsonl; node tools/sondes/sol-260.mjs --resumer out/c-r1-lieux-trancher.jsonl
