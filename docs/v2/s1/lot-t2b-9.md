# Lot T2b-9 : une coupe annoncée se pare (décisions 215 d, 219 f et 222, cahier du J3, § 0.97, § 0.101 et § 0.104)

Azur annonce sa coupe six secondes avant. Avant ce lot, la Lame n'y pouvait presque rien : elle faisait tomber l'annonce, et Azur la refaisait dans la seconde.
Maintenant la coupe a une porteuse, la cellule que montrent les ciseaux. Tranchée, la coupe tombe, et Azur a payé son essai.

@@TETE@@

## 1. Ce qui change

| où | avant | maintenant |
|---|---|---|
| une coupe annoncée | elle part si une cellule d'Azur, n'importe laquelle, ou son territoire, est à portée du trait à l'échéance | une cellule d'Azur la porte. Morte, ou coupée de son cœur avant l'échéance, la coupe tombe à l'instant |
| ce que paie Azur pour une coupe parée | rien : elle réannonçait dans la seconde | ce que coûte une coupe qui part : un Appel pris 3 pouls, et sa coupe du pouls |
| le passage qu'elle visait | il se réannonce aussitôt | il est fermé 3 pouls, à deux cases près. Un autre bras reste coupable |
| toucher les ciseaux | la feuille de l'annonce | ta Lame tranche la cellule qui les porte. Si elle ne le peut pas, la ligne du bas dit pourquoi. Un appui long ouvre la feuille, et [Trancher] y fait le même geste |
| dès l'annonce, à côté des ciseaux et en bas | rien | « Touche les ciseaux : ta Lame la pare. », ou ce qui l'empêche : « Aucun Appel libre pour parer. », « Coupe d'Azur : trop loin pour ta Lame. », « Coupe d'Azur : son cœur arrête ta Lame. » |
| l'issue | « Coupe d'Azur parée », et parfois Azur recommençait | « Coupe d'Azur parée » si ta Lame, pendant l'annonce, a tranché la porteuse ; « Pas de coupe : Azur a perdu ce bout de bras » si elle l'a perdue autrement ; « Azur n'a pas coupé » si la règle l'a refusée à l'échéance |

- **Ta Lame, elle, part au doigt : elle n'a pas d'échéance.** La règle n'a donc pas d'objet de ton côté (215 d).
- Un trait passe en travers du bras quand c'est possible. Sinon il penche, ou part de ton corps. Sur 466 réponses relues : droit 402, penché 57, depuis ton corps 7.
- La règle ne vaut que sous la donnée `conduite: 1`, comme les règles d'Azur depuis la décision 162. Les journaux de la campagne et les autres lieux jouent à l'identique.
- Une coupe refusée par la règle à son échéance n'est ni parée ni payée. C'était ainsi avant.

## 2. Pourquoi la coupe tombait malgré la Lame

147 minutes jouables du lot T2b-7, relues avant de coder ; 110 coupes tombées sur le joueur qui parait.

| cause | coupes | ce que le lot y fait |
|---|---|---|
| Azur recommence aussitôt, ton Appel encore pris par la Lame | 53 | elle a payé, et ce passage est fermé |
| autre chose porte la coupe : une cellule d'Azur déjà là (19), née depuis (9), son territoire seul (3) | 31 | une seule porteuse |
| la Lame est refusée : hors de portée (12), sur son cœur (1) | 13 | le trait des ciseaux se choisit seul ; sinon l'écran le dit |
| aucun Appel libre, sans parade avant | 13 | rien ; l'écran le dit |
| la Lame arrive trop tard | 0 | |

Une phrase du lot T2b-7 se corrige : « la Lame n'arrête qu'une coupe sur trois ». Quand elle partait, elle faisait tomber l'annonce 150 fois sur 181. C'est la réannonce qui reprenait le gain.

## 3. Les critères

@@CRITERES@@

## 4. Ce qui a été essayé et n'entre pas

Graines d'essai, 137 ou 138 minutes coupées si l'on ne fait rien ; le geste part deux secondes après chaque annonce.

| le geste | Azur à merci | contre rien, par paires | annonces où il est parti | coupes quand même |
|---|---|---|---|---|
| rien | 16 | | | |
| **ta Lame aux ciseaux** | **37** | + 24 − 3, p = 0,00005 | 176 | **0** |
| un Appel au point visé | 13 | + 3 − 6, p = 0,51 | 182 | 154 |
| un Appel de l'autre côté de la coupe | 13 | + 3 − 6, p = 0,51 | 161 | 142 |

- **L'Appel ne pare pas (219 f, 222 a).** Le bras grossit bien, de 4 à 7 cellules sous le trait, et la coupe en tranche 7 au lieu de 4. La règle qui protège un bras épais (une veine à la moitié du maximum) ne joue jamais ici : la veine est à 0,14 du maximum, avec ou sans Appel, la plus grosse vue à 0,40.
- **« Un bras de 7 cellules n'est qu'entaillé » : refusée (222 a).** Comptée après coup, elle tiendrait 58 fois sur 100 avec l'Appel, 19 sans rien.
- **« Avec quelle épingle ? » : refusée par son seuil (222 b).** Sans Appel libre, une épingle levée payait la Lame. Les 45 Lames ainsi payées ont fait tomber 45 coupes. Mais sur les 34 minutes sans Appel libre, la part rendue ne passe que de 0,06 à 0,12, pour un seuil de 0,30 : l'épingle levée est presque toujours celle qui presse son cœur (la Morsure 33 fois sur 45), et la merci s'éloigne avec elle. Code gardé sur la branche `essais/t2b9-payer`.
- Une parade gratuite rendrait presque tout (64 mercis sur les 66 de « jamais coupé »). Ce qui manque est donc le prix, pas la parade.

Relevé : `releves/t2b9-essai.jsonl`.

## 5. Les phrases

- Sur la carte, aux ciseaux : « Touche les ciseaux : ta Lame la pare », « Ta Lame la pare » à l'étroit ; « Aucun Appel libre pour parer » ; « Trop loin pour ta Lame » ; « Son cœur arrête ta Lame ».
- En bas et au carnet, dès l'annonce : la même chose, avec « Coupe d'Azur : » devant les deux dernières.
- Sur la feuille : « Pour la parer : touche les ciseaux, ta Lame tranche la cellule qui la porte. Elle ne recommence pas ici avant 3 pouls. »
- L'écran et le geste lisent la même réponse (`src/interface/parer.js`) : une phrase ne promet jamais un geste que le doigt n'a pas.

@@VERITE@@

## 6. Les essais

Neufs : `coupe-paree-215` (15) et `parer-ecran-215` (9), vus rouges avant leur code. Quelques-uns ont été ajoutés après, pour prendre six mutations qui survivaient ; la septième portait sur une condition inutile, ôtée du code.
Changés, leur forme d'avant et la décision citées sur place. La plupart jouent une vraie partie à une graine donnée, et la partie n'est plus la même ; chacun a une autre partie de la même sorte :
- `captures-s2c2`, `restes-194`, `comptes-194`, `sondes-s2c3` : la partie où ton cœur est à la merci d'Azur, refaite ;
- `verite-194` (quatre parties), `sondes-163b`, `ecran-s1`, `plans-contact-s1`, `reunion-t2b1b`, `gain-194`, `sondes-s1` ;
- `etiquettes-163` : un genre d'étiquette de plus ; `ressenti-s1` : « le cœur d'une autre » portait la cible « toi » dans une trame que la règle n'écrit pas.
Aucun sauté ni affaibli.
Mutations : 55 sur 55 prises, plus les six motifs d'avant que le lot a déplacés (`mutations-164`, `-r3`, `-t2b3b`), rejoués et pris (`releves/t2b9-mutations.jsonl`).
@@CI@@
Sondes neuves : `parades-215` (les minutes rejouées), `coupes-215` (les causes), `verite-215` (ce que l'écran dit, relu dans le monde).

**Un défaut ancien, corrigé.** Une partie reprise ne montrait plus la Menace si ton cœur avait quitté la case où Azur l'avait visé. La trame dit pourtant que c'est le tien : l'écran la croit maintenant.

## 7. Vu sur la vraie page

Deux parties d'automate rejouées aux trois tailles, console vide.
- Trancher, graine 2 : le mot est là dès l'annonce, le toucher part, « Coupe d'Azur parée » se lit au même endroit.
- Assaut, graine 13 : « Aucun Appel libre pour parer » aux ciseaux et en bas ; le toucher ne joue rien et redit pourquoi.
- La ligne du bas tient sur une ligne à 1400 et à 823.

## 8. Pour la réunion avec T2b-4

- **Les deux sortent ensemble (219 c).** « Touche les ciseaux » n'est vrai que si l'écran montre des ciseaux, et leur dessin est à T2b-4.
- À accorder : `phraseCoupe`, la ligne « Ciseaux » de la légende des signes, et l'étiquette « Coupe d'Azur dans 6 s » que T2b-4 déplace.
- La décision 220 : toucher son cœur ouvre sa feuille même quand ton épingle est dessus. Les ciseaux passent avant, tant que l'annonce dure ; un essai doit le dire.

| fichier | ce qui est à moi |
|---|---|
| `parer.js`, `textes/parades.js` | tout le premier ; du second, `motParade`, `feuilleParade` et la branche `coupe` de `paradeAnnonce` |
| `controle.js` | `ciseauxSous`, avant tout autre toucher de la carte |
| `ressenti.js` | `parades`, l'étiquette « parade » posée la première, `reprendreSorts` et son dernier argument |
| `issues.js` | `tranche`, la fin « perdue », les dix tics d'un bras qui grise |
| `trame.js` | l'annonce se montre sur sa porteuse, cible négative au champ 24 |

## 9. À savoir

- La mesure « jamais coupé » ôte la coupe à l'échéance : Azur réannonce alors à chaque décision, et ne fait rien d'autre. Le plafond est donc un peu haut.
- Azur peut annoncer une coupe depuis un bras déjà tranché, si la connexion n'a pas encore été relue (une fois par seconde). L'annonce tombe alors seule, et l'écran dit « Azur a perdu ce bout de bras », pas « parée » : ta Lame était passée avant. Vu une fois sur 73 annonces tombées sans parade.
- Azur paie quelle que soit la raison : porteuse tranchée, usée ou mordue.
- La carte de fin, rejugée sur 960 parties (quatre plans, graines 201 à 440) : six cartes accusées, aucune par ce lot. Trois datent autrement un repas coupé plus de six secondes (une connue depuis T2b-3b). Deux disent vrai, « Azur n'a été privée de flocons que 4 s », sans dire qu'à la dernière seconde elle n'en avait plus. La dernière dit « 6 s sans flocon » là où le juge ne voit la faim qu'au deuxième pas, juste après la mort d'un second cœur d'Azur (assaut, graine 429).
- Un joueur qui touche Azur là où une forme à lui passe sous son doigt pose un Appel au lieu d'ouvrir la feuille d'Azur (automate naïf, graine 1, tic 3539). C'était ainsi avant : graines 8, 13 et 23.
