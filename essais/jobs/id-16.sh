mkdir -p out t; export TV=regle; seq 4601 4620 | xargs -P 4 -I{} bash -c "node essais/lampe.mjs contact {}-{} > t/{}.jsonl"; cat t/*.jsonl > out/c-id-16.jsonl
