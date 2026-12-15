# Captures du banc final-2 (lot U1e, décision 138)

Banc : `tools/banc/ui-u1-captures.mjs` par `tools/conteneur.mjs`, Chromium sans tête, partie du Scripté, graine 2,
`dpr=0.5`, `vitesse=0` (d'où « ◷ × 0 » au bouton du temps). Le Détour et Premier contact en 823 × 707 avec `MINUTE=1`
(une capture toutes les 10 s de la première minute) ; Éveil et La lampe en 823 × 707 ; Le détour aussi en 1400 × 966.
Commande, pour chaque lieu `<l>` :

    LIEU=<l> [MINUTE=1] SORTIE=<dossier> nice -n 19 node tools/conteneur.mjs tools/banc/ui-u1-captures.mjs \
      --largeur 823 --hauteur 707 --attente 3000 \
      --requete "mute&touch&banc&campagne=1&lieu=<l>&graine=2&automate=scripte&vitesse=0&dpr=0.5"

(`--largeur 1400 --hauteur 966` pour la seconde taille.) Le relevé de chaque capture est celui du banc corrigé par U1e
(d) et par le banc final-2 : plus petit texte ; textes coupés (scrollWidth > clientWidth) et, depuis ffb969f, textes qui
sortent de leur bouton ; places qui se chevauchent, carte de lecture, loupe et cartes pleines comprises.

Éveil, Premier contact et La lampe sont pris à ffb969f ; Le détour à 5019d29 (le seul commit d'après change la condition
et l'issue du panneau Objectif du Détour, que les trois autres lieux ne montrent pas).

Toutes les captures du banc (pas seulement celles gardées ici) :

| Lieu | Taille | Commit | Captures | Plus petit texte | Coupés ou débordants | Chevauchements | Fin |
|---|---|---|---|---|---|---|---|
| eveil | 823 × 707 | ffb969f | 18 | 14 px | 0 | 0 | fin au tic 1360 |
| detour | 823 × 707 | 5019d29 | 43 | 14 px | 0 | 0 | fin au tic 6290 |
| detour | 1400 × 966 | 5019d29 | 36 | 19 px | 0 | 0 | fin au tic 6290 |
| contact | 823 × 707 | ffb969f | 30 | 14 px | 0 | 0 | fin au tic 2880 |
| lampe | 823 × 707 | ffb969f | 30 | 14 px | 0 | 0 | acte au tic 4490 |

Chaque section : le lieu, le tic, le relevé, ce que je vois sur l'image, puis les textes du DOM relevés par le banc
(rôle : texte), dans l'ordre ; les boutons de coin donnent leur signe puis leur mot.

## `eveil-02-aide.png` — eveil, aide des gestes, ouverte par [Gestes] de la carte de titre, tic 0, 823 × 707

Relevé : plus petit texte 14 px (« Trésor 0 / 15 S ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : l'aide des gestes d'Éveil : quatre gestes (Appel, Appel sur un flocon, feuille, lecture), ni Morsure ni Lame ; la carte assombrit le jeu, rien ne passe dessus. Comme au banc final, inchangé par U1e.

- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Tiens 3 flocons à la fois
- objectif-condition : hors le premier
- objectif-etape : Flocons tenus : 0 sur 3
- objectif-temps : Temps restant 8:00
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- aide-titre : Les gestes
- geste : Glisse depuis ton corps et relâche ailleurs que sur une rivale : un Appel. Toucher le sol libre ou une tache appelle aussi.
- geste : Un flocon que tu sens, sous ton corps ou à son bord : touche-le, c'est un Appel, même sur un de tes chemins.
- geste : Appui long sur une de tes structures : sa feuille, même sur un flocon. Hors des flocons, un toucher l'ouvre aussi.
- geste : Au doigt, l'appui long lit ce qui est sous le doigt ; à la souris, le survol.
- aide-gestes : Fermer

## `eveil-03-debut.png` — eveil, les premières secondes, juste après [Commencer] (tic 0), tic 0, 823 × 707

Relevé : plus petit texte 14 px (« Trésor 0 / 15 S ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : Objectif en haut à gauche, « Premier pouls dans 0:06 » en haut à droite ; aucun panneau Menace (Éveil n'en a pas) ; les boutons du bas disent « ❚❚ Pause » et « ◷ × 0 » (la vitesse 0 du banc), deux signes et deux mots différents.

- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Tiens 3 flocons à la fois
- objectif-condition : hors le premier
- objectif-etape : Flocons tenus : 0 sur 3
- objectif-temps : Temps restant 8:00
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Glisse depuis ton corps vers un flocon.

## `eveil-13-carnet-5.png` — eveil, ligne neuve du carnet : « Un de ses chemins épaissit. Tout passe par lui. », tic 660, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : l'Économie nomme ses quatre termes sur deux lignes : « Revenu + 17 · Entretien − 6 », « Pertes − 2 · Échanges ± 0 » ; la bulle Pont se pose à droite du corps sans couvrir l'Économie ; l'étiquette « Cœur affamé → flocon » et la puce « Artère » restent sur la toile.

- bulle-titre : Première fois
- bulle-texte : Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière se délie.
- bulle-fermer : ×
- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 17 · Entretien − 6 Pertes − 2 · Échanges ± 0
- economie-tresor-texte : Trésor 3 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Tiens 3 flocons à la fois
- objectif-condition : hors le premier
- objectif-etape : Flocons tenus : 1 sur 3
- objectif-temps : Temps restant 6:54
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Un de ses chemins épaissit. Tout passe par lui.
- emergences : Artère

## `eveil-18-fin.png` — eveil, carte de fin (carte fin), tic 1360, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 29 · Entretien − 10 Pertes − 1 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : carte de fin « Objectif tenu », trois lignes, [Continuer] et [Rejouer] ; le carnet, assombri derrière, dit encore « grains » (Choix 4 : « flocon » seulement au Détour).

- economie-surplus : + 18 S par pouls
- economie-addition : Revenu + 29 · Entretien − 10 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 1
- objectif-titre : Objectif
- objectif-but : Tiens 3 flocons à la fois
- objectif-condition : hors le premier
- objectif-etape : Flocons tenus : 3 sur 3
- objectif-temps : Temps restant 5:44
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Trois grains tenus à la fois. Elle ne lâche plus rien.
- fin-j2 : Objectif tenu
- fin-j2 : Acte I · Jour 1 · Éveil
- fin-j2 : Durée 2:16
- fin-j2 : Pic de cellules : 126
- fin-j2 : Continuer
- fin-j2 : Rejouer

## `detour-03-debut.png` — detour, les premières secondes, juste après [Commencer] (tic 0), tic 0, 823 × 707

Relevé : plus petit texte 14 px (« Le détour ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au tic 0, l'Objectif tient en quatre lignes (« Relie le flocon riche », « Coupé : relie-le en 1:30. », « Prélèvements : 0 sur 2 », « Prélèvement : une coupe. ») et la Menace, juste dessous sans le toucher, dit « Scalpel dans 5:59 » et la parade ; la bulle Le détour pointe le flocon riche. Rien ne se couvre (au banc final-2 d'avant ce dernier commit, l'Objectif à 193 px passait sous la Menace).

- bulle-titre : Le détour
- bulle-texte : Le flocon riche est derrière la pierre. Relie-le par un côté, puis par l'autre.
- bulle-fermer : ×
- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 5:59
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-09-minute-10s.png` — detour, première minute : 10 s (tic 100), tic 100, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 100 : la Menace compte « Scalpel dans 5:49 » ; la bulle « Ton Appel : ton corps pousse vers cette épingle. » se pose à côté de l'épingle, entre l'Objectif et la Menace sans les couvrir ; l'Économie montre ses deux lignes nommées.

- bulle-titre : Première fois
- bulle-texte : Ton Appel : ton corps pousse vers cette épingle.
- bulle-fermer : ×
- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 14 · Entretien − 1 Pertes − 4 · Échanges ± 0
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 5:49
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-11-minute-30s.png` — detour, première minute : 30 s (tic 300), tic 300, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 12 · Entretien − 4 Pertes ± 0 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 300 : « Scalpel dans 5:29 », la ligne de parade toujours là ; la puce « Artère » et l'étiquette « Cœur affamé → flocon » près du corps ; rien ne se couvre.

- economie-surplus : + 8 S par pouls
- economie-addition : Revenu + 12 · Entretien − 4 Pertes ± 0 · Échanges ± 0
- economie-tresor-texte : Trésor 2 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 5:29
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-13-minute-40s.png` — detour, première minute : 40 s (tic 400), tic 400, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 13 · Entretien − 4 Pertes − 1 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 400 : « Scalpel dans 5:19 » ; le corps s'allonge vers la gauche ; même lecture qu'à 30 s.

- economie-surplus : + 8 S par pouls
- economie-addition : Revenu + 13 · Entretien − 4 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 2 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- emergences : Artère
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 5:19
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-18-minute-60s.png` — detour, première minute : 60 s (tic 600), tic 600, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 600 : « Scalpel dans 4:59 » ; la bulle Pont dit « Coupé, ce qui est derrière se délie » ; à la fin de la première minute, la menace, son effet et sa parade sont lisibles depuis le tic 0.

- bulle-titre : Première fois
- bulle-texte : Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière se délie.
- bulle-fermer : ×
- economie-surplus : + 12 S par pouls
- economie-addition : Revenu + 19 · Entretien − 6 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 2 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- emergences : Pont
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 4:59
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-21-bulle-repu.png` — detour, bulle de première rencontre « Première foisCœur repu : ton Trésor est plein, ton cœur ne t, tic 1320, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la bulle Cœur repu se pose sur l'épingle de l'Appel (le point au centre du flocon riche) et dit « Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée]. » ; le carnet redit [Poussée] et 40 S.

- bulle-titre : Première fois
- bulle-texte : Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée].
- bulle-fermer : ×
- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 18 · Entretien − 10 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Ton cœur est repu. Touche une épingle, la marque d'un Appel : sa feuille s'ouvre, et [Poussée] y envoie 40 S.
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 3:47
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-24-feuille-epingle-repu.png` — detour, feuille d'une épingle (n° 2), ouverte en la touchant, tic 1320, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la feuille de l'épingle ouverte : Vu « Cible : tache riche · âge 2:06 », Décision [Lever] et [Poussée] : le bouton que la bulle nommait est là. Reste à voir : la pastille « Épingle » de la sélection se pose sur l'étiquette « Objectif · flocon riche » de la toile (non relevé : l'étiquette est peinte sur la toile, pas une place du bandeau).

- bulle-titre : Première fois
- bulle-texte : Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée].
- bulle-fermer : ×
- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 18 · Entretien − 10 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- vu : Vu
- vu : Cible : tache riche · âge 2:06
- pourquoi : Pourquoi
- pourquoi : Son jeton est pris tant qu’elle tient.
- decisions : Décision
- decisions : Lever
- decisions : Poussée
- puces : Épingle
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 3:47
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-25-bulle-menace.png` — detour, bulle de première rencontre « Première foisLe scalpel coupera ici dans 2:59. Un second che, tic 1800, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au tic 1 800, le marqueur du scalpel sur la carte (« ✂ Scalpel 2:59 ») et la bulle « Le scalpel coupera ici dans 2:59. » ; la Menace passe à la ligne de l'annonce (« Il coupera le chemin où passe le plus. »).

- bulle-titre : Première fois
- bulle-texte : Le scalpel coupera ici dans 2:59. Un second chemin autour de la pierre te garde relié.
- bulle-fermer : ×
- economie-surplus : − 1 S par pouls
- economie-addition : Revenu + 12 · Entretien − 12 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 0
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Je note l'endroit où elle fait passer le plus.
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 2:59
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls

## `detour-34-feuille-gisement.png` — detour, appui long sur le centre d'un gisement (flocon 1, touché par le corps : true, reste 667.73, tic 3160, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la loupe du doigt (cercle pointillé) grossit le flocon du haut ; la carte « Flocon moyen, tenu : 668 S restent » se pose à droite de la loupe, hors de l'Objectif et de la Menace (le relevé de U1e compte la carte et la loupe : 0).

- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carte : Flocon moyen, tenu : 668 S restent
- carte : 8 S par pouls
- carte : Une de tes cellules y touche.
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 0:43
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls

## `detour-39-pouls.png` — detour, panneau du bouton Pouls, tic 3160, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : le panneau Pouls en bas : Calme « en cours » (en or, en haut à droite du cran), chaque cran dit son effet sur une ligne : « un chemin : coupé, délié », « deux chemins tiennent », « plus de chemins, cher » ; aucun texte ne déborde de sa colonne.

- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 0:43
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls
- crans : Calme
- crans : veines ± 0,0 S par pouls
- crans : un chemin : coupé, délié
- crans : en cours
- crans : Franc
- crans : veines + 3,0 S par pouls
- crans : deux chemins tiennent
- crans : Fort
- crans : veines + 8,2 S par pouls
- crans : plus de chemins, cher

## `detour-42-bulle-delie.png` — detour, bulle de première rencontre « Première foisDélié : cette part de ton corps n'est plus reli, tic 3660, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la bulle Délié se pose sur la branche coupée en haut à gauche, son trait sur elle, et dit « cette part … Pour la recoudre, pose un Appel sur elle. » ; elle ne touche plus l'Économie (sa place passe à 184 px) ; la puce « 1 corps délié · −9 S par pouls » à droite.

- bulle-titre : Première fois
- bulle-texte : Délié : cette part de ton corps n'est plus reliée au cœur. Elle coûte 9 S par pouls. Pour la recoudre, pose un Appel sur elle.
- bulle-fermer : ×
- economie-surplus : − 9 S par pouls
- economie-addition : Revenu + 24 · Entretien − 19 Pertes − 14 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 0
- puce-repu : Cœur repu
- puce-delie : 1 corps délié · −9 S par pouls
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 1 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 2:53
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls

## `detour-43-fin.png` — detour, carte de fin (carte fin), tic 6290, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 29 · Entretien − 19 Pertes − 4 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : carte de fin « Objectif tenu », Le détour, durée 10:29 ; le carnet assombri dit « Le flocon derrière la pierre est resté relié. » (plus « grain »).

- economie-surplus : + 6 S par pouls
- economie-addition : Revenu + 29 · Entretien − 19 Pertes − 4 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 2 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Le flocon derrière la pierre est resté relié.
- pouls : ♥
- pouls : Pouls
- fin-j2 : Objectif tenu
- fin-j2 : Acte I · Jour 2 · Le détour
- fin-j2 : Durée 10:29
- fin-j2 : Pic de cellules : 284
- fin-j2 : Continuer
- fin-j2 : Rejouer

## `detour-1400-03-debut.png` — detour, les premières secondes, juste après [Commencer] (tic 0), tic 0, 1400 × 966

Relevé : plus petit texte 19 px (« Le détour ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : le même début en 1400 × 966 : chaque ligne de l'Objectif tient sur une ligne à 19 px, la Menace dessous ; « Zoom », « Pause » et « × 0 » dans leurs boutons de 72 px.

- bulle-titre : Le détour
- bulle-texte : Le flocon riche est derrière la pierre. Relie-le par un côté, puis par l'autre.
- bulle-fermer : ×
- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 5:59
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-1400-15-bulle-repu.png` — detour, bulle de première rencontre « Première foisCœur repu : ton Trésor est plein, ton cœur ne t, tic 1320, 1400 × 966

Relevé : plus petit texte 19 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la même bulle en 1400 × 966, posée à gauche de l'épingle, son trait sur elle ; le carnet dessous ne la touche pas.

- bulle-titre : Première fois
- bulle-texte : Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée].
- bulle-fermer : ×
- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 18 · Entretien − 10 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Ton cœur est repu. Touche une épingle, la marque d'un Appel : sa feuille s'ouvre, et [Poussée] y envoie 40 S.
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 3:47
- menace-ligne : Il coupera ton chemin le plus passant. Un second chemin autour de la pierre te garde relié.
- pouls : ♥
- pouls : Pouls

## `detour-1400-19-bulle-menace.png` — detour, bulle de première rencontre « Première foisLe scalpel coupera ici dans 2:59. Un second che, tic 1800, 1400 × 966

Relevé : plus petit texte 19 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la même annonce en 1400 × 966, la bulle à droite du marqueur, sans rien couvrir.

- bulle-titre : Première fois
- bulle-texte : Le scalpel coupera ici dans 2:59. Un second chemin autour de la pierre te garde relié.
- bulle-fermer : ×
- economie-surplus : − 1 S par pouls
- economie-addition : Revenu + 12 · Entretien − 12 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 0
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Je note l'endroit où elle fait passer le plus.
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 2:59
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls

## `detour-1400-27-feuille-gisement.png` — detour, appui long sur le centre d'un gisement (flocon 1, touché par le corps : true, reste 667.73, tic 3160, 1400 × 966

Relevé : plus petit texte 19 px (« Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : en 1400 × 966, la loupe en haut et la carte de lecture dessous, entre la Menace et le corps : elle ne coupe plus l'Objectif ni la Menace (la capture qui avait fait renvoyer le lot).

- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carte : Flocon moyen, tenu : 668 S restent
- carte : 8 S par pouls
- carte : Une de tes cellules y touche.
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 0:43
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls

## `detour-1400-32-pouls.png` — detour, panneau du bouton Pouls, tic 3160, 1400 × 966

Relevé : plus petit texte 19 px (« Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : les mêmes crans en 1400 × 966, la place large ; « en cours » sur Calme.

- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 28 · Entretien − 16 Pertes − 3 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 0 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 0:43
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls
- crans : Calme
- crans : veines ± 0,0 S par pouls
- crans : un chemin : coupé, délié
- crans : en cours
- crans : Franc
- crans : veines + 3,0 S par pouls
- crans : deux chemins tiennent
- crans : Fort
- crans : veines + 8,2 S par pouls
- crans : plus de chemins, cher

## `detour-1400-35-bulle-delie.png` — detour, bulle de première rencontre « Première foisDélié : cette part de ton corps n'est plus reli, tic 3660, 1400 × 966

Relevé : plus petit texte 19 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la même bulle en 1400 × 966, à gauche du corps, sur la part déliée.

- bulle-titre : Première fois
- bulle-texte : Délié : cette part de ton corps n'est plus reliée au cœur. Elle coûte 9 S par pouls. Pour la recoudre, pose un Appel sur elle.
- bulle-fermer : ×
- economie-surplus : − 9 S par pouls
- economie-addition : Revenu + 24 · Entretien − 19 Pertes − 14 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 0
- puce-repu : Cœur repu
- puce-delie : 1 corps délié · −9 S par pouls
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 1 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : ✂ Menace
- menace-titre : Scalpel dans 2:53
- menace-ligne : Il coupera le chemin où passe le plus.
- pouls : ♥
- pouls : Pouls

## `detour-1400-36-fin.png` — detour, carte de fin (carte fin), tic 6290, 1400 × 966

Relevé : plus petit texte 19 px (« Revenu + 29 · Entretien − 19 Pertes − 4 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la même fin en 1400 × 966.

- economie-surplus : + 6 S par pouls
- economie-addition : Revenu + 29 · Entretien − 19 Pertes − 4 · Échanges ± 0
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Relie le flocon riche
- objectif-condition : Coupé : relie-le en 1:30.
- objectif-etape : Prélèvements : 2 sur 2
- objectif-issue : Prélèvement : une coupe.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Le flocon derrière la pierre est resté relié.
- pouls : ♥
- pouls : Pouls
- fin-j2 : Objectif tenu
- fin-j2 : Acte I · Jour 2 · Le détour
- fin-j2 : Durée 10:29
- fin-j2 : Pic de cellules : 284
- fin-j2 : Continuer
- fin-j2 : Rejouer

## `contact-02-aide.png` — contact, aide des gestes, ouverte par [Gestes] de la carte de titre, tic 0, 823 × 707

Relevé : plus petit texte 14 px (« Trésor 0 / 15 S ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : l'aide des gestes du Premier contact : Appel, Appel sur un flocon, feuille, Morsure, Lame (« une coupe, puis [Confirmer] »), Pouls, lecture.

- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 10:00
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame
- aide-titre : Les gestes
- geste : Glisse depuis ton corps et relâche ailleurs que sur une rivale : un Appel. Toucher le sol libre ou une tache appelle aussi.
- geste : Un flocon que tu sens, sous ton corps ou à son bord : touche-le, c'est un Appel, même sur un de tes chemins.
- geste : Appui long sur une de tes structures : sa feuille, même sur un flocon. Hors des flocons, un toucher l'ouvre aussi.
- geste : Le même glisser, relâché sur une rivale : une Morsure.
- geste : La Lame armée, traverse une veine et relâche : une coupe, puis [Confirmer]. À la souris : glisser au bouton droit.
- geste : Le bouton Pouls ouvre les crans ; chacun montre son effet chiffré avant le choix.
- geste : Au doigt, l'appui long lit ce qui est sous le doigt ; à la souris, le survol.
- aide-gestes : Fermer

## `contact-03-debut.png` — contact, les premières secondes, juste après [Commencer] (tic 0), tic 0, 823 × 707

Relevé : plus petit texte 14 px (« Trésor 0 / 15 S ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au tic 0, Azur est montrée : anneau bleu en pointillé et étiquette « Azur » sur son départ, à droite ; l'Objectif dit « À 0:00, le lieu est perdu. » ; boutons « ❚❚ Pause » et « ◷ × 0 ».

- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 10:00
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-04-carnet-1.png` — contact, ligne neuve du carnet : « Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et t, tic 10, 823 × 707

Relevé : plus petit texte 14 px (« Trésor 0 / 15 S ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au tic 10, le carnet : « Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te délier. Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner. » (sur trois lignes, au-dessus des boutons).

- economie-surplus : Premier pouls dans 0:05
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 9:59
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te délier. Mords-la jusqu'à son cœur : à ta merci, choisis Dévorer ou Épargner.
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-07-minute-10s.png` — contact, première minute : 10 s (tic 100), tic 100, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 100 : le repère d'Azur reste à droite ; la bulle de l'épingle à gauche, sous l'Objectif sans le couvrir.

- bulle-titre : Première fois
- bulle-texte : Ton Appel : ton corps pousse vers cette épingle.
- bulle-fermer : ×
- economie-surplus : + 10 S par pouls
- economie-addition : Revenu + 15 · Entretien − 1 Pertes − 4 · Échanges ± 0
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 9:50
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-09-minute-30s.png` — contact, première minute : 30 s (tic 300), tic 300, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 13 · Entretien − 4 Pertes ± 0 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 300 : le corps monte vers un flocon ; le repère « Azur » est toujours là ; aucun panneau Menace (Choix 3 du lot : le contact n'en a pas avant une Morsure d'Azur).

- economie-surplus : + 9 S par pouls
- economie-addition : Revenu + 13 · Entretien − 4 Pertes ± 0 · Échanges ± 0
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 9:30
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-13-minute-60s.png` — contact, première minute : 60 s (tic 600), tic 600, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 13 · Entretien − 6 Pertes ± 0 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : tic 600 : même lecture ; à la fin de la première minute, l'écran a dit où est Azur, ce qu'elle peut faire, le geste (Morsure), le choix et ce qui arrive à 0:00.

- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 13 · Entretien − 6 Pertes ± 0 · Échanges ± 0
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 9:00
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-14-bulle-azur.png` — contact, bulle de première rencontre « Première rencontreAzur, la rivale. Ses fils ne se rejoignent, tic 860, 823 × 707

Relevé : plus petit texte 14 px (« Première rencontre ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au contact (tic 860), la bulle « Azur, la rivale. Ses fils ne se rejoignent jamais. » tirée vers l'étiquette d'Azur, l'anneau bleu plein sur ses cellules.

- bulle-titre : Première rencontre
- bulle-texte : Azur, la rivale. Ses fils ne se rejoignent jamais.
- bulle-fermer : ×
- economie-surplus : + 5 S par pouls
- economie-addition : Revenu + 12 · Entretien − 7 Pertes ± 0 · Échanges ± 0
- economie-tresor-texte : Trésor 2 / 15 S
- economie-appels-texte : Appels libres : 1
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 8:34
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-22-bulle-delie.png` — contact, bulle de première rencontre « Première foisDélié : cette part de ton corps n'est plus reli, tic 1320, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la bulle Délié se pose sur la part coupée près d'Azur (trait vers la cellule) et dit comment la recoudre ; la puce « 1 corps délié · −1 S par pouls » dans l'Économie.

- bulle-titre : Première fois
- bulle-texte : Délié : cette part de ton corps n'est plus reliée au cœur. Elle coûte 1 S par pouls. Pour la recoudre, pose un Appel sur elle.
- bulle-fermer : ×
- economie-surplus : + 3 S par pouls
- economie-addition : Revenu + 13 · Entretien − 8 Pertes − 4 · Échanges + 2
- economie-tresor-texte : Trésor 11 / 15 S
- economie-appels-texte : Appels libres : 2
- puce-delie : 1 corps délié · −1 S par pouls
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 7:48
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Glisse depuis ton corps jusqu'à Azur : une Morsure. Elle tient un jeton tant que tu la gardes ; Humeur d'Azur − 2 par pouls.
- emergences : Tronc
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-25-bulle-repu.png` — contact, bulle de première rencontre « Première foisCœur repu : ton Trésor est plein, ton cœur ne t, tic 1540, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : sans épingle posée, la bulle Cœur repu se pose sur le cœur et dit « Touche une épingle, la marque d'un Appel : sa feuille offre [Poussée]. ».

- bulle-titre : Première fois
- bulle-texte : Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche une épingle, la marque d'un Appel : sa feuille offre [Poussée].
- bulle-fermer : ×
- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 18 · Entretien − 9 Pertes − 3 · Échanges + 1
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 7:26
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-29-feuille-traiter.png` — contact, feuille Traiter : le cœur de la rivale à ta merci, tic 2860, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 20 · Entretien − 16 Pertes − 3 · Échanges − 2 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la feuille Traiter : entête « Le cœur d'Azur ne tient plus · 0:17 » et « ❚❚ Temps arrêté : choisis » ; Vu d'une ligne « Azur : 66 cellules · Trésor 15 S · Humeur − 10 » ; Dévorer « Toute Azur meurt en lysat. Le laborantin qui t'observe le saura : Vigilance + 4, il interviendra plus tôt. » ; Épargner « Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. Tes Morsures sont levées ; elle reviendra. » ; le bouton de pause allumé dit « ▶ Jouer », dans son bouton, et le temps « ◷ × 0 ».

- economie-surplus : − 1 S par pouls
- economie-addition : Revenu + 20 · Entretien − 16 Pertes − 3 · Échanges − 2
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 5:14
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ▶
- pause : Jouer
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- feuille-titre : Le cœur d'Azur ne tient plus · 0:17
- feuille-arret : Temps arrêté : choisis
- vu : Azur : 66 cellules · Trésor 15 S · Humeur − 10
- decisions : Dévorer
- apercu : Toute Azur meurt en lysat. Le laborantin qui t'observe le saura : Vigilance + 4, il interviendra plus tôt.
- decisions : Épargner
- apercu : Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. Tes Morsures sont levées ; elle reviendra.
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `contact-30-fin.png` — contact, carte de fin (carte fin), tic 2880, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 20 · Entretien − 17 Pertes − 1 · Échanges + 1 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : carte de fin « Objectif tenu » avec la ligne du choix « Tu as dévoré Azur. » (le Scripté dévore) ; [Continuer] et [Rejouer].

- economie-surplus : + 3 S par pouls
- economie-addition : Revenu + 20 · Entretien − 17 Pertes − 1 · Échanges + 1
- economie-tresor-texte : Trésor 15 / 15 S
- economie-appels-texte : Appels libres : 0
- puce-repu : Cœur repu
- objectif-titre : Objectif
- objectif-but : Azur : l'épargner, ou ne lui laisser aucune cellule
- objectif-temps : Temps restant 5:12
- objectif-issue : À 0:00, le lieu est perdu.
- lentille : ◎
- lentille : Lentille
- pause : ▶
- pause : Jouer
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame
- fin-j2 : Objectif tenu
- fin-j2 : Acte I · Jour 3 · Premier contact
- fin-j2 : Durée 4:48
- fin-j2 : Pic de cellules : 165
- fin-j2 : Tu as dévoré Azur.
- fin-j2 : Continuer
- fin-j2 : Rejouer

## `lampe-03-debut.png` — lampe, les premières secondes, juste après [Commencer] (tic 0), tic 0, 823 × 707

Relevé : plus petit texte 14 px (« Trésor 0 / 15 S ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au tic 0, Menace « Vigilance 8/6 » sans mot d'explication (hors du lot U1e, relevé par le relecteur, point 2 de La lampe) ; l'Objectif et le flocon riche cerclé.

- economie-surplus : Premier pouls dans 0:06
- economie-tresor-texte : Trésor 0 / 15 S
- economie-appels-texte : Appels libres : 2
- objectif-titre : Objectif
- objectif-but : Touche le flocon caché, puis tiens le riche après la lampe
- objectif-temps : Temps restant 12:00
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : Menace
- menace-titre : Vigilance 8/6
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `lampe-15-menace-menacelampe.png` — lampe, marqueur de menace « MenaceLampe dans 2:59Elle brûlera le flocon marqué. » (première fois), tic 1800, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 8 · Entretien − 10 Pertes − 1 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : au tic 1 800, « Lampe dans 2:59 » et « Elle brûlera le flocon marqué. » ; l'étiquette de toile « Cœur affamé → flocon » passe sous le bord droit de la Menace (« C » caché ; non relevé : étiquette de toile).

- economie-surplus : − 3 S par pouls
- economie-addition : Revenu + 8 · Entretien − 10 Pertes − 1 · Échanges ± 0
- economie-tresor-texte : Trésor 10 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Touche le flocon caché, puis tiens le riche après la lampe
- objectif-temps : Temps restant 9:00
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Je règle la lampe sur le grain riche.
- menace-kicker : Menace
- menace-titre : Lampe dans 2:59
- menace-ligne : Elle brûlera le flocon marqué.
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `lampe-26-pouls.png` — lampe, panneau du bouton Pouls, tic 3600, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 22 · Entretien − 13 Pertes − 2 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : le Pouls à neuf crans : « en cours » sur Calme, Curiosité 1 et Garde Faible, plus de cadres seuls ; les effets sur les trois crans du chemin ; Curiosité et Garde sans effet écrit (Choix 6).

- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 22 · Entretien − 13 Pertes − 2 · Échanges ± 0
- economie-tresor-texte : Trésor 10 / 15 S
- economie-appels-texte : Appels libres : 0
- objectif-titre : Objectif
- objectif-but : Touche le flocon caché, puis tiens le riche après la lampe
- objectif-temps : Temps restant 6:00
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : Menace
- menace-titre : Lampe allumée, encore 1:11
- menace-ligne : Elle brûle le flocon marqué.
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame
- crans : Calme
- crans : veines ± 0,0 S par pouls
- crans : un chemin : coupé, délié
- crans : en cours
- crans : Franc
- crans : veines + 2,5 S par pouls
- crans : deux chemins tiennent
- crans : Fort
- crans : veines + 7,1 S par pouls
- crans : plus de chemins, cher
- crans : Curiosité 0
- crans : tissu 2,8 S par pouls · 0 cellules en quête
- crans : Curiosité 1
- crans : tissu 4,2 S par pouls · 14 cellules en quête
- crans : en cours
- crans : Curiosité 2
- crans : tissu 4,9 S par pouls · 15 cellules en quête
- crans : Garde Forte
- crans : cœur 4,2 S par pouls
- crans : Garde Moyenne
- crans : cœur 0,0 S par pouls
- crans : Garde Faible
- crans : cœur 0,0 S par pouls
- crans : en cours

## `lampe-29-bulle-delie.png` — lampe, bulle de première rencontre « Première foisDélié : cette part de ton corps n'est plus reli, tic 4440, 823 × 707

Relevé : plus petit texte 14 px (« Première fois ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la bulle Délié se pose à droite, sur la branche coupée, sans couvrir l'Économie.

- bulle-titre : Première fois
- bulle-texte : Délié : cette part de ton corps n'est plus reliée au cœur. Elle coûte 1 S par pouls. Pour la recoudre, pose un Appel sur elle.
- bulle-fermer : ×
- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 23 · Entretien − 14 Pertes − 2 · Échanges ± 0
- economie-tresor-texte : Trésor 10 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-delie : 1 corps délié · −1 S par pouls
- objectif-titre : Objectif
- objectif-but : Touche le flocon caché, puis tiens le riche après la lampe
- objectif-temps : Temps restant 4:36
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- menace-kicker : Menace
- menace-titre : Lampe dans 1:35
- menace-ligne : Elle brûlera le flocon marqué.
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame

## `lampe-30-fin.png` — lampe, carte de fin (carte acte), tic 4490, 823 × 707

Relevé : plus petit texte 14 px (« Revenu + 23 · Entretien − 14 Pertes − 2 · Échanges ± 0 ») ; textes coupés ou débordants 0 ; places qui se chevauchent 0.

Ce que je vois : la carte de fin de l'acte I : plus aucune bulle par-dessus (la carte pleine cache la bulle, lot U1e d) ; « Azur jamais rencontrée » reste (hors du lot).

- economie-surplus : + 7 S par pouls
- economie-addition : Revenu + 23 · Entretien − 14 Pertes − 2 · Échanges ± 0
- economie-tresor-texte : Trésor 10 / 15 S
- economie-appels-texte : Appels libres : 1
- puce-delie : 1 corps délié · −1 S par pouls
- objectif-titre : Objectif
- objectif-but : Touche le flocon caché, puis tiens le riche après la lampe
- objectif-temps : Temps restant 4:31
- lentille : ◎
- lentille : Lentille
- pause : ❚❚
- pause : Pause
- vitesse : ◷
- vitesse : × 0
- plus : ⊕
- plus : Zoom
- moins : ⊖
- moins : Zoom
- carnet-texte : Elle a trouvé le garde-manger, puis tenu le grain riche.
- menace-kicker : Menace
- menace-titre : Lampe dans 1:30
- menace-ligne : Elle brûlera le flocon marqué.
- pouls : ♥
- pouls : Pouls
- lame : ⟋
- lame : Lame
- fin-acte : Fin de l'acte I
- fin-acte : Azur jamais rencontrée
- fin-acte : Réseau 23 % · Prédation 0 % · Alliance 0 % · Exploration 46 % · Sobriété 31 % · Apprentissage 0 %
- fin-acte : En attente : Plasticité · Maillée · son prix : 80 S au trésor de Carmin
- fin-acte : Les veines ne s'épaississent qu'à fort débit, et sans à-coup : plus de chemins moyens, moins de troncs.
- fin-acte : Rejouer
