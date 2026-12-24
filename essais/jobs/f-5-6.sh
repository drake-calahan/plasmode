node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 5-6 --joueurs scripte --json > out/c-fixe-s-5-6.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 5-6 --joueurs ecran --json > out/c-fixe-e-5-6.jsonl &
for l in contact lampe; do node tools/arene.mjs --critere J2-38 --lieu $l --variante scripte --graines 5-6 > out/c-j238-$l-5-6.jsonl & done
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 5-6 > out/c-j238-detour-5-6.jsonl &
node tools/verif-dedale.mjs --variante complet --graines 5-6 > out/c-dedale-5-6.jsonl &
wait
