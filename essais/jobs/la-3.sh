git apply essais/variante2.patch; mkdir -p out t; export TV=0.45; seq 4621 4640 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs lampe {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-la-3.jsonl
