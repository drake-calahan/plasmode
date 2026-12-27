git apply essais/variante2.patch; mkdir -p out t; export TV=repu; seq 4601 4620 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs lampe {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-la-8.jsonl
