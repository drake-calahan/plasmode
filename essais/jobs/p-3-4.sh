node tools/sondes/coeur-presse-s1.mjs --graines 3-4 --joueurs scripte,attendre,vivres --sortie out/c-presse-a-3-4.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --graines 3-4 --joueurs attendre3,trancher,assaut --sortie out/c-presse-b-3-4.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 3-4 --joueurs attendre,attendre3 --sortie out/c-expose-a-3-4.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 3-4 --joueurs vivres,trancher,assaut --sortie out/c-expose-b-3-4.jsonl > /dev/null &
wait
