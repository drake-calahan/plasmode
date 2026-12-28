# Seconde contre-épreuve de la tâche S1-1f, après ses corrections (décision 70 f)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-1f. Tête éprouvée : `j3` = 06cd70b, seize commits après 9c59bb7
(`contre-s1-1f.md`, renvoyé). Copie propre : `/tmp/contre-s1-1f-b` ; le rejeu de l'historique, les mutations et le banc de la fenêtre
se jouent dans deux autres copies jetables. Tout est joué **sous charge** (`nice -n 19`). Aucun run de CI, aucune mesure de coût.

**Verdict : tenu.** Les sept défauts (D1, m1 à m6) sont réels, et l'auteur n'en a refusé aucun. Six sont corrigés et chaque correction
est reproduite ; m3 est reconnu, non réparable, noté par la décision 154 (p) 5. Aucun défaut bloquant ni majeur ne reste. Trois
mineurs neufs (n1 à n3), qui ne demandent pas de troisième passe.

## 1. Défaut par défaut

| Défaut | Avant, rejoué à 9c59bb7 | Après, à 06cd70b | Verdict |
|---|---|---|---|
| **D1**, « d'abord » fait perdre une Morsure (154 g, p 1) | la Morsure tombe après 420 à 900 tics, **10 graines sur 10**, « d'abord » encore posé (jusqu'à 1 060 à 1 400) | **0 sur 10** en 1 500 tics. Sans « d'abord », mêmes tics avant et après (graines 1, 6 et 8 à 1 440) | tenu |
| **m1**, captures non versées | aucune `s1f-*` dans le dépôt | les neuf y sont ; deux regardées ; le rapport dit que ses phrases étaient fausses avant f6b9118 | tenu |
| **m2**, [Appel] près d'Azur | 47 cibles fausses ; 117 feuilles de structure ou d'épingle d'Azur sans [Appel] | § 2 : 0 cible fausse, 0 feuille sans [Appel] | tenu |
| **m3**, 5645999 mêle code et essais | inchangé | écart écrit au rapport ; l'historique ne se réécrit pas (154 p 5) ; mais voir n1 | noté |
| **m4**, comparaison non rejouable | l'option n'existait pas | `--usureMorsure sans`, graines 1 à 10 : identique aux quatre relevés versés, ligne à ligne ; écran 9, naïf 8, naïf avec Tenir 5, inerte 0 | tenu |
| **m5**, K8, K6b, K11 sans essai | survivaient | prises (E8, A7, E9), chacune par un essai neuf ; Azur mord vraiment dans le sien | tenu |
| **m6**, bulle sur le panneau Pouls ouvert | La lampe, 4 manquements, aux mêmes tailles (194 × 69 et 365 × 98 px) | § 3 : 0 | tenu |

D1, ce que j'ai ajouté :
- Une partie sauvée pendant la suspension rend la même empreinte à la reprise, et 900 tics plus loin (graines 1 à 3).
- 12 suites de gestes au hasard, 196 « d'abord », 28 800 tics : 18 Morsures usées, aucune pendant qu'une autre épingle portait
  « d'abord » ; jamais un jeton sans épingle, ni un « d'abord » qui vise une épingle partie.
- Une Morsure qui porte elle-même « d'abord » s'use encore (3 graines sur 3), comme le veut la règle : « une autre ».

## 2. m2 sur de vraies parties

Trames du Scripté de Premier contact, graines 1 et 3, tics 1 500 et 2 500 ; toutes les cellules à 4 cellules d'Azur au plus. La cible
envoyée est comparée à une règle que j'ai écrite à part (le flocon sous le doigt, sinon le plus proche dans l'aimant, sinon la cellule).

| Fenêtre | [Appel] joués | Cible juste | Remarque |
|---|---|---|---|
| 1400 × 966, doigt | 613 | 611 | 2 égalités : deux cellules du même flocon à même distance |
| 1400 × 966, souris | 42 | 42 | |
| 369 × 905, doigt, loupe comprise | 782 | 781 | 1 égalité, de même |

## 3. m6 et S1-05

Banc `verifier-ecran --fenetre`, dessins WebGL coupés dans la copie, comme à la première contre-épreuve.

| Code et banc | Résultat |
|---|---|
| 9c59bb7, son banc, La lampe | 4 manquements, les mêmes qu'à la première contre-épreuve |
| banc neuf, ancien `hud.js` et `ecran-j2.js` | Le détour 1 (Menace / bulle, 153 × 31 px) ; La lampe 1 (Économie / bulle, 166 × 8 px) |
| **06cd70b, six lieux, graine 1** | **153 relevés, 1 948 boutons, 0 manquement**, 0 texte coupé |
| 06cd70b, La lampe, Premier contact, Le détour, graines 2 et 3 | 168 relevés, 0 manquement |

Par calcul : les onze bulles, 117 ancres, panneau Pouls ou feuille ouverts, cinq fenêtres de paysage : 12 870 places, 0 sur le panneau,
0 hors de la fenêtre, 0 saut d'une image à l'autre (avant : 4 176 sur le panneau). Au portrait, aucune bulle n'est montrée. Deux
captures regardées (La lampe 823, Le détour 1400) : la bulle et le panneau se lisent en entier.

Limite : je n'ai pas rejoué ce banc avec les dessins WebGL ; l'auteur dit qu'il n'y finit pas.

## 4. Essais avant le code

Rejoués commit par commit. Aucun commit d'essais ne touche `src/`. Les seize messages portent les deux lignes de fin.

| Essais → code | Échecs aux essais | Échecs au code |
|---|---|---|
| b199e7b → 297a1ac (D1) | 3 sur 18 | 0 sur 18 |
| ec3ae37 (m5, essais de règles déjà là) | 0 sur 18, comme attendu ; jugés par mutation | |
| c0ca191 → b398ae9 (m2) | 1 sur 14 | 0 sur 14 (voir n1) |
| 2ce97cf → b398ae9 (m4) | 1 sur 1 | 0 sur 1 |
| 7bd103e → 43d7b87 (m6) | 2 sur 33 | 0 sur 33 |
| 1001851, b62b531 → 28ab057 (m6) | 2 sur 20, puis 2 sur 20 | 0 sur 36 |

Diff lu ligne à ligne. Les deux essais refondus citent leur ancienne forme et demandent plus qu'avant. Aucune donnée de lieu ne change.

## 5. Mutations

`mutations-s1f.mjs`, en un seul passage à 06cd70b : **50 sur 50 prises**. U4 de `mutations-s1a.mjs` : prise.

Les miennes, 16, sur les corrections : 3 prises, 13 survivent.

| Mutation | Sort |
|---|---|
| L2, L3 : le compteur remis à zéro, ou ralenti, sous « d'abord » ; L7 : changer de puce perd l'endroit touché | prises |
| L4, L5 : une Morsure qui porte « d'abord » ne s'use plus, ou plus son compteur | **survivent** (n2) |
| L6 : à travers la loupe, l'aimant pris à l'échelle de la carte | **survit** (n2) |
| L9 : la feuille d'une proposition sans [Appel] | **survit** (n2) |
| L13, L14, L15 : largeur vraie de l'Économie, descente de la Menace, hauteur vraie de l'Objectif ignorées | **survivent** (n2), au banc de la fenêtre aussi (graine 1) |
| L1 : borne `<=` pour `<` | survit ; équivalente à la lecture (`vu` ne vaut jamais le tic en cours à cette étape) |
| L8, L10 à L12, L16 | survivent ; je n'ai pas trouvé d'effet visible, sans le prouver |

## 6. Mesures rejouées après D1, et suite

Comparées ligne à ligne aux relevés versés, durées ôtées : **aucune différence**.

| Mesure | Résultat |
|---|---|
| S1-08 | premier pas de B, médiane 29 tics ; avec « d'abord », B avant A 10 sur 10, A usée 0 |
| Premier contact, graines 1 à 10 | écran 9, naïf 8, naïf avec Tenir 7, inerte 0 |
| S1-10, écran, cinq lieux | 55 lignes ; Le détour **5,7 % pour 5 %**, accepté par 154 (o) 3 ; ailleurs 0,07 % au plus |
| S1-10, Scripté au Dédale | 0 usée sur 87 |
| J2-38, Premier contact et La lampe | 10 sur 10 à chacun |

`npm test` à 06cd70b, d'un seul tenant : 2 936 essais, 2 930 passent, **6 échouent, ceux de la dette nommée** (601, 602, 761, 763, 764,
2705), 4 916 s. Aucun intermittent. `npm run verifier` : 239 fichiers, code 0.

## 7. Défauts neufs

**n1, mineur : b398ae9, un commit de code, modifie l'essai de c0ca191** (le flocon passe de y = 57 à y = 58). Le message du commit le dit,
mais le rapport (§ 10.1, ligne m3) écrit que « chaque essai a son commit, avant le code ». C'est la faute que m3 relevait. L'essai n'est
pas affaibli : F5, F6 et F7 le font échouer. Attendu : la phrase corrigée.

**n2, mineur : six gardes des corrections n'ont pas d'essai** (L4, L5, L6, L9, L13 à L15 ; L4 et L5 sont la même garde). Le code est juste
là où je l'ai joué : la Morsure « d'abord » s'use, la loupe vise juste. Attendu : un essai pour chacune, en S1-1e.

**n3, mineur, antérieur au lot : la bulle « Délié » ancrée sous l'Économie coupe le panneau Pouls remonté.** L'auteur le soupçonnait sans
l'avoir vu. Sur trame fabriquée, avec une menace au bas du disque : 152 × 71 px à 1400 × 966, 102 × 51 px à 823 × 707 ; rien quand le
panneau est à sa place. Cause : `placeBulle` rend la place d'une ancre « place » sans la chercher. Aucune partie jouée ne la montre.
Attendu : la même recherche de place, essai d'abord, en S1-1e (154 p 4 lui donne déjà les bulles et S1-05).

## 8. Au directeur

1. Rien ne bloque S1-1e. n1 à n3 peuvent y aller.
2. [Appel] sur les feuilles de toute rivale : l'auteur demande une confirmation. La décision 154 (p) 2 la donne (« une feuille ouverte
   près d'une rivale », « toutes ces feuilles l'offrent »). Ce n'est plus une question.
3. S1-10 au Détour et « mordre n'attire pas le corps » sont tranchés par 154 (o) 3 et (o) 2.
4. S1-05 est à 0 sans les dessins WebGL ; à rejouer sur une machine à vrai rendu.

## 9. Non vérifié

Un joueur humain, un vrai téléphone, un autre navigateur, la page avec ses dessins WebGL. La feuille d'une proposition (acte II) avec
[Appel] n'est vue que dans le code.
