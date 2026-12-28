# Lexique de l'acte II : proposition au directeur (décision 24, rang P0)

Décision 24 du cahier du J3 (§ 0.3, adoptée au § 0.8) : « une seule décision au rang P0, sur la liste du § 5 (partie 5,
§ 4.3) ; les noms de greffe entrent dans la famille Allèles, « germe » et « maturité » dans la famille Structures » ;
« l'agent la soumet au directeur avant tout texte ». Ce document est cette soumission. **`src/interface/textes/lexique.js`
n'est pas modifié** ; aucun texte de l'acte II n'est écrit avant la décision.

Lecture faite sur `j3` = b63cc08 : `LEXIQUE` et `TERMES` de src/interface/textes/lexique.js (copie figée dans
tests/lexique.test.mjs, `ANNEXE`), confrontés à la liste du § 4.3 de la partie 5 et aux textes d'écran cités entre « » et
entre crochets aux § 5 et § 6 du cahier du J3 (relevés par `relever` de tests/aides/lexique.mjs).

## 1. Ce que le lexique porte déjà

Le § 0.3 (décision 24) dit que le lexique fermé « n'a ni « Acte II », Besoins, Traces, Troc, Tribut, Pacte, Fusionner,
Front commun, Retenue et ses crans, vocations et organes, greffes […], germe, maturité, Phage, sel ». **La plupart de ces
termes y sont déjà**, parce que lexique.js publie l'annexe [lexique] de la conception (révision 3), qui couvre déjà les
actes suivants. Relevé (commande au § 5) :

| Terme du § 4.3 | Déjà dans | Famille |
|---|---|---|
| Besoins, Traces | oui | Lentilles |
| Troc | oui | Commandes et boutons |
| Tribut, Pacte, Fusionner | oui | Actes propres à un lieu |
| Front commun | oui | Relations |
| Retenue, Cueillir, Récolter, Piller (et Retenue Cueillir, Retenue Récolter, Retenue Piller) | oui | Crans et réglages |
| Citerne, Sphincter, Cœur relais, Bouche, Jardin, Enclos | oui | Organes et tissus |
| Nourrir d'abord | oui | Commandes et boutons |
| Phage | oui | Rivales et souches |
| Sel | oui (« Sel ») | Observateurs et interventions |
| Greffe | oui | Héritages |
| Accepter, Déplacer le cœur, Vouer, Fermer, Ouvrir, Ambition, Amputation (gestes de l'acte II) | oui | Commandes et boutons ; Actes propres à un lieu |

Ces termes n'ont pas à entrer : ils sont dans la liste close depuis le J1. « sel » en minuscule (mot du laborantin, § 4.1
de la partie 5) n'a pas besoin d'entrée : le relevé ne juge que les mots à majuscule au milieu d'une phrase, et « Sel »
et « Mer de sel » y sont déjà.

## 2. Les termes à ajouter, famille par famille

Tels que `LEXIQUE` les porterait (ajoutés en fin de famille, dans cet ordre), avec la même ligne dans la copie figée
`ANNEXE` de tests/lexique.test.mjs :

```js
'Structures': [ /* … les 17 termes actuels … */, 'germe', 'maturité'],
'Écrans': [ /* … les 14 termes actuels … */, 'Acte I', 'Acte II'],
'Commandes et boutons': [ /* … les 39 termes actuels … */, 'Choisir', 'Refaire'],
'Feuille du bas et carte de lecture': [ /* … les 10 termes actuels … */, 'U'],
'Allèles': [ /* … les 24 termes actuels … */, 'Arborescence', 'Trésor gonflé', 'Photosynthèse',
  'Lenteur', 'Essaimage', 'Paroi commune', 'Canalisation'],
```

| Terme | Famille proposée | Source | Où il paraît |
|---|---|---|---|
| germe | Structures (décision 24) | partie 3 § 2.8 ; champ 41, état 0 « germe » | feuille d'un site ou d'un germe (§ 5.1, table des feuilles) ; [Nourrir d'abord] sur la feuille d'un germe |
| maturité | Structures (décision 24) | partie 3 § 2.8 ; champ 41 | feuille du site : « type, maturité en %, état » |
| Acte II | Écrans | § 4.3 de la partie 5 ; `CAMPAGNE` (partie 5 § 4.2) | carte de titre « Acte II · Jour n · Nom », carte de fin de l'acte II |
| Arborescence, Trésor gonflé, Photosynthèse | Allèles (décision 24) | partie 3 § 2.1, greffes 1 à 3 | cartes de la pioche et du génome, revers « exclue avec … » |
| Lenteur, Essaimage, Paroi commune, Canalisation | Allèles | partie 3 § 2.1, greffes 4 à 7 (« les autres noms de greffe de la partie 3 », § 4.3) | aucune carte au J3 (elles viennent avec leur souche au J4 et au J5) |

Termes que la liste du § 4.3 ne nomme pas, mais que les § 5 et § 6 du cahier du J3 écrivent à l'écran :

| Terme | Famille proposée | Où le cahier l'écrit | Remarque |
|---|---|---|---|
| Choisir | Commandes et boutons | « [Choisir] » sur la carte d'ambition de la ronde 1 (§ 5.1, table des feuilles ; § 6, table des gestes) | bouton neuf |
| Refaire | Commandes et boutons | « [Refaire] » à l'étape 5 de la feuille de Troc (§ 6, partie 5 § 3.2) | bouton neuf |
| Acte I | Écrans | déjà à l'écran au J2 (`campagne.js` : « Acte I · Jour 2 · Le détour ») | voir conflit 3 |
| U | Feuille du bas et carte de lecture | déjà à l'écran au J2 (feuille d'une rivale, `acte1.js` : « U 4,1 · prix … ») | voir conflit 3 |

## 3. Conflits et remarques

1. **[Prendre] est déjà renommé.** Le § 5.1 du cahier du J3 écrit « [Prendre] » sur la pioche passable et sur la carte
   greffe exclue (« son bouton [Prendre] est grisé »). La décision 49 du J2 a arrêté Prendre → Exprimer, appliquée par la
   décision 93 (b) (`RENOMMAGES_ARRETES` d'acte1.js ; le relevé de textes-j2.test.mjs refuse « Prendre » à l'écran).
   *Proposition* : l'écran de l'acte II dit [Exprimer], aucun terme neuf ; le § 5.1 se lit avec la décision 49.
2. **Le même nom pour deux choses.** « Avancée » est une structure et n'a pas pu nommer les cellules exploratrices
   (décision 93 b du J2). Les mêmes collisions guettent ici :
   - « Trésor gonflé » contient « Trésor » (ligne du bandeau) : le relevé lit d'abord les termes de plusieurs mots, donc
     aucune collision au relevé ; à l'écran, la carte se lit comme un trésor de plus, ce qui est son effet (plafond × 1,5).
   - « Paroi commune » contient « Paroi », un locus. La greffe est exclue avec la Chitineuse (allèle du locus Paroi,
     partie 3 § 2.4) : le nom dit bien la parenté, mais « Paroi » seul resterait le locus.
   - « Photosynthèse » (greffe du Lichen) et « Phototrophe » (allèle du Métabolisme) se ressemblent et s'excluent
     (partie 3 § 2.4) : deux noms proches pour deux cartes qui ne vont pas ensemble.
   - « germe » et « maturité » dans la famille Structures (proposition de la décision 24) : cette famille nomme les
     structures du réseau (Tronc, Artère, Fourche…), que la reconnaissance détecte. Un germe est un **état d'un site**
     (champ 41 : 0 germe, 1 mûr, 2 en construction, 3 actif, 4 étiolé), et la maturité un compteur du site. Autre place
     possible : « germe » dans Organes et tissus (l'organe avant sa vocation), « maturité » dans Feuille du bas et carte de
     lecture (une grandeur lue). À trancher ; le relevé ne juge pas les mots en minuscule, donc la famille ne change rien
     aux essais, seulement à la liste.
   - « vocation » et « site » sont dans `INTERDITS_CARNET` (le carnet ne les dit pas) mais dans aucune famille du lexique,
     alors que l'écran de l'acte II les emploie (« les 3 cartes de vocation », « site mûr »). Ils sont en minuscule, donc
     le relevé ne les refuse pas ; la décision peut les nommer (Structures ou Organes et tissus) ou les laisser hors liste.
3. **Décision 49 du J2 non transcrite.** Elle dit : « « U » et « Acte I » entrent au lexique ». Ni `LEXIQUE` ni la copie
   figée ne les portent (relevé au § 5). Ils passent aujourd'hui parce que « Acte I » ouvre toujours sa ligne (début de
   phrase) et que « U » ouvre la sienne ; au milieu d'une phrase, le relevé les refuserait (« II » et « I » sont relevés
   hors lexique dans « Acte II » et « Acte I » au milieu d'une phrase : commande au § 5). *Proposition* : les inscrire
   dans la même décision que « Acte II ».
4. **Le nom de la famille Allèles** porte désormais des greffes, comme la décision 24 le propose. Autre voie : une famille
   « Greffes » à part, entre Allèles et Héritages (où « Greffe » est déjà l'héritage). La décision 24 tranche pour Allèles ;
   le lot P0 la suit et ne fait que signaler l'autre voie.
5. **Les noms des pages, apartés et conseils de l'acte II** (pages des jours 9, 10, 13, apartés du § 4.4) vont au directeur
   avec leurs textes au lot I5 (décision O-3 de la partie 5) ; ils ne demandent aucun terme de jeu (le carnet n'en
   emploie pas).

## 4. Ce que la décision fera, une fois prise

Une seule tâche, sur `j3`, essai d'abord : la copie figée `ANNEXE` de tests/lexique.test.mjs reçoit les termes arrêtés
(l'essai d'identité « lexique.js = annexe » échoue alors, vu en échec, commis seul), puis lexique.js les reçoit ; le relevé
et les essais des textes restent verts. Aucun autre terme n'entre sans décision.

## 5. Commandes

```sh
# termes du § 4.3 présents ou absents dans TERMES
node -e "import('./src/interface/textes/lexique.js').then(({TERMES})=>{const s=new Set(TERMES);for(const t of ['Besoins','Traces','Troc','Tribut','Pacte','Fusionner','Front commun','Retenue','Cueillir','Récolter','Piller','Citerne','Sphincter','Cœur relais','Bouche','Jardin','Enclos',\"Nourrir d'abord\",'germe','maturité','Arborescence','Trésor gonflé','Photosynthèse','Lenteur','Essaimage','Paroi commune','Canalisation','Acte II','Acte I','U','Phage','sel','Sel','Greffe','vocation','site'])console.log((s.has(t)?'présent ':'absent  ')+t)})"
# relevé des citations des § 5 et § 6 du cahier (lignes 4927 à 5170) par l'outil des essais
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {relever} from './tests/aides/lexique.mjs'; const t=readFileSync('<extrait des § 5 et § 6>','utf8'); for (const m of t.matchAll(/«\s*([^»]+?)\s*»/g)) for (const r of relever(m[1])) console.log(r.regle, r.forme)"
```

Résultat du premier relevé : présents tous les termes du § 1 ; absents germe, maturité, Arborescence, Trésor gonflé,
Photosynthèse, Lenteur, Essaimage, Paroi commune, Canalisation, Acte II, Acte I, U, sel (en minuscule), vocation, site.
Résultat du second : « K » (lettre de formule, hors écran), « lentille Faim » et « lentille Mémoire » (citées comme
anciens noms), « II » dans « Acte II » et « I » dans « Acte I ».
