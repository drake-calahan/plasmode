mkdir -p out
seq 4201 4300 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans vivres  --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"vivres",/' > out/c-vivres-4201.jsonl
