mkdir -p out
seq 4201 4300 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans ordres  --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"ordres",/' > out/c-ordres-4201.jsonl
