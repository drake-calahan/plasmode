node tools/sondes/coeur-presse-s1.mjs --graines 1-2 --joueurs scripte,attendre,vivres --sortie out/c-presse-a-1-2.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --graines 1-2 --joueurs attendre3,trancher,assaut --sortie out/c-presse-b-1-2.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 1-2 --joueurs attendre,attendre3 --sortie out/c-expose-a-1-2.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 1-2 --joueurs vivres,trancher,assaut --sortie out/c-expose-b-1-2.jsonl > /dev/null &
wait
