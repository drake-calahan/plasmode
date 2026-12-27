mkdir -p out
seq 4101 4200 | xargs -P 4 -I{} bash -c "node tools/sondes/plans-contact.mjs --plans vivres --suit --graines {}-{} > out/p-{}.txt"; cat out/p-*.txt | grep '^{"plan' | sed 's/^{/{"job":"vivres-suit",/' > out/c-vivres-suit-4101.jsonl
