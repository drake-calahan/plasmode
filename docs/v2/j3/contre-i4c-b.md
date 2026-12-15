# Seconde contre-épreuve d'I4c (I4c-1, après les corrections de la contre-épreuve)

**Tâche éprouvée.** Les corrections d'I4c après sa première contre-épreuve (contre-i4c.md, commit f6f0a21, « non tenu » :
majeur M1, mineurs m1 à m4, note n1). Rapport de l'auteur : lot-i4c.md § 8 (et § 2 pour m4). Commits, dans l'ordre
(`git log --oneline f6f0a21..7fd553e`) :
- b2783ce, essais seuls (M1 : `tests/feuilles-u1-acte2.test.mjs`, `tests/rivale-acte2.test.mjs`) ;
- c70653c, code (M1 : `src/interface/textes/acte2.js`, une ligne de texte et son commentaire) ;
- b284e78, essais seuls (m1 : `tests/touchers-acte2.test.mjs` ; m2 et m3 : `tests/automate-ecran-i4c.test.mjs` ; la fumée de
  `tests/outils-diagnostic.test.mjs`) ;
- 39e7438, outil (`tools/sondes/mutations-i4c.mjs` : H1, X3, X5, X7) ;
- d5ff3b6, captures reprises (rivale, merci, pacte, fusionner, aux trois tailles, et les trois relevés) ;
- 7cbe0c5, registre (`taches.md`) ; 7fd553e, rapport (`lot-i4c.md` § 2 et § 8).

`git diff --stat f6f0a21 7fd553e -- src tools tests` : 7 fichiers, 126 lignes ajoutées, 16 ôtées. Dans `src/`, seul
`textes/acte2.js` change (la ligne des chiffres et l'import de `HUMEUR_BORNE`). Les lignes ôtées des essais sont six
assertions qui figeaient « · au plus + 5 », la liste des ids de la fumée, la signature du banc de l'automate et deux imports.
Chacune a sa forme d'avant citée en commentaire. Aucun essai n'est sauté, renommé ni retiré, et le titre de la fumée est
gardé. Les sept messages commencent par « v2 : » et finissent par les deux lignes demandées.

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante. Décision
142 (§ 0.29) : I4c, puis E4c et L3. Décision 141 (c) et (d) : ce que le lot doit faire.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I4c.

**Copies** (retirées à la fin) :
- /tmp/contre-i4c-b, à 7fd553e (`git worktree add --detach`) : la copie propre (npm test, verifier, verif-j3, captures,
  verifier-ecran) ;
- au bloc-notes de la session, une copie par `git archive` de f6f0a21, b2783ce, c70653c, b284e78, 39e7438 et 7fd553e,
  plus une copie jetable de 7fd553e pour les mutations (`diff -rq` de son `src/` avec 7fd553e vide après chaque série).

Ma sonde reste au bloc-notes (`muter.mjs` : une substitution, refusée si le motif n'est pas unique, puis les essais nommés,
puis le fichier rendu). Tout a tourné au conteneur (4 cœurs partagés), sous `nice -n 19`, avec au plus deux processus lourds
à moi à la fois. La charge relevée allait de 1,9 à 4,3 (moyenne sur une minute). **Toutes les durées sont sous charge.**

**Verdict : tenu.** M1 est corrigé. L'essai neuf est commis seul (b2783ce) et vu en échec avant le code, 3 échecs sur 15
(« actual: '6 cellules · Humeur + 6 · au plus + 5' »). À 7fd553e, la ligne dit l'Humeur du champ de − 10 à + 10, sans
borne. L'essai échoue sous H1 et sous trois mutations à moi. m1, m2 et m3 ont chacun leur essai, commis seul (b284e78),
et chacun échoue sous la mutation qui survivait (X3, X7, X5) et sous une forme à moi. m4 est porté au § 2 de lot-i4c.md
comme non fait, et le choix va au directeur : c'est la voie que la contre-épreuve offrait. Le refus de n1 est justifié. Il
reste deux notes neuves (n1, n2), dans le rapport et non dans le code. Aucun défaut bloquant ni majeur ne reste.

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai, vu en échec avant la correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| M1 (majeur) : « · au plus + 5 » à l'acte II | script au bloc-notes (`repro-m1.mjs` : `feuilleDe(vueRivale({ humeur: h }), { genre: 'rivale', org: 2, x: 5, y: 1 }, { notions: TOUTES })`, h = − 10, − 2, 0, 3, 5, 6, 8, 10). À f6f0a21 : « 6 cellules · Humeur + 8 · au plus + 5 », « … Humeur + 10 · au plus + 5 », et « au plus » sur chaque ligne. À 7fd553e : « 6 cellules · Humeur + 8 », « … + 10 », « … − 10 », sans « au plus » nulle part (`f.u1` vrai). La feuille de l'acte I (champ 39 à 0) reste « Lichen · 6 cellules », « Humeur + 8 » | b2783ce commis seul. Copie de b2783ce : `node --test tests/feuilles-u1-acte2.test.mjs tests/rivale-acte2.test.mjs`, 3 échecs sur 15 (n° 1, 8 et 11 ; n° 8 « actual: '6 cellules · Humeur + 6 · au plus + 5' »). Copie de c70653c : 0 sur 15 | H1 (sonde) : 3 sur 15. À moi : Y1, l'Humeur affichée bornée à + 5 (`Math.min(humeur, 5)`), 1 sur 15 (« expected: '6 cellules · Humeur + 6', actual: '… + 5' ») ; Y1b, la borne du lieu écrite (« · au plus + 10 »), 3 sur 15 ; Y1c, la valeur absolue, 3 sur 15 (« expected '… − 10' ») | corrigé |
| m1 : X3 survivait | à 7fd553e, X3 (« && M[b + 5] === ech » ôté, lentilles.js) | b284e78 commis seul, devant un code déjà juste. Copies de c70653c et de b284e78 : touchers-acte2 et automate-ecran-i4c, 0 échec (12 essais, puis 15) | X3 : 1 sur 20 (touchers-acte2, lentilles-acte2, lentilles-j2), « paysage, échelle 14.14 px par case (après 7.07 → 14.14) : dessinée à 16.00 px de sa place (placeEpingleRivale) ». À moi : Y2, l'échelle comparée avec une tolérance (`Math.abs(M[b + 5] - ech) < ech`), 1 sur 20. Y2b (l'échelle gardée à sa première valeur) survit, 0 sur 20, mais elle est équivalente : la clé ne correspond plus, et la place est refaite à chaque trame | corrigé |
| m2 : X7 survivait | à 7fd553e, X7 (« attente = null; » ôté de suivreApercu) | b284e78 (comme m1) | X7 : 2 sur 8 (n° 7, m2 ; n° 8, m3 « expected: 1, actual: 11 »). À moi : Y3, `attente = null` gardé seulement quand la décision est manquée, 1 sur 8 (n° 7) | corrigé |
| m3 : X5 survivait | à 7fd553e, X5 (le fantôme parti ne finit plus l'attente) | b284e78 (comme m1) | X5 : 1 sur 8 (n° 8, « expected: 1, actual: 0 »). À moi : Y4, le fantôme parti compté une trame plus tard (`fin = attente.trames > 1 ? false : null`), 1 sur 8 (n° 8) | corrigé |
| m4 : « les épingles passent à la grammaire U1 » (141 d), ni dit fait ni dit non fait | lot-i4c.md § 2, dernière puce : « non fait (m4 de la contre-épreuve, § 8) », avec les tailles fixes du J2. Code relu : ecran-j2.js l. 339 à 343, disque `arc(…, 6, …)`, anneau `arc(…, 11, …)` de 2 px de trait, étiquette à `e.y - 18`. `echelleEcran` : 1,35 à 1400 × 966 (11 × e = 14,85 ; 6 × e = 8,10), 1 à 823 × 707 et à 369 × 905 ; `ECART_PROPOSITION` = 16 (vue-ecran.js l. 343) | — (rapport) | — | corrigé par la voie que la contre-épreuve offrait (« le porter au § 2 comme non fait ») ; le choix des tailles est au directeur (lot-i4c.md § 8.3, point 2) |
| n1 (note) : « 8 sur 15 » pour ff8ba09 | lot-i4c.md § 8.1 le note ; le registre garde « vus en échec 8 sur 15 » | — | — | refus justifié : le nombre d'échecs, seul chiffre qui porte, est le même (contre-i4c.md § 1). Le rapport dit sur combien d'essais |

**Fumée de la sonde**, rejouée commit par commit dans les copies (`node --test --test-name-pattern="mutations-i4c"
tests/outils-diagnostic.test.mjs`) : c70653c, 1 sur 1 passe (ancienne forme) ; b284e78, 1 sur 1 en échec ; 39e7438, 1 sur 1
passe. L'outil suit donc l'essai.

**Sonde de l'auteur** sur la copie jetable de 7fd553e (`nice -n 19 node tools/sondes/mutations-i4c.mjs <copie> --json`) :
18 prises sur 18, en 24,6 s : U1 6 sur 15 ; U2, U3, U4, F1, F2 1 sur 8 ; E1 3 sur 7, E2 4 sur 7, E3 7 sur 7, E4 1 sur 7 ;
A1 1 sur 8, A2 5 sur 8, A3 2 sur 8, A4 1 sur 8 ; H1 3 sur 15 ; X3 1 sur 7 ; X5 1 sur 8 ; X7 2 sur 8. Ce sont les chiffres
du § 8.2 de lot-i4c.md, mutation par mutation.

**Une mutation à moi survit, mais elle est équivalente.** Y5 : `if (!f) fin = false;` au lieu de
`if (!f || !voulu(d)(f)) fin = false;`, soit un fantôme autre que le voulu qui ne finit pas l'attente : 0 sur 8. Pendant
l'attente, l'automate ne touche que [Confirmer] (suivreApercu). Le contrôle ne pose un fantôme que par `lancer`
(controle.js l. 184), appelé depuis un bouton. Le fantôme ne peut donc pas changer pendant l'attente : la mutation est
équivalente dans les parties de l'automate, et ce n'est pas un défaut.

## 2. Gardes

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Relevés des captures | `SORTIE=<bloc-notes> nice -n 19 node tools/conteneur.mjs tools/banc/i4c-captures.mjs --page tools/banc/i4-ecran.html --largeur L --hauteur H --attente 3000`, L × H = 1400 × 966, 823 × 707, 369 × 905 ; relevé imprimé comparé à `docs/v2/j3/captures/i4c/releve-L.json` (JSON relu des deux côtés) | les trois sont **identiques**. 14 scènes, 13 feuilles qui tiennent, 0 coupe, 0 chevauchement, pxMin 14. `git diff c70653c d5ff3b6` : à 1400 et à 369, seule la ligne de l'Humeur change (4 feuilles). À 823 × 707, la ligne change aussi, et les boutons de rivale et de merci passent de y = 641 à 624. i4c-rivale-823x707 regardée : « 6 cellules · Humeur + 3 » tient sur une ligne, les cinq boutons sont en signe et mot | reproduit (voir n1) |
| verifier-ecran, Le dédale | `nice -n 19 node tools/verifier-ecran.mjs --graine g --json`, g = 1 à 10 | 10 sur 10 gagnées par gestes, aux tics 5 760, 5 920, 6 320, 5 910, 6 170, 6 180, 5 970, 6 090, 6 210 et 6 620 : les tics de contre-i4c.md. 0 directe, refus notion 0, autres 0 ; 1 manqué à la graine 7, comme avant ; 65 s pour les dix | conforme |
| npm test | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` dans /tmp/contre-i4c-b | 2 521 essais, 2 515 passent, 6 échouent : les six de la dette nommée, seuls. N° 522 et 523 (les deux coupes), 642 (exploration clairsemée), 644 et 645 (les deux famines du tiers lointain), 2326 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 ; J3-111 passe (n° 2431 et suivants). 23 min 48 s murales, avec mes mutations en parallèle | conforme |
| CI de la poussée de 7fd553e | `gh api …/actions/runs?head_sha=7fd553e…` : run 49603157524, job 152751724014 ; `gh api …/actions/jobs/152751724014/logs` | 2 521 essais, 2 515 passent, 6 échouent : les mêmes six (522, 523, 642, 644, 645, 2326) | conforme |
| npm run verifier | `nice -n 19 npm run verifier` | code 0, 229 fichiers, syntaxe correcte, 5,0 s | conforme |
| J3-111 | `node tools/verif-j3.mjs --taches` à 7fd553e | `ok: true`, 0 violation. L'attente « I4c-1 : contre-épreuve « non tenu (M1 majeur … » » est levée par la ligne de cette contre-épreuve | conforme |

J2-38 n'est pas relancé : la correction ne touche ni les lieux de l'acte I ni leurs automates (`git diff --stat` ci-dessus).
Le test d'allocation C2 n'est pas relancé non plus : lentilles.js ne change pas, et la ligne de texte n'est pas dans la
boucle de redessin.

## 3. Défauts neufs

**n1 (mineur, rapport). « En portrait » au § 8.2 de lot-i4c.md.** La ligne « Captures reprises » dit que les relevés
diffèrent « en portrait, par les boutons remontés de 17 px ». Le déplacement est dans `releve-823.json` (y 641 → 624, les
11 boutons de rivale et de merci). 823 × 707 est l'écran « paysage » des essais (`ECRANS`, tests/aides/touchers-j2.mjs l. 24). `releve-369.json`
(le portrait) ne change que par la ligne de l'Humeur. À lire : « à 823 × 707 ».

**n2 (mineur, rapport).** Le § 8.1 et le message de b2783ce parlent de « cinq assertions » refondues. Le diff en refond six :
trois dans feuilles-u1-acte2 et trois dans rivale-acte2. Chacune a sa forme d'avant citée : rien n'est perdu, seul le compte
est faux.

## 4. Au directeur

Ces points restent ouverts du lot et des deux contre-épreuves. Aucun ne vient de la correction.
1. **Texte de la ligne de l'Humeur** (décision 44) : à l'acte II, la forme d'I4 sans borne est remise. À l'acte I, « au
   plus + 5 » (Choix 8 d'U1c, U1d, `tests/textes-u1d.test.mjs` l. 178 à 190) dit la borne du report de campagne, alors que
   `HUMEUR` va de − 10 à + 10 dans tout lieu. C'est hors d'I4c et à trancher (lot-i4c.md § 8.3, point 1).
2. **Lecture de 141 (c)** : 16 px (2 × RAYON_EPINGLE) ou 48 px (la plus petite cible du cahier, J3-101). Elle commande aussi
   m4 : à 16 px d'écart, un anneau mis à l'échelle (14,85 px de rayon à 1400 × 966) toucherait la case de contact.
3. 118 (c) non fait (plan au § 6.6 de lot-i4c.md) ; le [Confirmer] du fantôme reste hors d'U1 ; ATTENTE_APERCU n'est pas
   mesuré ; `lancerFantome` manque à verifier-ecran et à arene-ecran.

## 5. Verdict

**Tenu.** M1 (majeur) est corrigé : l'essai d'abord, vu en échec, puis le code ; pris par H1 et par trois mutations à moi.
m1 à m3 ont chacun leur essai, commis seul et pris par la mutation qui survivait et par une forme à moi. m4 est déclaré
non fait et porté au directeur. Le refus de n1 est justifié. Les relevés, verifier-ecran, la sonde (18 sur 18), npm test
(seule la dette échoue, en local comme en CI) et verifier sont reproduits. Il reste deux notes de rapport (n1, n2).
