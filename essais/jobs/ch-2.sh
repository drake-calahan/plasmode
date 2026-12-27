mkdir -p out t; seq 4611 4615 | xargs -P 4 -I{} bash -c "node essais/chemin.mjs {}-{} route,forte,faible,puis,tenir2,puisTenir2,tard,tardTenir2 > t/{}.jsonl"; cat t/*.jsonl > out/c-ch-2.jsonl
