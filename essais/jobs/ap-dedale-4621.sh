mkdir -p out t; seq 4621 4640 | xargs -P 4 -I{} bash -c "node tools/sondes/dernier-pas-t35.mjs dedale {}-{} --appeler  > t/{}.jsonl"; cat t/*.jsonl > out/c-ap-dedale-4621.jsonl
