node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 5-6 --joueurs scripte --json > out/c-fixe-s-5-6.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 5-6 --joueurs ecran --json > out/c-fixe-e-5-6.jsonl &
node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 5-6 > out/c-j238-contact-5-6.jsonl &
node tools/arene.mjs --critere J2-38 --lieu lampe --variante scripte --graines 5-6 > out/c-j238-lampe-5-6.jsonl &
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 5-6 > out/c-j238-detour-5-6.jsonl
