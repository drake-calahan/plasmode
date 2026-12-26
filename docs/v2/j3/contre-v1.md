# Contre-épreuve du lot V1 (sprint S1, décision 148 a à d)

Agent des contre-épreuves, qui n'a écrit aucun commit de V1. Tête éprouvée : `j3` = 0912212 (« v2 : V1, rapport
lot-v1.md et ligne du registre des tâches »), base du lot 11e0aef. Copie propre :
`git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-v1 0912212` ; mutations et rejeu commit par commit dans
une seconde copie jetable, détachée. Rien n'a été changé dans `src/`, `tests/` ni `tools/`. Toutes les mesures sont prises
**sous charge** (4 cœurs partagés avec une autre file, `nice -n 19`, au plus deux processus lourds ; `uptime` a lu 9,36 au
plus fort). Aucune mesure de coût, aucun run de CI.

**Verdict : tenu.** Chaque critère porté par le lot est reproduit. Aucun défaut bloquant ni majeur. Quatre défauts
mineurs (m1 à m4) et les points au directeur du lot (D1 à D5), que je confirme.

## 1. Critères rejoués

| Critère (§ 0.33, décision 148) | Rejoué par | Verdict |
|---|---|---|
| (a) sonde sous `tools/sondes` avec sa fumée | `node --test tests/victoires-v1.test.mjs` : (a) 2 sur 2 ; à 88fd046 les deux échouent | tenu |
| (a) politique à l'écran et naïf, graines 1 à 10 : part des mercis, tic, issue | `nice -n 19 node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,naifContact --json` (2 min 34 s sous charge) : les 33 lignes égales à `docs/v2/j3/merci-contact-v1.jsonl`, clé par clé, hors `temps` (0 différence) | tenu |
| (a) chiffres : écran 9 mercis, 9 victoires, siège 9, pression 0, tics 2 571 / 3 271 / 4 431, graine 4 finDatee ; naïfs 0 sur 10, compte maximal 1 | même commande, résumés relus | tenu |
| (a) pourquoi la partie rapportée a pu finir sans victoire | relevé : `compteMax` des naïfs [0, 1, 0, 1, 0, 0, 0, 0, 0, 0], brèche jamais coupée, Azur assiégée 10 fois sur 10 ; lecture de `evaluerMercis` (traiter.js l. 70 à 111 : le pas compte par la pression, ou par le siège seulement si `brecheC === 1`) | tenu |
| (b) panneau Objectif à deux voies, progression lue à la trame | essais (b) 7 sur 7 ; `panneauDans` ne lit que `vue.voies` (hud.js) ; captures 02-debut « (pression 0 sur 6) », « (reste 40) » | tenu |
| (b) la Menace annonce la merci avec son temps | essai « à la merci, la Menace le dit » ; capture contact-1400-g4-03-merci : « Azur à ta merci, encore 0:18 », sous le panneau | tenu |
| (b) la feuille Dévorer / Épargner s'ouvre seule sans couvrir le corps d'Azur | essai de la feuille ; mutation « caméra laissée » prise ; capture 03-merci : Azur et le corps du joueur au-dessus de la feuille | tenu |
| (b) champ manquant écrit par la logique, documenté | `ecrireVoies` (trame.js), ligne 47 et § « Champ 47 » de `docs/v2/trame.md` ; essai « trame contre monde » à chaque trame, graine 1, 2 700 tics | tenu |
| (c) cause en clair et « Pour gagner : … », six lieux | essais (c) 4 sur 4 ; capture contact-823-g2-03-fin | tenu |
| (c) « Fin datée » quitte l'écran du joueur | `ISSUES.finDatee` = « Temps écoulé » ; mutation A-c1 prise par 4 essais | tenu |
| (c) une victoire dit ce qui l'a donnée | essai des victoires ; La lampe gagnée passe toujours par la carte « Fin de l'acte I » (page.js, `issue()` : rang du dernier lieu de l'acte I, même joué seul), qui porte VICTOIRE_LAMPE | tenu |
| (d) règle seulement sous 7 sur 10 | 9 sur 10 reproduit : sans objet ; aucune règle ni donnée de lieu touchée (`git diff 11e0aef 0912212 --stat` : aucun fichier de `src/logique/lieux/`, seuls `trame.js` et `trame-format.js` dans `src/logique/`) | tenu |
| essais d'abord, commis seuls, vus échouer | rejoué commit par commit (§ 2) | tenu |
| refontes citant leur forme d'avant | diff ligne à ligne des 13 fichiers d'essais (§ 4) | tenu |
| suite, vérificateur, registre | § 3 | tenu |

## 2. L'ordre essai puis code, rejoué

`git show --stat` de chaque commit : 88fd046, 7502197, 9f0812d, 780cf5c et 5790609 ne touchent que `tests/` ; 717f522,
e8a94ef, fd7f718 et 6b7015e ne touchent ni `tests/` ni les données. Dans la copie jetable, `nice -n 19 node --test` sur
`victoires-v1` et les douze fichiers refondus (`autodigestion-acte2`, `lecteur-trame-acte2`, `lecteur-trame`,
`trame-acte2-i2`, `trame-format`, `trame-j2`, `trame`, `ui-u1`, `carnet-acte2`, `hud`, `relecture-u1e`, puis
`victoires-v1`) :

| Commit | Genre | Résultat |
|---|---|---|
| 88fd046 | essais | victoires-v1 : 0 passe, 2 échouent |
| 717f522 | code | 2 sur 2 |
| 9f0812d (avec 7502197) | essais | 125 essais, 104 passent, 21 échouent (dont les 7 de (b) de victoires-v1) |
| e8a94ef | code | 125 sur 125 |
| 780cf5c | essais | 129 essais, 8 échouent (4 refondus : carnet-acte2 n° 12, hud n° 27 et 30, relecture-u1e n° 55 ; 4 neufs de (c)) |
| fd7f718 | code | 129 sur 129 |
| 5790609 | essai | 130 essais, 1 échoue (la Menace sous le panneau) |
| 6b7015e | code | 130 sur 130 |

## 3. Suite complète, vérificateur, registre

- `cd /tmp/contre-v1 && nice -n 19 npm test`, à 0912212 : 2 640 essais, 2 634 passent, 6 échouent : exactement
  les six de la dette (n° 555 et 556, coupe de tronc contournée et vraie boucle ; 683, exploration clairsemée ; 685 et 686,
  les deux famines du tiers lointain ; 2410, « trésor : à deux nutriments … base de non-régression prise à 05807ab ») ;
  aucun intermittent R2 d'allocation ; 1 999 s sous charge (`uptime` 0,62 au départ, 4,05 à la fin).
- `nice -n 19 npm run verifier` : code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour »,
  « recalages : 1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 232 fichiers, syntaxe correcte ».
- `nice -n 19 node tools/verif-j3.mjs --taches` avant cette contre-épreuve : `ok true`, aucune violation ; attente « V1 :
  aucune contre-épreuve inscrite ». Après l'inscription de ma ligne au registre (`docs/v2/j3/taches.md`) : `ok true`, aucune violation, l'attente de V1 levée (reste celle de P0-2).

## 4. Le diff, ligne à ligne

- **Logique.** `ecrireVoies` ne lit que l'état déclaré (`etatJ2.mercis`, `brecheC`, `assiegee`, `az.n`) et n'écrit rien
  dans l'état ; le premier organisme de la souche visée est choisi comme `organismeDeSouche` d'objectifs.js (même
  ordre, même défaut `?? 2`), donc VO_RESTE compte ce que compte la victoire « plus de cellule ». Aucune règle neuve.
- **Écran.** `hud.js` (panneau, `merciDuJoueur`), `controle.js` (`garderRivaleAuDessus`), `ecran-j2.js`
  (`sousObjectif`, `carteFinLieuModele`) ne lisent que la vue lue à la trame ; aucun import de `src/logique/` hors de
  `trame-format.js` par le lecteur. Le naïf n'importe que `src/interface/` (essai (a) 2). La sonde lit le monde, comme
  une sonde doit le faire, sans le donner aux joueurs.
- **Essais refondus.** Les 12 fichiers refondus gardent chacun leur forme d'avant en commentaire. Aucun essai retiré,
  sauté ni renommé. Les asserts de taille passent de 78·N + 17 432 à 78·N + 17 448 ; `relecture-u1e` remplace deux
  « trois lignes » par l'égalité exacte de la ligne neuve (plus fort qu'avant) ; `carnet-acte2` et `hud` comparent les
  lignes entières. Remarque sans gravité : `trame.test.mjs` remplace « 861 079 refusé » par « 861 095 refusé » et ne
  refuse pas l'ancienne taille 861 080, comme l'avait fait U1a pour la sienne ; rien d'affaibli.
- **Textes.** Les chiffres de `fins.js` viennent des données (3 flocons, 1:30, 2 prélèvements, 100 P, 60 P), relus
  par l'essai (c) 4. Remarque : « garde 100 P en stock et tes 2 colonies au-dessus de 60 P jusqu'à la fin de la ronde
  4 » peut se lire « tout le temps », alors que la règle ne juge qu'au tic 7 200 ; la ligne de victoire de l'acte II
  (« Tu as gardé 100 P… ») ne contredit rien.
- **Relevé.** `merci-contact-v1.jsonl` est reproduit à l'identique (hors durées) : ni inventé ni recopié.

## 5. Mutations (copie jetable, une à la fois, `node --test tests/victoires-v1.test.mjs`)

À moi :

| Mutation | Où | Résultat |
|---|---|---|
| X1 signe : `l.compte > p` devient `l.compte < p` | trame.js, `ecrireVoies` | prise (essai « trame contre monde ») |
| X2 ordre : la merci passe après la Vigilance dans `marqueurMenace` | hud.js | **survit** (m2) |
| X3 oubli d'état : VO_SIEGE n'est plus remis à −1 hors de l'objectif rivale | trame.js | prise (« hors de l'objectif rivale, −1 partout ») |

Nommées par le lot dans ses commentaires d'essais (le cahier n'en nomme pas au critère 148) :

| Mutation | Résultat |
|---|---|
| VO_RESTE pris aux cellules révélées | prise (2 essais) |
| Menace de la merci prise à une ligne de comptage (garde `fin > tic` ôtée dans `merciDuJoueur`) | **survit** (m3) |
| caméra laissée à l'ouverture de la feuille | prise |
| Menace laissée à sa place quand le panneau la dépasse | prise |
| `ISSUES.finDatee` rendu à « Fin datée » | prise (4 essais) |
| « Pour gagner » retiré de La lampe | prise (2 essais) |
| chiffre écrit à la main (délai du Détour à « 1:20 ») | prise |
| ligne de victoire de La lampe ôtée | prise |
| naïf qui ne mord jamais | prise (fumée) |
| tic de la merci pris à sa fin | prise (fumée) |

## 6. Défauts

- **m1 (mineur) : la taille d'écran de la sonde est mal dite.** Le rapport (lot-v1.md § 1.2 et écart 1), l'en-tête de
  `tools/sondes/merci-contact-v1.mjs` et les limites de l'auteur disent « 1400 × 966 en paysage ». La sonde appelle
  `partieEcranJ2('contact', g, { profil: 'paysage' })`, et `PROFILS_J2.paysage` vaut `[823, 707]`
  (`tools/arene-ecran.mjs` l. 81). Le diagnostic est donc pris en 823 × 707. Les chiffres restent justes ; l'écart 1
  (« arène 1400 × 966 perd, page 1400 × 966 gagne ») compare en fait deux tailles différentes, et seule la comparaison
  en 823 × 707 (arène finDatee, page plusDeCellule) porte sur la même taille. Attendu : corriger les trois mentions.
- **m2 (mineur) : « avant toute autre menace » n'est pas éprouvé.** L'essai ne pose aucune autre menace à côté de la
  merci ; X2 survit. Sans effet à Premier contact (`observateur` absent, `vigilanceDepart` 0 dans contact.json), mais la
  merci existe ailleurs (acte II). Attendu : un cas où la Vigilance, un raid ou un scalpel daté coexiste avec la merci.
- **m3 (mineur) : la mutation nommée « ligne de comptage » n'est prise par aucun essai de l'écran.** La trame écrit
  VIDE une ligne de comptage (trame.js, champ 28 : `M.fin < 0`), si bien qu'ôter la garde de `merciDuJoueur` ne change
  rien de visible ; seule la garde de la trame protège. Attendu : nommer la mutation là où elle vit (trame.js) ou
  l'éprouver sur une vue fabriquée.
- **m4 (mineur, au directeur, D4 de l'auteur confirmé) : deux nombres de cellules d'Azur sur le même écran.** Capture
  contact-1400-g4-03-merci : le panneau dit « reste 43 » et la feuille « Azur : 33 cellules » ; en 823 × 707 graine 1,
  « reste 101 » contre « 86 cellules » (lot-v1.md § 5). VO_RESTE compte toutes les cellules (la règle de victoire),
  la feuille les révélées. Le choix revient au directeur ; je propose d'écrire « (reste N, dont M visibles) » ou de dire
  sur la feuille que le compte est celui des cellules vues.

## 7. Au directeur

Je confirme D1 à D5 du lot. D1 : la politique à l'écran passe à merci 9 fois sur 10, toujours par le siège (brèche
coupée), jamais par la pression ; les deux naïfs 0 sur 10. Le panneau dit « (pression n sur 6) » sans dire que la
pression n'aboutit pas et que le siège passe par la brèche : la voie qui gagne n'est toujours pas écrite à l'écran
(D3, texte neuf à décider) ; le point (e), le joueur neuf, reste à faire et jugera ce point. D5 se lit avec m1 : la
sonde joue en 823 × 707. Lecture de « sans recouvrir le corps » : l'auteur l'entend du corps d'Azur ; sur la capture
de la merci, le corps du joueur est aussi au-dessus de la feuille, mais rien ne le garantit.
