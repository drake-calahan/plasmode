node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 3-4 --joueurs scripte --json > out/c-fixe-s-3-4.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 3-4 --joueurs ecran --json > out/c-fixe-e-3-4.jsonl &
for l in contact lampe; do node tools/arene.mjs --critere J2-38 --lieu $l --variante scripte --graines 3-4 > out/c-j238-$l-3-4.jsonl & done
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 3-4 > out/c-j238-detour-3-4.jsonl &
node tools/verif-dedale.mjs --variante complet --graines 3-4 > out/c-dedale-3-4.jsonl &
wait
