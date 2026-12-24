node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 1-2 --joueurs scripte --json > out/c-fixe-s-1-2.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 1-2 --joueurs ecran --json > out/c-fixe-e-1-2.jsonl &
for l in contact lampe; do node tools/arene.mjs --critere J2-38 --lieu $l --variante scripte --graines 1-2 > out/c-j238-$l-1-2.jsonl & done
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 1-2 > out/c-j238-detour-1-2.jsonl &
node tools/verif-dedale.mjs --variante complet --graines 1-2 > out/c-dedale-1-2.jsonl &
wait
