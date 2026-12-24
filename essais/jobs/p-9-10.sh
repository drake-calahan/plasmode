node tools/sondes/coeur-presse-s1.mjs --graines 9-10 --joueurs scripte,attendre,vivres --sortie out/c-presse-a-9-10.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --graines 9-10 --joueurs attendre3,trancher,assaut --sortie out/c-presse-b-9-10.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 9-10 --joueurs attendre,attendre3 --sortie out/c-expose-a-9-10.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 9-10 --joueurs vivres,trancher,assaut --sortie out/c-expose-b-9-10.jsonl > /dev/null &
wait
