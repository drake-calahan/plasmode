node tools/sondes/coeur-presse-s1.mjs --graines 7-8 --joueurs scripte,attendre,vivres --sortie out/c-presse-a-7-8.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --graines 7-8 --joueurs attendre3,trancher,assaut --sortie out/c-presse-b-7-8.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 7-8 --joueurs attendre,attendre3 --sortie out/c-expose-a-7-8.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 7-8 --joueurs vivres,trancher,assaut --sortie out/c-expose-b-7-8.jsonl > /dev/null &
wait
