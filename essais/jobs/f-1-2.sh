node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 1-2 --joueurs scripte --json > out/c-fixe-s-1-2.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 1-2 --joueurs ecran --json > out/c-fixe-e-1-2.jsonl &
node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 > out/c-j238-contact-1-2.jsonl &
node tools/arene.mjs --critere J2-38 --lieu lampe --variante scripte --graines 1-2 > out/c-j238-lampe-1-2.jsonl &
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 1-2 > out/c-j238-detour-1-2.jsonl
