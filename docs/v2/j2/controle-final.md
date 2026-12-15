# Contrôle final du jalon 2

**Verdict : non fermable.** Premier contrôle final, 10/12/2026, sur j2 à 2dc02c3. Le contrôleur n'a rien codé ni mesuré
dans le jalon ; il a rejoué les tests, J2-38, les trois campagnes et la contre-épreuve du lot I8. Toute mesure de temps
ci-dessous est **sous charge** : la fenêtre P12 n'a jamais été ouverte.

Trois raisons suffisent à refuser la fermeture, chacune seule :

1. **La sauvegarde ne rend pas la partie** (§ 1, point 3 ; J2-45, J2-46). `monde.travail.sK` n'est pas sauvé
   (src/jeu/creux.js, VERSION_CREUX 2). Premier contact, journal j2-contact-g1 : une sauvegarde prise au tic 2 700 ou
   3 000, encodée, décodée, restaurée puis rejouée 600 tics, ne rend pas la même empreinte (3165269432 contre 2035429510 ;
   356134084 contre 1378603135). Aux tics 1 000 et 2 010, elle est égale. L'essai J2-46 ne tire ses tics que dans
   [1 ; 1 200] : il passe alors que la propriété est fausse.
2. **J2-45 échoue en CI.** Run 48644209319 (essais/moteurs-j2, bed88f4) : conclusion `failure`. La tâche comparer-j2
   rend `identiques: false` ; la relecture de j2-contact-g1 au tic 2 010 diffère dans les cinq environnements. Reproduit
   en local : `node tools/moteurs/node.mjs --j2 --journaux j2-contact-g1` → « relecture au tic 2010 DIFFÉRENTE
   (seconde 314) ».
3. **Vingt-quatre critères manqués hors dette nommée** (table ci-dessous), dont J2-38, que le contrôleur a rejoué : Premier
   contact, graine 5, gagné au tic 6 330, au-delà de 6 000.

## Tests et vérification

- `time nice -n 19 npm test` à 2dc02c3 : **1 431 essais, 1 425 passent, 6 échouent**, 0 sauté, 0 todo ; 10 min 05 s
  sous charge. Les six échecs sont exactement la dette nommée (décisions 31 et 64 d) : n° 311 coupe de tronc contournée ;
  312 vraie boucle ; 395 exploration clairsemée ; 397 et 398 famines du tiers lointain ; 1373 « trésor : à deux
  nutriments … base de non-régression prise à 05807ab ». L'intermittent R2 « aucun compilateur » n'est pas tombé.
  Rejoués seuls (`node --test --test-name-pattern=… tests/coupe.test.mjs tests/emergence.test.mjs tests/tresor.test.mjs`,
  42 s) : les six échouent de même.
- `npm run verifier` : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification :
  181 fichiers, syntaxe correcte ».
- Aucun essai sauté, renommé ni retiré par le contrôleur ; aucun fichier du dépôt modifié hors de ce rapport.

## Rejeux du contrôleur

**J2-38**, Scripté par `jouerScripte` (tools/automates/scriptes.mjs), graines 1 à 10, seuil 6 000 tics :

| Lieu | Gagnées | Tics de victoire |
| --- | --- | --- |
| Éveil | 10/10 | 1 380 à 1 790 |
| Le détour | 10/10 | 6 290 pour toutes |
| Premier contact | 10/10 | 4 020, 3 240, 2 940, 3 060, **6 330**, 3 120, 3 240, 2 940, 4 620, 2 940 |
| La lampe | 10/10 | 4 470 à 5 060 |

Graine 5 de Premier contact au-delà du seuil : **J2-38 manqué**.

**Campagnes** (`node tools/journaux-j2.mjs --campagne --graine n`) : les trois sorties sont identiques octet pour octet
(`cmp`) à tests/donnees/j2-campagne-g1/g2/g3.json.

| Campagne | Éveil | Le détour | Premier contact | La lampe |
| --- | --- | --- | --- | --- |
| g1 | 1 410 | 6 290 | 6 380 | 4 680 |
| g2 | 1 360 | 6 290 | 3 060 | 4 490 |
| g3 | 1 710 | 6 290 | 3 420 | perdue, plusDeCoeur au tic 5 614 (défaite connue, décision 89 g) |

Sort d'Azur dans Premier contact : en g1, aucun « traiter » n'est joué ; organismeMort au tic 6 379 ; seules les marques
9 et 11 sont posées. Azur s'éteint sans merci, alors que la carte de fin (capture c2-11) écrit « Azur dévorée » avec
Prédation 0 %. En g2 et g3, Dévorer est joué et la marque 5 tombe.

## Contre-épreuve du lot I8

- **J2-51** (`tools/grandeurs.mjs --comparer`, 40 parties, graines 1 à 10 de chaque lieu) : Éveil 57 ancrages,
  Détour 130, Contact 63, Lampe 50 ; 0 écart. Reproduit.
- **J2-45** (gh api, run 48644209319, bed88f4) : node-j2 22 et 24, navigateurs-j2 chromium, firefox et webkit
  réussissent ; comparer-j2 (tâche 149517217269) échoue : `parties: 21`, `identiques: false`, `ecarts: []`. Secondes de
  jeu par environnement : 351,4 ; 327,8 ; 1 136,0 ; 1 299,6 ; 343,2. bed88f4 porte la même logique que j2 (seule
  différence dans src/jeu : la caméra de principal.js). Le rapport d'I8 écrit « 21 parties sur 22 », le journal dit
  21 parties.
- **J2-46** : contre-exemple ci-dessus (script du contrôleur : sauver, encoder, décoder, restaurer, rejouer 600 tics).
- **J2-60 à l'arène** (`tools/arene-ecran.mjs --critere 60 --campagnes 1-1`) : les quatre lieux gagnés (graines
  1406902068, 3332643033, 3346787159, 1294738396). Au portrait au doigt (tools/conteneur.mjs
  tools/banc/jalon2.mjs, 369 × 905, campagne 1, graine 1, robot, 389 s sous charge) : les quatre lieux gagnés au premier
  essai, carte de la pioche atteinte, erreurs vides ; mais **101 gestes joués, 86 inscrits**. Sur les 15 gestes sans
  commande, l'outil en juge 14 « ok » (des « appeler » sans effet : Éveil tics 419 à 1 319, Détour 599 à 2 519,
  Contact 1 199, Lampe 599) et **un non** : « couper » à Premier contact, tic 2 759, obtenu `[]`, que la trace dit « geste non produit ». Le point « chaque geste
  inscrit sa commande » n'est pas tenu au conteneur.
- **Méthode « essai d'abord »** : à 77a384f, grandeurs (essai 20) et observer-j2 (essai 25) échouent avant leur code ;
  à 6866b29, l'essai J2-46 « graine au-delà de 2^31 » échoue avant le sien. Confirmé.
- **Captures relues** (docs/v2/j2/captures) :
  - c2-8, portrait : pas de disque de rayon 4 ; « Cœur affamé » recouvre le temps de l'objectif ; moitié basse vide.
  - c2-6, paysage : la dernière ligne du Pourquoi est coupée. c2-6, souris : texte entier, étiquette « Cœur repu »
    flottant en haut à gauche.
  - c2-2 (conseil du Franc) et son aparté (Anneau) : conformes. c2-12 : fantôme, [Confirmer] et puce Tronc présents.
  - c2-9, pioche : chaque carte ne montre que le nom et « Fantôme 10 pouls » ; ni revers, ni chiffres d'arène, ni planche
    A/B, que le § 1 demande. Dans hud.js, piocheModele ne porte que `nom` et `fantome`.
  - c2-11, ancienne carte de fin : « En attente : Rythme · Tachycarde · son prix : 80 S au trésor de Carmin » ; l'ancien
    texte de la lampe y figure encore.
- **J2-58** : tests/scripte-ecran-j2.test.mjs épingle dans `ECOURTEES` trois puces « Veine en déclin » à 2,5 s (× 4),
  sous le seuil de 3 s. Isthme et Boucle ne paraissent pas dans ces trames.

## Critères

| Critère | État | Preuve |
| --- | --- | --- |
| J2-01, J2-04, J2-05, J2-06, J2-08, J2-09, J2-10, J2-11 | tenu | npm test à 2dc02c3, essais correspondants verts |
| J2-02 a | dette nommée | décision 74 |
| J2-02 b | tenu | 7 épisodes, 0 figé (batteries) |
| J2-03 | manqué | 96/100 et 94/100 |
| J2-07 | manqué | batteries, table des critères de L |
| J2-12 a à f | tenu | npm test, batteries |
| J2-12 g | non mesuré | 1,02 ms sous charge pour 1 ms ; pas de fenêtre P12 |
| J2-13, J2-14 | tenu | batteries |
| J2-15 | tenu (forme de la décision 89) | 0,358 sans parade, 0,0106 avec |
| J2-16, J2-17 | manqué | batteries |
| J2-18 | manqué | a : 0,693 ; b : 330 tics |
| J2-19 a, b | tenu | a : 0,159 ; b : lot 0b |
| J2-20 | tenu | batteries |
| J2-21 | manqué | batteries |
| J2-22 | manqué | 3,507 |
| J2-23 | tenu | 0,585 |
| J2-24 | manqué | Détour 0,674 |
| J2-25, J2-26, J2-27 | manqué | batteries |
| J2-28 a à e | tenu | batteries |
| J2-28 f | manqué | batteries |
| J2-29 | tenu | batteries |
| J2-30 | tenu (forme de la décision 50) | le fantôme complet égale la partie au tic |
| J2-31 | non mesuré | 283 ms sous Node pour 1,5 s ; temps mural au PC non publié |
| J2-32 | manqué | bandes non tenues |
| J2-33 | manqué | hors (a) et (b) de La lampe, qui sont dette nommée (décision 89 d) |
| J2-34 | manqué | 0/100 |
| J2-35 | manqué | batteries |
| J2-36 | tenu | Éveil 100, Détour 86, Contact 82, Lampe 80 ; garde-fou tenu |
| J2-37 | tenu | batteries |
| J2-38 | manqué | rejeu du contrôleur : Premier contact graine 5 au tic 6 330 |
| J2-39 | tenu | batteries |
| J2-40 | manqué | batteries |
| J2-41 | manqué | 5 lignes sur 12 jugées hors de (a) et (b) ; (a) et (b) de La lampe : dette nommée ; « Quand avancer » refondue (89) |
| J2-42 | tenu | publication faite |
| J2-43 a | non mesuré | tient sous charge |
| J2-43 b | manqué | allocations de 52 à 77 fois le seuil |
| J2-43 c | non mesuré | 1,02 ms sous charge pour 1 ms |
| J2-43 d | non mesuré | 0,668 ms sous charge |
| J2-43 e | non mesuré | budgets du téléphone non mesurés |
| J2-43 f | non mesuré | 0,295 ms sous charge pour 0,2 |
| J2-43 g | non mesuré | La lampe 6,47 à 7,18 ms sous charge pour 5 |
| J2-44 | tenu | batteries |
| J2-45 | manqué | run 48644209319 en échec ; relecture j2-contact-g1 différente au tic 2 010 |
| J2-46 | manqué | contre-exemple aux tics 2 700 et 3 000 ; l'essai ne tire que [1 ; 1 200] |
| J2-50, J2-51, J2-52 | tenu | J2-51 rejoué : 300 ancrages, 0 écart |
| J2-53 | manqué | Azur éteinte sans merci (g1), écrite « dévorée » |
| J2-54, J2-55, J2-56, J2-57 | tenu | J2-55 : 98,4 % et 97,8 % ; J2-57 : 0/1 000 |
| J2-58 | manqué | trois puces « Veine en déclin » à 2,5 s (× 4) |
| J2-60 | banc daté (décision 90 h) | arène : 4 lieux gagnés ; portrait au conteneur : 4 lieux gagnés, 101 gestes joués, 86 inscrits, un « couper » sans commande, « geste non produit » (Contact, tic 2 759) |
| J2-61 | banc daté | lot P : r ≈ 0 pour un seuil de 0,8 |
| J2-62 | banc daté | lot F : 2,9 s au substitut pour 0,6 s |
| J2-62b, J2-63 | banc daté | non mesurés au banc |
| J2-63b | banc daté | 0,87 à 0,91 ms sur le disque ; Premier contact non mesuré |
| J2-70 à J2-79 | banc daté | aux dernières mesures du lot P, J2-70, 72, 73 (C4), 74, 75, 76, 77 et 78 sont manqués |
| J2-80 | non mesuré | aucune batterie ne l'a joué (décision 36) |
| Les six essais | dette nommée | décisions 31 et 64 d |

« Batteries » renvoie à docs/v2/j2/batteries.md (nuits 1 et 2, table des critères du lot L), que le contrôleur a relue
sans la rejouer ; les lignes rejouées par lui sont J2-38, J2-45, J2-46, J2-51, J2-58, J2-60 et les campagnes.

## Points du § 1

| Point | État |
| --- | --- |
| 1. Campagne jusqu'à la pioche | tenu sous Node et au conteneur (trois campagnes rejouées, identiques) ; aperçu, PC et téléphone : banc daté |
| 2. Chaque lieu gagné par ses propres moyens | **non tenu** (J2-32, J2-33, J2-41) |
| 3. Sauvegarde rechargée au même tic | **non tenu** (J2-45, J2-46) |
| 4. Carnet et page 5 | **non tenu** (J2-53 ; extinction d'Azur écrite « dévorée ») |
| 5. Carte de fin : allèle et prix | tenu au conteneur ; au PC : banc daté |
| 6. Bandes et robot | bandes **non tenues** (J2-32) ; robot : banc daté |
| 7. Peau | banc daté (décision 90 h) |

## Défauts

1. **Bloquant** : src/jeu/creux.js ne sauve pas `monde.travail.sK`. Reproduction : Premier contact, j2-contact-g1,
   sauvegarde au tic 2 700, encodage, décodage, restauration, 600 tics : empreinte différente ; et
   `node tools/moteurs/node.mjs --j2 --journaux j2-contact-g1`. Attendu : même empreinte à tout tic.
2. **Majeur** : tests/sauvegarde-j2.test.mjs tire ses tics dans [1 ; 1 200] seulement ; l'essai J2-46 passe sur une
   propriété fausse. Attendu : des tics sur toute la partie, dont au-delà de 2 010 dans Premier contact.
3. **Majeur** : J2-38, Premier contact graine 5 gagné au tic 6 330 (seuil 6 000).
4. **Majeur** : la mort d'Azur sans merci (campagne g1) est écrite « dévorée » (carnet, carte de fin) ; J2-53.
5. **Majeur** : J2-60, portrait au doigt au conteneur : le geste « couper » attendu à Premier contact, tic 2 759, n'inscrit
   aucune commande ; la trace dit « geste non produit » (101 gestes joués, 86 inscrits). Attendu : chaque geste inscrit sa commande.
6. **Mineur** : J2-58 à × 4, trois puces « Veine en déclin » à 2,5 s.
7. **Mineur** : captures c2-8 (pas de disque de rayon 4, recouvrement) et c2-6 paysage (ligne coupée).
8. **Mineur** : cartes de la pioche sans revers, chiffres d'arène ni planche A/B (hud.js, piocheModele).
9. **Mineur** : lot-i8.md écrit « 21 parties sur 22 » ; le journal de comparer-j2 dit 21 parties.

## Restes et points au directeur

1. **Dette nommée** : les six essais (décisions 31 et 64 d), J2-02 a (décision 74), (a) et (b) de La lampe
   (décision 89 d). Inchangée par ce contrôle.
2. **Banc daté** (décision 90 h) : J2-60, J2-61 à J2-63, J2-62b, J2-63b et J2-70 à J2-79, au plus tard à l'entrée du J4.
3. **Non mesuré** : J2-12 g, J2-31, J2-43 a et c à g attendent la fenêtre P12 ; J2-80 n'a été joué par aucune batterie.
4. **Sans décision** : aucune décision 91 n'existe ; les points que les batteries ont envoyés « au directeur » ne sont
   couverts par aucun arbitrage. Les critères qu'ils touchent restent manqués ici.
5. **À corriger avant un nouveau contrôle** : le défaut 1 (sauvegarde de `sK`) et le défaut 2 (portée de l'essai J2-46),
   puis un nouveau passage de moteurs-j2 jusqu'au vert.
