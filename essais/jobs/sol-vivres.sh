mkdir -p out
seq 4461 4480 | xargs -P 4 -I{} bash -c "node tools/sondes/sol-260.mjs  --plans vivres --graines {} > out/n-{}.txt"
cat out/n-*.txt > out/c-r3-sol-vivres.jsonl; wc -l out/c-*.jsonl; for f in out/c-*.jsonl; do echo "== $f"; node tools/sondes/sol-260.mjs --resumer $f; done
