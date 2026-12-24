node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 7-8 --joueurs scripte --json > out/c-fixe-s-7-8.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 7-8 --joueurs ecran --json > out/c-fixe-e-7-8.jsonl &
node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 7-8 > out/c-j238-contact-7-8.jsonl &
node tools/arene.mjs --critere J2-38 --lieu lampe --variante scripte --graines 7-8 > out/c-j238-lampe-7-8.jsonl &
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 7-8 > out/c-j238-detour-7-8.jsonl
