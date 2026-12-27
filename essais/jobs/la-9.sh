git apply essais/variante2.patch; mkdir -p out t; export TV=repu; seq 4621 4640 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs lampe {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-la-9.jsonl
