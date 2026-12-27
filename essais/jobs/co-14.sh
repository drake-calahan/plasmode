mkdir -p out t; seq 4661 4670 | xargs -P 4 -I{} bash -c "node tools/sondes/tenir-t35.mjs {}-{} --joueurs route,tenir2,faible --conseil > t/{}.jsonl"; cat t/*.jsonl > out/c-co-14.jsonl
