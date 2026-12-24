node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 7-8 --joueurs scripte --json > out/c-fixe-s-7-8.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 7-8 --joueurs ecran --json > out/c-fixe-e-7-8.jsonl &
for l in contact lampe; do node tools/arene.mjs --critere J2-38 --lieu $l --variante scripte --graines 7-8 > out/c-j238-$l-7-8.jsonl & done
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 7-8 > out/c-j238-detour-7-8.jsonl &
node tools/verif-dedale.mjs --variante complet --graines 7-8 > out/c-dedale-7-8.jsonl &
wait
