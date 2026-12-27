mkdir -p out t; seq 4621 4640 | xargs -P 4 -I{} bash -c "node tools/sondes/rendre-t32.mjs carmin {}-{} --ecran > t/{}.jsonl"; cat t/*.jsonl > out/c-re-3.jsonl
