mkdir -p out t; seq 4601 4620 | xargs -P 4 -I{} bash -c "node tools/sondes/dernier-pas-t35.mjs contact {}-{} --appeler  > t/{}.jsonl"; cat t/*.jsonl > out/c-ap-contact-4601.jsonl
