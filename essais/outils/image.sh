# bash essais/outils/image.sh AVANT APRES LARGEUR HAUTEUR [options] : le coût de l'image (217-4), deux versions dans la même machine, tour à tour
mkdir -p /tmp/v-avant /tmp/v-apres
git fetch -q --depth 1 origin $1 && git archive FETCH_HEAD | tar -x -C /tmp/v-avant --exclude=docs || exit 1
git fetch -q --depth 1 origin $2 && git archive FETCH_HEAD | tar -x -C /tmp/v-apres --exclude=docs || exit 1
mkdir -p /tmp/pw && (cd /tmp/pw && npm init -y >/dev/null && npm i playwright-core >/dev/null 2>&1); L=$3; H=$4; shift 4
CHROME=$(command -v google-chrome) PLAYWRIGHT=/tmp/pw/x.js PLAYWRIGHT_NOM=playwright-core timeout 3000 node essais/outils/image-217.mjs /tmp/v-avant /tmp/v-apres essais/image/j-assaut-512-2397.json $L $H "$@" > out/c-image-$L.jsonl
