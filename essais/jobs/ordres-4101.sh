mkdir -p out
seq 4101 4200 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans ordres  --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"ordres",/' > out/c-ordres-4101.jsonl
