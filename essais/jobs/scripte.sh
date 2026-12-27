mkdir -p out
for v in complet route; do node tools/verif-dedale.mjs --variante $v --graines 1-5 --sortie out/a-$v.jsonl & node tools/verif-dedale.mjs --variante $v --graines 6-10 --sortie out/b-$v.jsonl & done; wait
cat out/a-*.jsonl out/b-*.jsonl | node -e "require('fs').readFileSync(0,'utf8').trim().split('\n').forEach(l=>{const o=JSON.parse(l);delete o.tresor;delete o.suivi;console.log(JSON.stringify(o).slice(0,1500))})" > out/c-scripte.txt; mv out/c-scripte.txt out/c-scripte.jsonl
