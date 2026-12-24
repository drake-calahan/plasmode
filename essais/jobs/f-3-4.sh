node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 3-4 --joueurs scripte --json > out/c-fixe-s-3-4.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 3-4 --joueurs ecran --json > out/c-fixe-e-3-4.jsonl &
node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 3-4 > out/c-j238-contact-3-4.jsonl &
node tools/arene.mjs --critere J2-38 --lieu lampe --variante scripte --graines 3-4 > out/c-j238-lampe-3-4.jsonl &
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 3-4 > out/c-j238-detour-3-4.jsonl
