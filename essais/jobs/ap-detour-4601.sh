mkdir -p out t; seq 4601 4620 | xargs -P 4 -I{} bash -c "node tools/sondes/dernier-pas-t35.mjs detour {}-{} --appeler > t/{}.jsonl"; cat t/*.jsonl > out/c-ap-detour-4601.jsonl
