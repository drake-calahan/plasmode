mkdir -p out t; seq 4621 4640 | xargs -P 4 -I{} bash -c "node tools/sondes/rendre-t32.mjs detour {}-{} --ecran > t/{}.jsonl"; cat t/*.jsonl > out/c-re-5.jsonl
