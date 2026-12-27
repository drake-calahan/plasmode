git apply essais/variante3.patch; mkdir -p out t; export TV=paie; seq 4601 4640 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs lampe {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-la-19.jsonl
