mkdir -p out
seq 4101 4200 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans assaut  --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"assaut",/' > out/c-assaut-4101.jsonl
