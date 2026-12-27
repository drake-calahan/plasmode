mkdir -p out t; seq 4601 4620 | xargs -P 4 -I{} bash -c "node tools/sondes/rendre-t32.mjs carmin {}-{} --ecran > t/{}.jsonl"; cat t/*.jsonl > out/c-re-2.jsonl
