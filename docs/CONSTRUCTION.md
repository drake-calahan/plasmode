# PLASMODE : construire, publier, livrer

Le jeu n'a aucune dépendance : pas de `npm install`, pas de moteur, pas d'étape de compilation. « Construire » veut dire vérifier le code, fabriquer les icônes, assembler le site installable et le paquet à jouer. Il suffit de Node.js 20 ou plus récent.

## Les commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm start` | Sert le dossier sur http://127.0.0.1:47821 (c'est ce que fait `Jouer.bat`). |
| `npm run verifier` | Vérifie la syntaxe de tous les modules, refuse tout import d'une adresse extérieure, et contrôle que le manuel, le LISEZMOI et le README annoncent le même nombre d'actes et de lieux que le jeu. |
| `node tools/docs.mjs --ecrire` | Réécrit dans le manuel le tableau des actes et des lieux à partir de `src/levels.js`. À lancer après tout ajout ou renommage de lieu. |
| `npm run construire` | Vérifie, refait les icônes, écrit `dist/web` et `dist/plasmode-<version>`. |
| `npm run paquet` | Fait en plus `dist/plasmode-<version>.zip`. |
| `npm test` | Joue tous les essais de la v2 (`tests/`). Six échecs sont admis : voir `docs/REPRISE.md`. |

## Ce qui sort de la construction

- `dist/web` : le site tel qu'il est publié. Il contient `sw.js`, le service worker fabriqué à partir de `tools/sw.modele.js` : la liste des fichiers à garder hors connexion et un nom de cache qui porte l'empreinte du contenu. Le moindre fichier changé donne un nouveau nom, donc une mise à jour sur les appareils où le jeu est installé. Dans la v2, elle s'applique dès que la page est ouverte : sur la carte de titre, la page se recharge sur la nouvelle version ; en partie, elle attend le lancement suivant (`src/jeu/mise-a-jour.js` ; preuve dans un vrai navigateur : `tools/sondes/mise-a-jour.mjs`).
- `dist/plasmode-<version>` : le paquet à jouer sur un PC. Le jeu, `Jouer.bat`, `jouer.sh`, `server.js`, `tools/serveur.ps1` (serveur de secours quand Node.js est absent), `LISEZMOI.md`, `docs/MANUEL.md`.

## L'automatisation (GitHub Actions)

| Fichier | Déclencheur | Effet |
|---|---|---|
| `.github/workflows/verification.yml` | chaque envoi, chaque demande de fusion | `npm run verifier` puis `npm run construire` |
| `.github/workflows/publication.yml` | chaque envoi sur `main`, ou à la main (Actions, « Publication du site », branche `main`) | construit `dist/web` et le publie sur GitHub Pages : https://drake-calahan.github.io/plasmode/ ; y joint la branche `v2` sous `/v2/` |
| `.github/workflows/version.yml` | chaque étiquette de la forme `v1.2.3` | construit le paquet, crée la version GitHub et y attache `plasmode-<version>.zip` |
| `.github/workflows/version.yml` | chaque étiquette de la forme `v2.0.0-avant.1` | la même chose, en avant-version : la « dernière version » du dépôt ne change pas |
| `.github/workflows/batteries-j3.yml`, `essais.yml` | chaque envoi sur `batteries/**` ou `essais/**` | joue des parties en nombre dans une copie jetable, jamais fusionnée |
| `.github/workflows/batteries.yml`, `moteurs.yml` | voir l'en-tête de chaque fichier | les batteries du jalon 2 ; le même calcul comparé d'un navigateur à l'autre |

Réglage à faire une seule fois dans le dépôt : Settings, Pages, Source : « GitHub Actions ».

## Publier une nouvelle version

1. Monte le numéro dans `package.json` (`version`).
2. `npm run construire` en local, puis un essai (voir plus bas).
3. Valide, envoie sur `main` : le site se met à jour seul.
4. Étiquette et envoie l'étiquette : `git tag v1.1.0` puis `git push origin v1.1.0`. La version et son archive se créent seules.

Une version de la 2.0 à l'essai : fusionner dans `v2`, puis lancer « Publication du site » à la main sur `main`. Le site se contrôle avec `tools/banc/site.mjs`.

## Essayer avant de publier

Les essais pilotent une vraie fenêtre Chrome par son port de débogage. Lance Chrome ainsi :

```
chrome --app=http://127.0.0.1:47821/?mute=1 --remote-debugging-port=9333 --mute-audio --user-data-dir=.profil-test
```

puis, dans le dossier du jeu :

| Commande | Ce qu'elle vérifie |
|---|---|
| `node tools/cdp.mjs tools/t/smoke.mjs` | chaque lieu se charge et tourne sans erreur |
| `node tools/cdp.mjs tools/t/fps.mjs` | la cadence sur les lieux les plus lourds |
| `node tools/campaign.mjs` (`LEVELS=2,3,…`) | un joueur scripté joue les lieux à rivales, journal dans `shots/campaign.log` |
| `node tools/cdp.mjs tools/t/host4.mjs` (`LEVEL=17` ou `18`), `host5.mjs`, `rue2.mjs` | joueurs scriptés de l'acte V et de la rue |
| `node tools/cdp.mjs tools/t/mobile1.mjs` | le site construit, servi sur le port 47900, sous un écran de téléphone et des doigts émulés |

Pour l'essai mobile, sers d'abord le site construit : `python -m http.server 47900 --bind 127.0.0.1 --directory dist/web`.

## Portage : ce que le jeu demande à la machine

- WebGL 2 avec l'extension `EXT_color_buffer_float` (rendu en virgule flottante). Sans elle, le jeu affiche un message clair au lieu de démarrer.
- Deux profils de qualité (`src/quality.js`), choisis selon l'appareil ou dans les Réglages (« Profil graphique ») :
  - **Éblouissant** (ordinateur) : 1, 2 ou 2 millions d'agents selon la finesse, jusqu'à 5,6 millions de pixels, densité d'écran jusqu'à 2, halo sur 6 niveaux, shaders complets (relief, ombres portées, poussières, grain, aberration chromatique), 3 pas de simulation rattrapés par image.
  - **Fluide** (téléphone) : 130 000, 260 000 ou 520 000 agents, au plus 0,95 million de pixels et une densité de 1,5, halo sur 4 niveaux, shaders allégés (bruit à 3 octaves, sans ombres portées, poussières, grain ni aberration), 14 ondes de choc à la fois, 2 pas de simulation par image (sous 30 images/s le temps ralentit au lieu de s'effondrer).
- Un régulateur suit la cadence en jeu, par fenêtres de 120 images : trop lent, la résolution baisse par crans de 18 % (plancher 60 % en Éblouissant, 50 % en Fluide), puis en Fluide le halo se réduit puis s'éteint, puis la finesse baisse d'un cran au lieu suivant (le jeu se recharge et rouvre ce lieu). Avec de la marge, il remonte d'un cran et revient en arrière si c'est de trop. Si deux baisses de résolution n'ont rien fait gagner, il rend la résolution et n'y touche plus. Le compteur d'images (Réglages) affiche le profil et la résolution en cours ; `?diag=1` aussi.
- À l'écran-titre, si la cadence est mauvaise, le jeu descend d'un cran de finesse et se relance.
- `?touch=1` force les commandes au doigt, `?souris=1` les interdit, `?mute=1` coupe le son, `?enligne=1` fait comme si le jeu était servi en ligne (pour essayer le service worker en local).
