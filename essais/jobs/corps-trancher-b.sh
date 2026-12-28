mkdir -p out
seq 4466 4470 | xargs -P 4 -I{} bash -c "node tools/sondes/sol-260.mjs --corps --plans trancher --ecarts 0,4 --tailles 390x844,360x740,412x915 --graines {} > out/n-{}.txt"
cat out/n-*.txt > out/c-r3-corps-trancher-b.jsonl; wc -l out/c-*.jsonl; for f in out/c-*.jsonl; do echo "== $f"; node tools/sondes/sol-260.mjs --resumer $f; done
