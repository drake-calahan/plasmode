mkdir -p out
seq 4101 4200 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans assaut --suit --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"assaut-suit",/' > out/c-assaut-suit-4101.jsonl
