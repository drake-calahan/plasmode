#!/bin/sh
# PLASMODE - lanceur pour Linux et macOS. Sert le jeu sur cette machine, puis ouvre le navigateur.
# Il faut Node.js ou Python 3, et un navigateur récent (Chrome, Chromium, Edge ou Firefox).
cd "$(dirname "$0")" || exit 1
PORT=47821
URL="http://127.0.0.1:$PORT/"
if command -v node >/dev/null 2>&1; then node server.js >/dev/null 2>&1 &
elif command -v python3 >/dev/null 2>&1; then python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
else echo "Il faut Node.js ou Python 3 pour servir le jeu. Sinon, joue en ligne : https://drake-calahan.github.io/plasmode/"; exit 1; fi
SRV=$!
sleep 1
FLAGS="--app=$URL --start-fullscreen --user-data-dir=$PWD/.profil --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required"
for B in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge brave-browser; do
  if command -v "$B" >/dev/null 2>&1; then "$B" $FLAGS >/dev/null 2>&1; kill "$SRV" 2>/dev/null; exit 0; fi
done
if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" $FLAGS >/dev/null 2>&1; kill "$SRV" 2>/dev/null; exit 0; fi
# pas de Chrome : le navigateur par défaut ; le serveur reste ouvert tant que cette fenêtre de terminal l'est
if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"; elif command -v open >/dev/null 2>&1; then open "$URL"; else echo "Ouvre $URL dans ton navigateur."; fi
echo "PLASMODE est servi sur $URL. Ferme ce terminal (ou Ctrl+C) quand tu as fini."
wait "$SRV"
