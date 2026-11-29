# PLASMODE : construire, publier, livrer

Le jeu n'a aucune dépendance : pas de `npm install`, pas de moteur, pas d'étape de compilation. « Construire » veut dire vérifier le code, fabriquer les icônes, assembler le site installable et le paquet à jouer. Il suffit de Node.js 20 ou plus récent.

## Les commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm start` | Sert le dossier sur http://127.0.0.1:47821 (c'est ce que fait `Jouer.bat`). |
| `npm run verifier` | Vérifie la syntaxe de tous les modules et refuse tout import d'une adresse extérieure. |
| `npm run construire` | Vérifie, refait les icônes, écrit `dist/web` et `dist/plasmode-<version>`. |
| `npm run paquet` | Fait en plus `dist/plasmode-<version>.zip`. |

## Ce qui sort de la construction

- `dist/web` : le site tel qu'il est publié. Il contient `sw.js`, le service worker fabriqué à partir de `tools/sw.modele.js` : la liste des fichiers à garder hors connexion et un nom de cache qui porte l'empreinte du contenu. Le moindre fichier changé donne un nouveau nom, donc une mise à jour sur les appareils où le jeu est installé (elle s'applique au lancement suivant).
- `dist/plasmode-<version>` : le paquet à jouer sur un PC. Le jeu, `Jouer.bat`, `jouer.sh`, `server.js`, `tools/serveur.ps1` (serveur de secours quand Node.js est absent), `LISEZMOI.md`, `docs/MANUEL.md`.

## L'automatisation (GitHub Actions)

| Fichier | Déclencheur | Effet |
|---|---|---|
| `.github/workflows/verification.yml` | chaque envoi, chaque demande de fusion | `npm run verifier` puis `npm run construire` |
| `.github/workflows/publication.yml` | chaque envoi sur `main` | construit `dist/web` et le publie sur GitHub Pages : https://drake-calahan.github.io/plasmode/ |
| `.github/workflows/version.yml` | chaque étiquette de la forme `v1.2.3` | construit le paquet, crée la version GitHub et y attache `plasmode-<version>.zip` |

Réglage à faire une seule fois dans le dépôt : Settings, Pages, Source : « GitHub Actions ».

## Publier une nouvelle version

1. Monte le numéro dans `package.json` (`version`).
2. `npm run construire` en local, puis un essai (voir plus bas).
3. Valide, envoie sur `main` : le site se met à jour seul.
4. Étiquette et envoie l'étiquette : `git tag v1.1.0` puis `git push origin v1.1.0`. La version et son archive se créent seules.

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
- Trois niveaux de finesse sur ordinateur (1, 2 ou 2 millions d'agents avec une piste de plus en plus fine), trois plus légers au doigt (260 000, 520 000, 1 million). À l'écran-titre, si la cadence est mauvaise, le jeu descend d'un cran et se relance.
- Le nombre de pixels dessinés est plafonné (5,6 millions sur ordinateur, 1,7 million au doigt) pour les écrans à très haute densité.
- `?touch=1` force les commandes au doigt, `?souris=1` les interdit, `?mute=1` coupe le son, `?enligne=1` fait comme si le jeu était servi en ligne (pour essayer le service worker en local).
