mkdir -p out
seq 4101 4200 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans trancher  --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"trancher",/' > out/c-trancher-4101.jsonl
