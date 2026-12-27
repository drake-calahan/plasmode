mkdir -p out
for k in 0 5 10 15; do node tools/verif-dedale.mjs --variante inerte --graines $((21+k))-$((21+k+4)) --sortie out/a-$k.jsonl & done; wait
cat out/a-*.jsonl | node -e "require('fs').readFileSync(0,'utf8').trim().split('\n').forEach(l=>{const o=JSON.parse(l);console.log(JSON.stringify({variante:o.variante,graine:o.graine,issue:o.issue,tic:o.tic,avancement:o.avancement,empreinte:o.empreinte}))})" > out/x.txt; mv out/x.txt out/c-inerte.jsonl
