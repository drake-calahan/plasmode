mkdir -p out
seq 4201 4300 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans attendre3  --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"attendre3",/' > out/c-attendre3-4201.jsonl
