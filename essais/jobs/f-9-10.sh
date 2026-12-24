node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 9-10 --joueurs scripte --json > out/c-fixe-s-9-10.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 9-10 --joueurs ecran --json > out/c-fixe-e-9-10.jsonl &
for l in contact lampe; do node tools/arene.mjs --critere J2-38 --lieu $l --variante scripte --graines 9-10 > out/c-j238-$l-9-10.jsonl & done
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 9-10 > out/c-j238-detour-9-10.jsonl &
node tools/verif-dedale.mjs --variante complet --graines 9-10 > out/c-dedale-9-10.jsonl &
wait
