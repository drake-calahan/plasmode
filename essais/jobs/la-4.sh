git apply essais/variante2.patch; mkdir -p out t; export TV=0.6; seq 4601 4620 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs lampe {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-la-4.jsonl
