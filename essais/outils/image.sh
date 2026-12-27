# bash essais/outils/image.sh AVANT APRES LARGEUR HAUTEUR NOM [options d'image-217.mjs] : le coût de l'image (217-4), deux versions dans la même machine, tour à tour. SHA entiers.
mkdir -p /tmp/v-avant /tmp/v-apres
git fetch -q --depth 1 origin $1 && git archive FETCH_HEAD | tar -x -C /tmp/v-avant --exclude=docs || exit 1
git fetch -q --depth 1 origin $2 && git archive FETCH_HEAD | tar -x -C /tmp/v-apres --exclude=docs || exit 1
mkdir -p /tmp/pw && (cd /tmp/pw && npm init -y >/dev/null && npm i playwright-core >/dev/null 2>&1)
export CHROME=$(command -v google-chrome) PLAYWRIGHT=/tmp/pw/x.js PLAYWRIGHT_NOM=playwright-core
L=$3; H=$4; N=$5; shift 5
timeout 3000 node essais/outils/image-217.mjs /tmp/v-avant /tmp/v-apres essais/image/j-assaut-512-2397.json $L $H "$@" > out/c-image-$N.jsonl; cat out/c-image-$N.jsonl
