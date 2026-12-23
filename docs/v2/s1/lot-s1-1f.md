# Lot S1-1f du sprint S1 : le corps n'obéit qu'au joueur

Décision 154 du cahier du J3 (§ 0.36), points a à i, l, m et n. Base : `j3` = e32a45a. Essais d'abord, vus échouer, puis code.
Toutes les mesures sont prises **sous charge** (4 cœurs partagés, `nice -n 19`). Aucun run de CI, aucune mesure de coût.

**En bref.** Sans Appel, le corps ne part plus nulle part où le joueur ne l'a pas envoyé, et l'écran le dit. Le prix est à
Premier contact : le naïf y gagne 8 parties sur 10 (10 avant), la politique à l'écran 9 (10 avant). Les causes sont au § 4.

| Point | Verdict | Valeur |
|---|---|---|
| a, pousser seul | **fait** | une donnée de lieu, `pousseChoisie` 1, aux six lieux |
| b, deux fusions, mesures rejouées | **fait, deux pertes et un seuil dépassé** | Scriptés 50 sur 50 ; naïf 8, écran 9 ; S1-10 au Détour 5,7 % pour 5 % |
| c, l'écran dit pourquoi le corps attend | **fait** | essais ; captures regardées |
| d, un flocon n'est pas un Appel | **fait** | l'Appel est une épingle à pointe ; captures avant et après |
| e, la Morsure s'use | **fait** | 300 tics ; victoires au moins égales chez les cinq joueurs |
| f, aucun Appel en silence | **fait** | refus « déjà là » ; tout clic répond ; [Appel] sur la feuille d'Azur |
| g, « d'abord » suspend l'usure | **fait** | A usée 0 sur 10 (10 avant) |
| h, « 0:30 » de La lampe | **fait** | ôté du texte, règle gardée |
| i, le critère du joueur | **fait** | 0 cellule hors d'un flocon ; 0 jeton perdu, graines 1 à 20 |
| l, les essais classés | **fait** | § 5 : 31 relevés, 8 décors, 1 perte, corrigée |
| m, les pertes expliquées | **fait** | § 4 : deux Scriptés apprennent la règle ; trois points au directeur |
| n, n1 et n2 | **fait** | mutations Z1 et Z12 prises |

**Personne n'a encore joué cette version.** Les captures viennent de Chromium sans tête.

## 1. Fait

### 1.1 La règle (a)

- `pousseChoisie` est une donnée de lieu, non un paramètre comme sur la PR 7. L'état du lieu la porte ; `porteeSeule`
  (`pointes.js`) la lit pour le joueur seul. Les rivales, les scènes d'essai et les données gelées gardent l'exploration libre.
- **Une ancienne sauvegarde se relit et garde l'ancienne règle** : l'état relu n'a pas la clé, le joueur explore librement
  jusqu'à la fin de la partie. Rien ne change au milieu d'une partie commencée avant. Essayé sur l'état de version 2 de
  Premier contact, tic 1 000, 600 tics au bit près (`tests/pousse-s1f.test.mjs`) ; les journaux gelés se rejouent au bit près.

### 1.2 L'écran (c, d, e, f, h, n1)

- **Ligne d'état** sans Appel actif ni attendu, à la place des états : panneau Économie au paysage, place des refus au portrait,
  jamais en carte. Elle s'efface devant un refus.
- **Curiosité** : l'aperçu d'un cran compte les cellules en quête avec la portée de ce cran.
- **L'Appel est une épingle** : tête ronde au-dessus, pointe sur la cible, trouée quand elle vise le sol, en tirets tant que le
  tic ne l'a pas prise. La tête se touche. Les épingles des rivales ne changent pas.
- **Morsure usée** : elle dit « s'use dans », puis tombe avec sa ligne au carnet ; le jeton est libre au même tic.
- **« Déjà là »** (raison 35) : ni jeton ni épingle pris. Un flocon tenu en partie reste appelable.
- **La feuille d'Azur**, ouverte par un toucher à côté d'elle, offre [Appel] à l'endroit touché s'il est libre.

### 1.3 Les Scriptés qui apprennent la règle (m)

- **Premier contact**, étape 8 : quand il n'a plus rien à poser depuis 180 tics, il pose un Appel vers la bouche d'Azur.
- **Le détour** : la parade du scalpel s'élargit à 600 tics, vise 16 points et se relance à 180 (`PARADE_SEUL`), sous la seule
  règle neuve. Dix réglages joués, graines 1 à 15 : 10 à 15 victoires ; celui-ci en donne 15.
  Ces deux réglages sont choisis par mesure. La sensibilité est forte : un réglage voisin perd 1 à 5 parties sur 15.

## 2. Les critères, rejoués

Relevés : `docs/v2/s1/releves/s1f-*`. Code joué : 2d39b37 (seuls l'écran, les essais et les sondes ont changé depuis). Graines 1 à 10 sauf mention.

| Critère | Seuil | Valeur | Avant | Commande |
|---|---|---|---|---|
| S1-12, J1-01 et J2-38, quatre lieux de l'acte I | aucune perte | **10 sur 10 chacun** | 10 | `node tools/arene.mjs --critere J2-38 --lieu <lieu> --variante scripte --graines 1-10` ; Éveil : `node tools/sondes/j238-eveil.mjs 1 10`, `node tools/arene.mjs --critere 1 --graines 1-10` |
| S1-12, J1-02 et J2-39, inerte | 0 victoire | **0 sur 10 chacun** | 0 | `node tools/arene.mjs --critere J2-39 --lieu <lieu> --variante inerte --graines 1-10` ; `--critere 2` |
| J3-68, Le dédale | 10 | **10 sur 10**, tics 5 330 à 6 090 | 10, tics 5 760 à 7 100 | `node tools/verif-dedale.mjs --variante complet --graines 1-10` |
| S1-11, naïf | ≥ 7 mercis | **8** (perd 7 et 10) | 10 | `node tools/sondes/merci-contact-v1.mjs --graines 1-10 --joueurs ecran,naif,inerte --json` |
| S1-11, écran | ≥ 9 victoires | **9** (perd 5) | 10 | la même |
| S1-11, inerte | 0 merci | **0** | 0 | la même |
| S1-16 b, naïf avec Tenir | — | **7** (perd 4, 5, 8) | 7 | la même, joueur `naifTenir` |
| S1-08, premier pas de B | ≤ 50 tics | **29** | 29 | `node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30` |
| S1-08, « d'abord », B avant A | ≥ 9 | **10** ; A usée 0 | 10 ; A usée 10 | la même avec `--dabord` |
| S1-05, tout bouton dans la fenêtre | 0 manquement | **0** sur 99 relevés, 1 138 boutons ; 1 au premier passage, corrigé (§ 6.1) | 0 | `node tools/verifier-ecran.mjs --fenetre` |
| J3-100, Le dédale à l'écran | gagné | **gagné** au tic 5 650, 0 commande manquée | gagné | `node tools/verifier-ecran.mjs` |
| S1-09, trait de service | essais | **verts** | verts | `node --test tests/trame-s1.test.mjs tests/ressenti-s1.test.mjs` |
| S1-10, écran, Éveil, Contact, Lampe, Dédale | ≤ 5 % | **0 ; 0 ; 0,1 ; 0 %** | 0 ; 0 ; 0,02 ; 0 % | `node tools/sondes/usure-s1.mjs --lieux … --graines 1-10 --causes --json` |
| S1-10, écran, Le détour | ≤ 5 % | **5,7 % : dépassé** | 4,0 % | la même |
| S1-10, Scripté au Dédale | k ≤ 0 sur 86 | **0 sur 87** | 0 sur 86 | la même avec `--joueur scripte` |

- **S1-10 au Détour n'est pas tenu.** Les 26 épingles restées 300 tics sans progrès le sont toutes pendant une Poussée vers elles,
  sur un morceau coupé du corps : la règle suspend alors leur usure. C'est la cause des 4,0 % d'avant (lot-s1-1a.md § 8, m4) ; la
  parade neuve pousse plus souvent. Les dix parties sont gagnées.
- **Carmin** (non livré, sans usure en T1) : 22,2 % à l'écran, comme avant S1 (22,5 %), et toujours 0 victoire.
- **Écran, graines 1 à 15** : Le détour 15 (14 sans la règle), Premier contact 14, La lampe 14.
- **e, 300 contre rien**, Premier contact : naïf 8 et 8, écran 9 et 9, naïf avec Tenir 7 et 5, Scripté 10 et 10, inerte 0 et 0. 600
  n'a pas eu à être essayé.

## 3. Essais

Vus échouer avant leur code : pousse-s1f (129f264, avant 3e045fc) ; obeit-s1f, 9 sur 10 (3730983, avant 5645999) ; attend-s1f et
le Scripté au repos (cf8aad3, avant b688357) ; ecran-s1f (bd198a4 et 40db3a7, avant 13e2267 ; 01e7627 et 531a350, avant
f4223ff ; ceb3214 et cf2747d, avant 248af7c). `controle-joueur-s1f` est vert dès sa naissance, la règle étant déjà là : ses
mutations le prouvent (A4 le fait échouer 5 fois sur 5).

**Mutations** : `node tools/sondes/mutations-s1f.mjs <copie>`, 35 mutations, toutes prises. Au premier passage deux survivaient :
E7 (la trame tait le temps d'une Morsure) a reçu un essai ; F4 venait d'une garde écrite deux fois, réduite à une. U4 et T3 de
s1a, C7 de s1d, R3 de i3, dont le texte visé avait changé, sont recalées et reprises. Celles de s1a, 26 sur 26, sont
rejouées et prises.

**Suite complète** à 248af7c, `nice -n 19 npm test` : 2 924 essais, 2 918 passent, **6 échouent**, les six de la dette nommée (601,
602, 759, 761, 762, 2693). Aucun intermittent. 1 524 s sous charge. `npm run verifier` : code 0. Une première suite, à 1e150b3, en
montrait trois de plus : la partie restaurée du S1 § 2.3 (§ 5) et le motif R3 de mutations-i3, lu par deux essais.

## 4. Les pertes et leurs causes (m)

| Perte | Cause | Suite |
|---|---|---|
| **Campagne 4**, Premier contact | ses étapes d'une fois passées, le Scripté ne pose plus rien ; la pousse libre finissait son travail | corrigée : étape 8 |
| **Campagne 3**, Le détour (neuve) | la parade comptait sur la pousse libre pour rejoindre l'autre rive | corrigée : `PARADE_SEUL` ; campagnes 1 à 10, Éveil et Détour gagnés 20 sur 20 |
| **La lampe, graine 1, au contrôle** | la partie n'était pas perdue : un geste d'Appel bruité manqué (15 décidés, 14 joués) faisait échouer l'essai | aucune perte ; gagnée sur `j3` |
| **Flocon caché, graine 6** | partie d'essai jouée sur des données du J2 sous la règle neuve | aucune perte : flocon révélé et tenu 10 sur 10 au lieu livré (tics 2 769 à 3 889 ; 2 799 à 3 509 en pousse libre) |
| **Azur garde 8 cellules, campagne 1** | journal gelé rejoué sous une règle qui le fait diverger | aucune perte : sur ses données, Azur finit à 0 |
| **Le dédale, cul-de-sac, graine 1** | l'entrée dans un cul-de-sac est exigée (112 e : au moins 5 parties sur 10) | aucune perte : 9 sur 10 (8 avant), 10 victoires, plus tôt |
| **Premier contact, écran, graine 5** | l'Appel de la bouche, posé par un geste bruité en (76, 55) pour (77, 56), s'arrête à deux cellules de la brèche ; la pousse libre comblait l'écart | **perdue, au directeur** (§ 7, 1) |
| **Premier contact, naïf, graines 7 et 10** | il met ses trois jetons en Morsures (38 à 42 par partie, 4 ou 5 Appels). Une Morsure n'attire pas le corps : il ne pousse plus et fond (63 cellules au tic 2 400, contre 153 en pousse libre) | **perdue, au directeur** (§ 7, 2) |
| **La lampe, écran, graine 7** | cœur perdu au tic 4 794 ; perdue aussi en pousse libre (4 829) | antérieure, déjà au directeur depuis S1-1a |

Essayé et non gardé pour la graine 5 : reconnaître l'épingle à deux cellules près et rejouer l'Appel. Il part, la partie se perd
quand même.

## 5. Les essais cassés, un par un (l)

Numéros du job 158103581135 (v2, PR 7). Six sont de la dette : 526, 527, 646, 648, 649, 2332. Restent 40.
Sur v2 la règle était un paramètre posé à tout lieu chargé, journaux gelés compris. En donnée de lieu, elle ne touche plus une
partie enregistrée. **Aucun relevé n'a donc été réenregistré** et aucune attente n'a été recopiée d'une sortie : chaque relevé
se rejoue au bit près sur les données de son temps (`sansS1`). « Tel quel » : l'essai n'a pas été touché.

| N° | Essai | Classe | Ce qui le rend vert |
|---|---|---|---|
| 120 | arène J2, lignes des batteries | relevé | tel quel |
| 127 | journal J1-01, graine 1 | relevé | tel quel |
| 152 | I7, l'écran décide comme le Scripté | relevé | tel quel |
| 153 | I7, graine 1 de chaque lieu au contrôle | relevé | tel quel ; les données livrées ont leur propre essai, vert |
| 156 | I7, coupes à la Lame, graines 3 et 7 | décor | joué en pousse libre et au lieu livré, forme citée |
| 225, 226 | banc du Détour, tic 1 320 | relevé | tels quels |
| 306 | campagne 1, Azur éteinte | relevé | tel quel |
| 313 | J3-98, Dédale | relevé | données de son temps, forme citée |
| 356 | carte de lecture et menace, sur journaux | relevé | tel quel |
| 412 | campagne 4, Premier contact | **perte** | le Scripté apprend la règle ; essai inchangé |
| 417 | U1e (b), anneau d'Azur | décor | pousse libre, forme citée |
| 723, 724 | expert, Veine et Boucle du Détour | décor | tels quels (données de leur temps) |
| 744 | fantôme de deplacerCoeur | décor | tel quel (couloir d'essai, sans la donnée) |
| 1063 à 1066 | J2-45, trois lieux et la campagne | relevé (4) | tels quels |
| 1079 | état de version 1 | relevé | tel quel |
| 1296, 1297, 1298, 1300 | J2-45, moteurs | relevé (4) | tels quels |
| 1381 | J3-89, Dédale | relevé | données de son temps, forme citée |
| 1540, 1546 | page, campagne et conseil | relevé (2) | tels quels |
| 1684 | sauvegardes du J1 et du J2, plafond | relevé | tel quel |
| 1920, 1928 | J2-46, campagne et version 2 | relevé (2) | tels quels |
| 1961, 1962 | J2-55, touchers bruités, sur journaux | relevé (2) | tels quels |
| 1964 à 1967 | J2-58, première apparition, sur journaux | relevé (4) | tels quels |
| 2267 | J3-85, habituation | décor | tel quel (lieu fabriqué, sans la donnée) |
| 2309 | trame, aller-retour | décor | tel quel (Éveil livré, dont le cours diffère de celui de v2) |
| 2475 | F6 révélé, graine 6 | relevé | tel quel |
| 2477 | J3-100, couloir gagné | décor | tel quel (couloir d'essai, sans la donnée) |

Ceux que `j3` ajoute (suite jouée à 3e045fc) :

| Essai | Classe | Ce qui le rend vert |
|---|---|---|
| S1-13, allocations de Tenir | décor : au tic 300, aucune cellule hors d'un flocon | pousse libre, forme citée |
| I7, la loupe et les puces, graines 3 et 7 | décor | données de son temps, forme citée |
| S1 § 2.2, « d'abord » et la fenêtre de service | décor | pousse libre, forme citée |
| J3-90, Carmin, 110 tics comptés | relevé | données de son temps |
| fumée de delie-carmin | relevé | données de son temps, option `source` |
| S1 § 2.11, Le détour laissé seul | décor | pousse libre, forme citée |
| S1 § 2.6, journal sans `ordre` | relevé | données de son temps |
| S1 § 3.1, Éveil, champ 50 | décor | forme citée |
| verif-carmin (9), ronde 4 | relevé | données de son temps |
| J3-110 et J3-84, registres | relevé | relivraison et lignes au registre, faites |
| S1-08, `--usure n` (vu à la fin) | décor : « d'abord » n'use plus A (g) | la même partie sans « d'abord », forme citée |
| S1 § 2.3 et § 2.4, partie restaurée (vu à la fin) | décor : « d'abord » suspend l'usure de l'enclos (g) | attente tirée de la règle, une reprise de plus au tic 375, forme citée |
| verif-dedale (1), liste des leviers | relevé | le levier 154 a y entre, forme citée |

## 6. Design

### 6.1 Critique (design:design-critique), captures regardées

`docs/v2/s1/captures/s1f-*`, prises par `tools/banc/epingles-s1f.mjs`. De 823 × 707, seule `s1f-contact-823-repos.png` est versée ; les autres ont été regardées.

**Avant** (`s1f-contact-1400-poses-avant.png`, `s1f-contact-369-poses-avant.png`) : trois petits cercles crème posés sur leur cible. Le
flocon est aussi un disque clair. Seule la couleur les sépare ; sur un flocon, l'Appel se perd dans le disque.
**Après** (`…-poses.png`) : trois épingles, tête ronde et pointe. Elles se lisent sans légende aux trois tailles ; aucune ne se
confond avec un disque. `…-attente.png` : la même forme en tirets.

| Constat | Gravité | Suite |
|---|---|---|
| Deux signes de même forme, la couleur seule les sépare | critique | corrigé : la forme change |
| La ligne d'état coupée par le bord du panneau à 1400 | critique | corrigé : elle va à la ligne, sur trois lignes |
| À 823 × 707, à Carmin, cette ligne élargissait l'Économie de 30 px sous une bulle (banc S1-05) | modéré | corrigé : la ligne tient dans la place du panneau |
| Au portrait, la ligne d'état avait la couleur d'un refus | modéré | corrigé : crème, un refus reste orangé |
| Ligne absente à l'Éveil au portrait | modéré | corrigé |
| La cible du toucher était la pointe, la tête ne répondait pas | modéré | corrigé |
| À 823 × 707, une épingle peut passer sous le panneau Objectif | mineur | non corrigé : le panneau couvrait déjà la toile |

Ce qui marche : l'œil va d'abord à la tête de l'épingle, puis à la pointe, donc à la cible ; plein ou troué dit flocon ou sol.

### 6.2 Textes (design:ux-copy)

| Où | Texte |
|---|---|
| État, cran 0 ou sans Curiosité | « Aucun Appel : ton corps attend. Touche un endroit pour l'y envoyer. » |
| État, cran 1 | « Aucun Appel : ton corps suit l'odeur des flocons. Touche un endroit pour l'y envoyer. » |
| État, cran 2 | « Aucun Appel : ton corps explore partout. Touche un endroit pour l'y envoyer. » |
| Curiosité 0, 1, 2 | « ne pousse jamais seul » ; « suit l'odeur des flocons » ; « explore partout » |
| `lampe.debut` | « Curiosité 1 : ton corps suit l'odeur des flocons. À 2, il explore partout. Bouton Pouls. » |
| La lampe, objectif | « 2. Après la lampe, tiens le flocon riche. » |
| Refus 35 | « Ton corps y est déjà : vise un endroit qu'il n'a pas atteint. » |
| Morsure usée | « Ta Morsure vers <direction> s'est épuisée : son bras n'avance plus. » |
| Morsure due abandonnée | « Morsure annulée : autre chose s'est ouvert. Touche la rivale pour recommencer. » |

La forme est la même partout : ce qui se passe, puis le geste à faire. Les trois états reprennent mot pour mot les trois crans.
Écartés : « Ton corps se repose » (faux, il se nourrit) et « Pose un Appel » (suppose le mot connu).

## 7. Au directeur

1. **Premier contact, écran, graine 5.** Un Appel tombé à deux cellules du but ne se rattrape plus seul. Faut-il que l'Appel
   vers un passage accroche la brèche la plus proche ? Ce serait une règle.
2. **Un joueur qui ne fait que mordre perd.** Sa Morsure n'attire pas le corps et prend ses jetons. L'écran le dit (« Aucun Appel : ton
   corps attend »), le naïf ne lit pas. Trois voies : l'accepter ; un conseil après deux Morsures sans Appel ; une Morsure
   qui attire le corps, une règle.
3. **S1-10 au Détour, 5,7 %.** Accepter la cause (la Poussée suspend l'usure), ou compter l'attente à part dans la mesure.
4. **La lampe, écran, graine 7**, perdue avec et sans la règle.
5. **`pousseChoisie` et `usureMorsure` sont des données de lieu.** Tout lieu à venir doit les donner ; sans elles il suit l'ancienne règle.

## 8. Écarts

- `pousseChoisie` était un paramètre sur la PR 7 ; c'est une donnée de lieu. Sans cela, une trentaine de relevés seraient à refaire et une partie
  sauvée changerait de règle en route.
- La ligne d'état suit le cran : la phrase de 154 (c) serait fausse aux crans 1 et 2. Rien ne s'écrit sous l'ancienne règle.
- Champ 49, colonne 7 (réservée) : la règle de pousse en cours. `observer()` gagne le mot « pousse ».
- L'usure d'une Morsure a sa donnée, `usureMorsure`, au lieu de `usure` : une ancienne sauvegarde garde sa règle. Elle se lit à la
  fin d'un pouls, donc entre 300 et 360 tics.

## 9. Non fait, limites

- Aucun joueur neuf (S1-1e). Aucun navigateur autre que Chromium, aucun téléphone.
- La vue à l'écran de la Morsure usée et de la feuille d'Azur est prouvée par essais, pas par une capture.
- Les Scriptés sont réglés aux graines 1 à 15 ; au-delà, rien n'est mesuré. Aucune batterie longue.

## 10. Corrections après contre-épreuve

Réponse à `contre-s1-1f.md` (renvoyé : D1 majeur, m1 à m6). Les sept défauts sont réels, aucun n'est refusé. Toutes les mesures sont
**sous charge**.

### 10.1 Défaut par défaut

| Défaut | Correction | Preuve |
|---|---|---|
| **D1** « d'abord » fait perdre une Morsure (154 g) | Le compteur d'une Morsure attend tant qu'une autre épingle porte « d'abord » : la même suspension que pour un Appel, une seule fonction pour les deux. `modele.md` à jour | essais b199e7b, vus échouer (« partie 420 tics après sa pose »), code 297a1ac. Usée 10 fois sur 10 avant, 0 sur 10 après, en 1 500 tics ; sans « d'abord », rien ne change (graines 1, 6, 8 à 1 439) |
| **m1** captures non versées | Les neuf `s1f-*` sont versées (f6b9118). La phrase du § 6.1 et le titre de 1e150b3 sont vrais depuis ce commit seulement ; à 1e150b3, ils étaient faux | `git ls-files docs/v2/s1/captures` |
| **m2** [Appel] près d'Azur toujours « étendue » | La feuille garde la cible qu'aurait eue le même toucher sans Azur. [Appel] s'offre aussi sur les feuilles de structure et de tronçon d'une rivale (93 et 94) | essai c0ca191, code b398ae9. Graine 3, tic 2 500 : 34 touchers sur 138 envoyaient une autre cible, 0 après, au doigt et à la souris |
| **m3** 5645999, commit de code, modifie des essais | **Écart reconnu, non réparable** : le commit est poussé, l'historique ne se réécrit pas. Il touche `obeit-s1f`, `trame-format`, `trame-j2` et `trame-s1` | Ici, chaque essai a son commit, avant le code, sauf un : b398ae9, commit de code, déplace aussi le flocon de l'essai de c0ca191 (y 57 → 58 ; son message le dit ; n1 de contre-s1-1f-b.md) ; les fumées de la sonde de mutations bougent avec elle |
| **m4** comparaison sans `usureMorsure` non rejouable | `merci-contact-v1.mjs --usureMorsure n` ou `sans` ; quatre relevés versés, `releves/s1f-merci-sans-usure-*.jsonl` | essai 2ce97cf, code b398ae9. Sans l'usure : écran 9, naïf 8, naïf qui tient 5, inerte 0 |
| **m5** K8, K6b, K11 sans essai | Trois essais (ec3ae37), dont une Morsure qu'Azur pose vraiment : l'ancien essai était vide | Chaque mutation fait échouer un essai ; elles sont E8, A7 et E9 de la sonde |
| **m6** bulle sur le panneau Pouls | La bulle évite le panneau Pouls ou la feuille ouverts, et les panneaux du haut à leur taille vraie. Le banc compte en tics | § 10.2 |

### 10.2 m6 en détail

- **Reproduit à l'identique**, dans les conditions de la contre-épreuve (temps des images, dessins WebGL coupés dans une copie
  jetable) : La lampe, graine 1, 4 manquements, 194 × 69 et 365 × 98 px. Avec la correction : 0. Captures regardées : la bulle est
  au-dessus du panneau, qui se lit en entier.
- **Compter en tics ne suffisait pas.** Le banc rendait alors 0 avec l'ancien `hud.js` aussi : la bulle, 100 tics, était partie avant
  l'ouverture du panneau. Il relève donc maintenant chaque bulle à sa venue, le panneau Pouls ouvert, et un lieu à [Pouls] sans une
  seule bulle relevée est un manquement.
- **Deux coupes de plus, trouvées ainsi, déjà là avec l'ancien `hud.js`** : Le détour, 1400 × 966, sur la Menace, 153 × 31 px ; La lampe,
  823 × 707, sur l'Économie, 166 × 8 px. La bulle se plaçait sur une hauteur estimée. Elle suit maintenant la taille mesurée, jeu
  arrêté compris (essais 1001851 et b62b531, code 28ab057).
- **Résultat, six lieux, graine 1** : 153 relevés, 1 948 boutons, 0 manquement, 0 texte coupé.
- **Limite.** Avec les dessins WebGL, le banc ne finit toujours pas dans ce conteneur (arrêté sans un relevé). Le 0 vaut pour la page
  sans eux ; ils ne placent aucun panneau.

### 10.3 Mesures rejouées après D1

| Mesure | Résultat à 297a1ac |
|---|---|
| S1-08 | premier pas de B, médiane 29 tics ; B avant A 10 sur 10 et A usée 0 avec « d'abord » |
| Premier contact, graines 1 à 10 | identique ligne à ligne pour les quatre joueurs. Sur 10 : écran 9, naïf 8, naïf qui tient 7, inerte 0 |
| S1-10, politique à l'écran, cinq lieux | 55 lignes sur 55 identiques ; Le détour reste à 5,7 % pour 5 % |
| S1-10, Scripté au Dédale | 0 usée sur 87 |
| J2-38, Premier contact et La lampe | 10 parties sur 10 identiques à chaque lieu, toutes gagnées |

D1 ne change donc aucune partie mesurée ici.

Mutations : `mutations-s1f.mjs` passe de 35 à 50, toutes prises (45 à 3015e19, puis B1 à B8 à f752b2b) ; U4 de `mutations-s1a.mjs`,
recalée, est prise.

Suite complète à f752b2b, d'un seul tenant : 2 936 essais, 2 930 passent, 6 échouent, les six de la dette (601, 602, 761, 763, 764, 2705),
3 676 s sous charge. `npm run verifier` : code 0.

### 10.4 Au directeur

1. **Une bulle ancrée à un panneau** (« Délié », sous l'Économie) ne passe pas par cette recherche. Elle pourrait croiser le panneau
   Pouls monté. Je ne l'ai pas vue le faire ; aucune partie du banc ne la montre. Proposition : un essai et la même recherche.
2. **[Appel] s'offre sur les feuilles de toute rivale**, pas seulement d'Azur : la règle de 154 (f) y vaut de même. À confirmer.
3. **S1-10 au Détour, 5,7 %** : inchangé, la question du § 7, point 3, reste ouverte.
4. **« Mordre n'attire pas le corps »** : aucun texte ne le dit. Je n'en ai pas ajouté ; proposition : S1-1e.
