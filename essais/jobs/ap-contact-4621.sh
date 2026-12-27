mkdir -p out t; seq 4621 4640 | xargs -P 4 -I{} bash -c "node tools/sondes/dernier-pas-t35.mjs contact {}-{} --appeler  > t/{}.jsonl"; cat t/*.jsonl > out/c-ap-contact-4621.jsonl
