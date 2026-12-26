seq 211 220 | xargs -P 4 -I{} bash -c 'node tools/sondes/juger-194.mjs lampe {} --dire > out/j-{}.txt'
grep -h '"quoi"' out/j-*.txt > out/c-juge-lampe-211.jsonl; grep -hv '^{' out/j-*.txt | sort | jq -Rc '{ecart: .}' > out/c-ecarts-lampe-211.jsonl || true
