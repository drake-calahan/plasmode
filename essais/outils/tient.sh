# les 702 mercis de 260 d, le joueur ne choisit jamais : bash essais/outils/tient.sh COMMIT K N (la tranche K sur N, 4 processus)
C=$1; K=$2; N=$3
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/lieu/. /tmp/autre/; node /tmp/autre/tools/sondes/poser-lieu.mjs "" || exit 1
node -e "const f='/tmp/autre/tools/sondes/joueurs-207.mjs',{readFileSync:r,writeFileSync:w}=require('fs');let s=r(f,'utf8');const a=\"m.traite = v.tic; sortie.push({ type: 'traiter', cible: AZUR, acte: 'epargner' });\";if(s.split(a).length!==2)throw new Error('motif');w(f,s.replace(a,'m.traite = v.tic; continue;'))" || exit 1
for k in 0 1 2 3; do node essais/tient/tient.mjs $((4 * (K - 1) + k)) $((4 * N)) > "out/c-tient-$K-$k.jsonl" & done; wait; cat out/c-tient-*.jsonl; wc -l out/c-tient-*.jsonl
