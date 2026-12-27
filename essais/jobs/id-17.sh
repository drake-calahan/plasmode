mkdir -p out t; export TV=regle; seq 4601 4640 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs lampe {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-id-17.jsonl
