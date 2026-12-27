mkdir -p out t; seq 4621 4640 | xargs -P 4 -I{} bash -c "node tools/sondes/tenir-t35.mjs {}-{} --joueurs puisTenir2,tardTenir2,forteTenir2 > t/{}.jsonl"; cat t/*.jsonl > out/c-va-19.jsonl
