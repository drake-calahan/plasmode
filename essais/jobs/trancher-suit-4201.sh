mkdir -p out
seq 4201 4300 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans trancher --suit --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"trancher-suit",/' > out/c-trancher-suit-4201.jsonl
