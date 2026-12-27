git apply essais/variante2.patch; mkdir -p out t; export TV=9; seq 4601 4620 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs contact {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-ct-11.jsonl
