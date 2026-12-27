mkdir -p out t; seq 4601 4612 | xargs -P 4 -I{} bash -c "node tools/sondes/dernier-pas-t35.mjs carmin {}-{} --appeler > t/{}.jsonl"; cat t/*.jsonl > out/c-ap-carmin-4601.jsonl
