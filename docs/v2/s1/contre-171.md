# Contre-épreuve du lot 171 (branche `claude/attente-perd`, tête `8e547ba5`)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot. La troisième, sur la décision 177, est dans `contre-171-b.md`.

Scripts, sorties et copies : un dossier de travail de la relecture, hors du dépôt (`$B` ci-dessous). `$B/der/` est
la tête relue, `$B/tete/` la tête `84f0554a`, `$B/tetesans/` la même avec le Scripté d'avant. « Avant » : `43e914f5`.
La première relecture, sur `bb8c913d`, est gardée plus bas.

## Verdict sur `8e547ba5` : tenu avec réserves

Les règles 171, 175 et 176 font ce que leurs textes disent. Aucun défaut bloquant ni majeur ne reste. Cinq réserves mineures suivent. Le verdict ne
couvre pas les quatre plans sur 1 à 40 et 41 à 80 (critères 171-1 et 171-2) : ces séries tournent encore chez l'auteur. Elles doivent venir du code
de 176, parce que cette règle peut aussi donner une victoire de plus au joueur qui attend.

## Ce que sont devenus mes défauts

| défaut | gravité | état |
|---|---|---|
| D1, politique d'écran 17 sur 20 | bloquant | corrigé : 19 sur 20 (relevé de l'auteur, graine 12 perdue), juste à la borne |
| D2, elle réagit à un Appel et à un cœur cachés | majeur | corrigé (`84f0554a`) : épingle et flocon révélés, départ du joueur |
| D3, J2-38 en baisse aux graines 51 à 70 | majeur | corrigé : 17 sur 20 ; 66 sur 70 en tout, comme avant |
| D4, une Morsure ou un Tenir la presse | mineur | corrigé |
| D5, mutations survivantes | mineur | en partie : voir R2 |
| D6, un cœur provisoire la dit affamée | mineur | corrigé partout par `coeurCompte` |
| D7, papiers | mineur | en partie : voir R4 |
| D8, la campagne croit épargnée une Azur sans cœur (`157dfe13`) | majeur | corrigé (`8e547ba5`, `sortRivale`) |

D8 en détail. J2-38, graine 5 : victoire au tic 3 820, Azur a 111 cellules et aucun cœur. Le sort porté valait `null`, la page du jour 5 disait
« Elle a épargné la bleue. » et la fin d'acte « Azur jamais rencontrée ». `node $B/scripts/portee.mjs $B/fin/ 5` le montre ; avec `$B/der/`, le sort
est « eteinte » et les deux textes disent « éteinte ».

## Réserves

### R1, mineur : rien n'éprouve que le lieu donne le départ du joueur
- La hâte ne marche que si `charger.js` (ligne 550) pose `lieu.departJoueur`. L'essai pose la valeur lui-même. Sans cette ligne, la hâte disparaît
  du jeu en silence, et avec x et y échangés elle se trompe de côté.
- Reproduction : `node $B/scripts/mesmut2.mjs <copie> N1,N2` : 16 essais (prevoyance-171, conduite-s1), 0 échec pour chacune. N1 passe aussi, sur `157dfe13`, sous 119 essais qui chargent
  le lieu ou rejouent Premier contact ; le seul échec (la fumée de 163 b) y était déjà sans la mutation, et `8e547ba5` l'a corrigé.
- Correction : dans `conduite-s1` ou `donnees-lieux`, charger `contact.json` et comparer `etatJ2.lieu.departJoueur` à `depart` ; ailleurs, absent.

### R2, mineur : cinq de mes mutations survivent encore
- `node $B/scripts/mesmut2.mjs <copie> N3,N4,Y1,Y2,Y3` : N3, l'Appel d'une autre rivale la presse ; N4, seule la première épingle du joueur la presse ;
  Y1, le Scripté privé de coupe s'approche quand même ; Y2, un bras à approcher n'empêche plus de presser ; Y3, l'approche redemandée sans délai.
- N5 et N6 (cœur mort dans `coeurCompte`) sont prises. N4 mérite un essai : deux Appels, le second sur le flocon visé.

### R3, mineur : la carte peut nommer la faim quand le cœur est mort autrement
- `lignesFin` ajoute « Ce qui a compté… » dès que `choix === 'coeurMort'` et `azur.siege`, sans demander les six pas. `siege` est vrai après un seul pas
  assiégé. Azur assiégée 1 s, puis son cœur tué au contact : la carte dit « Elle n'avait plus de quoi manger. »
- Reproduction : `lignesFin('contact', 'objectif', 'coeurMort', { pas: 6, serie: 1, siege: true, … })` rend les deux lignes. Pas vu en vraie partie.
- Correction : demander aussi `azur.serie >= azur.pas`, ou que son dernier cœur n'ait rien eu à manger.

### R4, mineur : papiers
- L'en-tête de `objectifs.js`, lignes 19 et 20, dit encore « Victoire […] si Azur n'a plus de cellule vivante ou si elle est épargnée ».
- `docs/v2/s1/lot-171.md` garde `@@MESURES@@` et `@@CI@@`. Y inscrire J2-38 sur 70 graines, et ce que valent les gestes ajoutés au Scripté (plus bas).

### R5, mineur : les neuf derniers tics
- L'objectif se juge tous les dix tics, la fin datée au tic 5 999. Un cœur d'Azur mort entre 5 991 et 5 999 donne une défaite au temps, et la carte dit
  « Azur a été à ta merci, mais son cœur est mort avant ton choix. » `node $B/scripts/r176.mjs $B/der/` (fin au tic 40 : mort au tic 31, perdu).
- C'était déjà le cas pour la dernière cellule. À corriger seulement si l'on veut : juger l'objectif au tic de la fin datée.

## Ce que j'ai vérifié et trouvé juste

1. **Règle 176**, `node $B/scripts/r176.mjs $B/der/` : cœur mort au tic 13, gagné au tic 20 ; Azur jamais vue, pareil ; un relais ou un cœur provisoire
   lui reste, la partie continue, puis se gagne à sa mort. Les deux cœurs meurent au même tic : le joueur perd. Le sien meurt quatre tics après celui
   d'Azur, avant l'évaluation : il perd aussi. C'est l'ordre d'avant (défaites d'abord). Après l'issue, rien ne change plus. Le joueur a la même règle
   à Premier contact (`succession`) : son cœur provisoire le sauve.
2. **Règle 175 et `coeurCompte`** : lue par la merci, le siège, les vivres, la hâte et le champ 51. Plan « trancher », graine 4 : le champ 51 ne montre
   plus jamais le cœur provisoire (1 047 tics avant).
3. **Mutations** : 32 sur 32 prises sur `84f0554a` ; F1 à F5 et les trois motifs récrits (A3, A5, A11) prises sur `8e547ba5`. Les listes de 171 et de
   163 b se vérifient (code 0).
4. **Essais** : 126 essais ciblés sur `8e547ba5`, 0 échec (prevoyance-171, traiter, vivres-coeur-163, scriptes, objectifs, fin-contact-s1,
   carnet-acte1, campagne-acte2). Les sept essais
   I7, dont celui refondu (graines 2 et 7), passent aussi.
5. **Autres lieux** : 10 parties identiques à l'octet entre `43e914f5` et `8e547ba5` (`empreintes-s1c.mjs`, Éveil, Le détour, La lampe, Le dédale,
   Carmin, graines 1 et 2, 7 200 tics). Seul `contact.json` porte l'objectif « rivale ».
6. **J2-38, joué par moi** : `157dfe13`, graines 1 à 10, dix sur dix ; 51 à 70, 17 sur 20 (perdues 51, 67, 68 ; avant 55, 68).

## Les gestes ajoutés au Scripté : jeu raisonnable, gain réel mais petit

| `84f0554a`, J2-38 | 1 à 10 | 51 à 70 |
|---|---|---|
| Scripté d'avant | 9 (perd 3) | 15 (perd 51, 56, 59, 67, 68) |
| Scripté du lot | 9 (perd 5) | 17 (perd 51, 67, 68) |

Il ne lit que la trame, et trancher un bras puis l'autre est ce que ferait un joueur. Sur des graines neuves il gagne deux parties de plus : ce n'est
donc pas un arrangement pour la graine 3. Mais à la graine 5, sa coupe isole le cœur d'Azur, qui meurt 30 tics après la merci, avant sa décision
suivante (une toutes les 60 tics). C'est 176 qui rend cette partie. La règle est juste en elle-même, mais le lot doit dire que le Scripté a été
augmenté deux fois et la règle de victoire une fois pour tenir ce critère.

## Pas vérifié

- Les quatre plans sur 80 graines et la politique d'écran, joués par l'auteur sur le code final. Au moment d'écrire, sur 1 à 11 : attendre3 2, assaut 10,
  trancher 9.
- Le rendu des cartes dans un vrai navigateur ; la batterie entière et les vérifications en ligne.
- Le gain de 176 pour le joueur qui attend n'est pas mesuré à part. Ses deux victoires connues (attendre3, graines 5 et 11) ne lui doivent rien : Azur
  y est à merci puis épargnée (`carte176.mjs`).

---

# Première relecture, sur `bb8c913d` (gardée telle quelle)


# Contre-épreuve du lot 171 (branche `claude/attente-perd`, tête `bb8c913d`)

Scripts, sorties et copies : un dossier de travail de la relecture, hors du dépôt (`$B` ci-dessous ; `scripts/`, `out/`).
Les commandes se lancent depuis `/tmp/contre-171`, une copie détachée de `bb8c913d` (retirée à la fin ; la recréer pour rejouer).
« Avant » : `43e914f5`.

## Verdict sur `bb8c913d` : renvoyé

La règle fait ce que le § 3.31 dit, au mot près, et elle atteint son but. Mais la tête livrée ne tient pas le critère 171-1 (politique
d'écran, D1, déjà connu de l'auteur), et la hâte lit ce qu'Azur ne voit pas (D2), contre une règle écrite et éprouvée du jeu (J2-12 e).
D2 et D4 se corrigent en une ligne, sans rien changer aux chiffres mesurés.

## Défauts

### D1, bloquant (connu) : la politique d'écran gagne 17 fois sur 20, pour 19 demandées
- Reproduction : `node tools/sondes/merci-contact-v1.mjs --graines g-g --joueurs ecran --json` pour g = 2, 3, 12.
- Livré : trois défaites (tics 5 999, 3 792, 5 999). Avant : trois victoires (tics 3 060, 3 480, 3 180). C'est donc bien le lot qui les fait perdre.
- Les ajouts annoncés (décision 175, `coupeQuiPrive`) le traitent. À rejouer sur la nouvelle tête.

### D2, majeur : Azur réagit à un Appel qu'elle ne peut pas voir
- `pressee` lit les épingles et le cœur du joueur sans regarder `org.revele`. L'en-tête de `rivale.js` dit : « Elle ne lit que ses cellules
  révélées et son propre état ». L'essai J2-12 (e) (`tests/rivale.test.mjs`) dit : « changer une cellule cachée ne change aucune décision ». Il passe
  seulement parce que sa scène n'a pas la donnée `conduite`.
- Reproduction : `node $B/scripts/cache.mjs`. Deux mondes ne diffèrent que par un Appel du joueur hors de la vue d'Azur, en (30, 34) : sa première
  décision passe de (27, 17) à (30, 34). Déplacer le cœur caché du joueur de (6, 20) à (4, 18) la change aussi.
- En vraie partie : `node $B/scripts/hate.mjs /tmp/contre-171/ attendre3 1,4`. Dès le tic 12, elle est pressée par des Appels sur deux flocons
  qu'elle n'a jamais vus. À la graine 1, 45 décisions pressées sur 112 (graine 4 : 56 sur 88) ne reposent que sur ce qu'elle ne voit pas, et le
  cœur du joueur lui est caché dans toutes.
- Correction : ne compter l'épingle que si `org.revele` vaut 1 sur sa cellule et si `gisementRevele(monde, k, org)`. Pour le cœur du joueur, prendre
  son départ, ou l'écrire comme une exception voulue au § 3.31. Ajouter un essai J2-12 (e) sous `conduite: 1`.
- **La correction ne coûte rien.** Mesurée avec D4 (`$B/voir`), aux mêmes graines : attendre3 3 sur 20 (livré : 3), assaut 7 sur 10 (livré : 7),
  trancher 10 sur 12 (livré : 10).

### D3, majeur : le joueur de référence perd nettement plus, et le critère ne le voit pas
- J2-38 aux graines 51 à 70, que l'auteur n'a pas jouées : `node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 51-70 --sortie …`.

| version | gagnées | perdues |
|---|---|---|
| avant (`43e914f5`) | 18 sur 20 | 55, 68 |
| livré, sans (d) | 14 sur 20 | 51, 53, 56, 59, 67, 68 |
| livré, avec (d) | 14 sur 20 | 51, 53, 56, 59, 67, 68 |

- Aux graines 1 à 50, les relevés de l'auteur donnent 48 avant et 47 après (`j238-x0`, `j238-xk`). En tout : 66 sur 70 avant, 61 sur 70 après.
- La décision 175 n'en rendra qu'une part. `node $B/scripts/fin.mjs /tmp/contre-171/ 53,56,59,67` et `mort.mjs … 51` : aux graines 56 et 59 le
  joueur est dévoré d'un coup (105 et 148 cellules), et à 59 un cœur provisoire naît juste avant. Aux graines 51, 53 et 67 il meurt de faim : il
  fond jusqu'à une cellule. À 51, Azur prend quatre flocons, dont le riche (49, 57), qui est du côté du joueur.
- Correction : inscrire ces vingt graines au relevé du lot, et dire au directeur que le Scripté passe de 94 % à 87 %.

### D4, mineur : une Morsure ou un Tenir la presse, alors que la décision dit « le joueur appelle »
- `pressee` ne lit pas le type de l'épingle. `node $B/scripts/cas.mjs` : les types 3, 5 et 6 pressent comme 1 et 2.
- En vraie partie : `hate.mjs … assaut 1`. 76 décisions pressées ne viennent que de Morsures du joueur contre elle.
- Correction : `I[a].type <= 2`, ou écrire « toute épingle » dans la décision. Le § 3.31 dit « une épingle », la décision et l'en-tête « appelle ».

### D5, mineur : onze mutations à moi, dix au moins survivent
`node $B/scripts/mesmut.mjs $B/mut`. Règle : prevoyance-171, conduite-s1, vivres-coeur-163, faim-coupee-164, gardes-164b (30 essais).
Scripté : scriptes (38 essais). Tous passent sous :

| | mutation |
|---|---|
| X1 | à égale distance des deux cœurs, elle se presse (`<=`) |
| X2 | le cœur le plus loin compte, non le plus proche |
| X3 | un cœur mort compte encore |
| X4 | un lambeau tranché compte dans « servie » |
| X5 | l'Appel gardé oublie le jeton réservé à une annonce |
| X6 | seule la première épingle du joueur la presse |
| X7 | une Morsure ou un Tenir ne la presse pas |
| X8 | l'Appel gardé barre aussi ses Morsures (la variante que l'auteur a mesurée à 17 sur 39 et écartée) |
| Y1 | le Scripté privé de coupe s'approche quand même du bras |
| Y2 | un bras à approcher n'empêche plus de presser le cœur |

Correction : un essai pour X1, X2, X4, X5 et X8 au moins. Les scènes de `cas.mjs` donnent X1, X2 et X3 en une ligne chacune.

### D6, mineur : un cœur provisoire d'Azur la fait passer pour mal servie
- `corpsMoinsNourri` choisit le cœur le moins nourri, provisoire compris. `node $B/scripts/provcas.mjs` : deux flocons sous son vrai cœur, un bout
  délié avec un cœur provisoire sans rien : elle n'est plus « servie », dépense son Appel gardé et se presse.
- En vraie partie : `node $B/scripts/provi.mjs /tmp/contre-171/ trancher 4`, tic 4 142 : 594 S sous son vrai cœur, deux flocons, et elle se croit affamée
  (31 décisions). Le défaut vient de 163 (f), pas de ce lot, mais 171 s'appuie dessus.
- Correction : la même que la décision 175. Tant qu'elle a un vrai cœur, un cœur provisoire ne compte ni dans `corpsMoinsNourri` ni dans `loinDuCoeur`.

### D7, mineur : des papiers et des relevés à remettre d'accord
- Le code renvoie à `docs/v2/s1/lot-171.md`, qui n'est pas au dépôt. Son brouillon présente encore (b) comme une règle livrée, compte sept essais et 19
  mutations ; il y a quatre essais et 12 mutations.
- `j238-21-xg.jsonl` (12 h 07) est antérieur au dernier changement du Scripté (12 h 14) : à la graine 22 il donne le tic 3 600, le code livré 3 780.
  Citer `j238-xk.jsonl`, qui est la forme livrée.
- `sondes-163b` : le titre garde « D3 : 98 S », mais la coupe de la graine 6 prend 109 S.

## Ce que j'ai vérifié et trouvé juste

1. **La règle** (`cas.mjs`) : flocon à égale distance, non ; une cellule de son côté, oui ; flocon vidé, non ; cœur d'Azur mort ou absent, non ; cœur du
   joueur mort, oui ; deux cœurs d'Azur, le plus proche compte ; un flocon caché, oui (D2). Jetons : l'Appel gardé ne compte que les jetons libres,
   moins ceux des annonces ; les jetons immobilisés ou verrouillés ne comptent pas, comme le § 3.31 le dit. Sous Pacte, `pressee` n'y regarde pas ;
   sans effet aujourd'hui, Premier contact n'en a pas.
2. **Déterminisme** (`determ.mjs … determ`, graines 1 et 47, 3 000 tics) : deux fois pareil ; sauvegarde encodée, relue et reprise au tic 800 : pareil.
3. **Coût** (`determ.mjs … cout`) : 3 000 tics en 2 635 ms avant, 2 677 après (machine chargée) ; une décision d'Azur, 1 712 puis 1 842 µs au tic 600,
   1 779 puis 1 821 au tic 960, sur le même monde. Une décision tous les dix tics : rien de sensible.
4. **Les autres lieux** : `empreintes-s1c.mjs`, Éveil, Le détour, La lampe, Le dédale, Carmin, graines 1 et 2, 7 200 tics : 10 parties identiques aux deux
   versions. Premier contact sans la donnée (`--sans conduite`, Scripté d'avant des deux côtés), graines 1 à 3 : identique aussi. `conduite` n'est que dans
   `contact.json`.
5. **Les mutations du lot** : 12 sur 12 prises.
6. **Les relevés de l'auteur** : dix parties rejouées, dix égales (attendre3 1, 4, 47, 52 ; assaut 1, 2, 3, 71 ; trancher 68 ; attendre 20).
7. **Les essais refondus** :
   - `arene-j2` (graine 1 → 7) : éprouve toujours la même chose. Fragile : c'est la seule graine qui coupe avant 2 400.
   - `boutons-157` (4, 7 → 1, 4, 7) : plus large, mêmes exigences.
   - `controle-joueur-s1f` (16 à 24 → 27 à 35) : même exigence ; chacune des quatre files doit encore voir une Morsure.
   - `scriptes` : plus strict (la cellule exacte), plus un essai neuf.
   - `sondes-s1` : un ajout.
   - `sondes-163b` (13 → 6) : la sonde est éprouvée, mais plus le cas de moins de 100 S ; `compte-163`, lignes 109 et 110, le garde encore.
   - `lame-155` (599 → 569) : **l'explication est vraie**. `lame.mjs 2395 2401` : le jeton 2, immobilisé, a sa fin à 2 400. Au tic 2 399 la trame dit 0
     jeton, l'écran refuse « aucun jeton », et la commande, jugée à 2 400, passerait. Le joueur ne perd pas d'ordre en silence : le refus est dit, et
     un tic plus tard (un dixième de seconde) le même trait passe. Le lot n'y change rien.
8. **(d), le Scripté** : c'est le jeu d'un joueur raisonnable. Il ne lit que la trame, et s'approcher du bras avant de reprendre un flocon est ce que fait
   déjà le plan « trancher ». Mais son seul effet mesuré est la graine 3 du critère (9 puis 10 sur 10) ; aux graines 51 à 70, 14 et 14. À écrire
   tel quel au lot : un ajustement honnête, qui ne rend pas le Scripté meilleur.

## Du point de vue du joueur

Un peu plus grave que prévu. Tics où l'écran montre « Azur vient manger ici », sur toute la partie (`hate.mjs`, avant puis après) :

| partie | avant | après |
|---|---|---|
| attendre3, graine 1 | 884 tics | 17 tics |
| attendre3, graine 4 | 0 | 1 573 (vraie faim, après 3 100) |

À la graine 1, pendant les 1 120 tics où elle est pressée, le joueur voit d'abord rien (531 tics), puis une épingle bleue sans mot (589 tics). Touchée,
elle dit « Son corps pousse vers cette épingle ». Rien ne dit que c'est son Appel à lui qui la fait courir. La hâte remplace le cas où le mot
paraissait : le mot devrait valoir aussi pour elle, dès que T2b s'ouvre.

## Plans actifs

Tous dans leurs bornes sur 1 à 40, mais au bord et sous leurs chiffres d'avant (décision 169 d) : trancher 21 (avant 24, borne 20), assaut 20 (avant 24,
borne 20). « Sans affaiblir les trois plans actifs » n'est donc vrai qu'au sens des bornes.
