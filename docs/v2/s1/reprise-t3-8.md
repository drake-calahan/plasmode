# Reprise de T3-8 : l'Objectif touché, partout

Aucun code n'est écrit. À faire après T3-6, sur sa propre branche.

**La demande.** Dans les six lieux et aux trois tailles, toucher l'Objectif ouvre la même fiche. Elle dit comment on gagne, dans les mots de « Pour gagner » de la carte de fin, puis où on en est. Au téléphone, le repli et la fiche ne se disputent pas le même toucher : un seul geste fait les deux, ou le repli a son bouton.

**La borne.** Dans chaque lieu, à toute heure, deux touchers au plus pour relire comment on gagne, et la phrase est vraie. Un essai compare la règle de fin du lieu et la phrase.

**Où en est le code.**

- `src/interface/hud.js`, le clic sur l'Objectif : `controle.bouton(pliable ? 'plierObjectif' : 'objectif')`. Au téléphone, il plie, et la fiche ne s'ouvre pas.
- `src/interface/hud.js`, `case 'objectif'` : la fiche vient de `feuilleObjectif` (`textes/acte2.js`). Elle est vide aux types de l'acte I.
- `src/interface/controle.js`, `case 'objectif'` : il refuse tout type hors de 7 à 12.
- `src/interface/textes/fins.js`, `POUR_GAGNER` : une phrase existe déjà pour chacun des six lieux.
- T2b-23, déjà dans v2, a changé le panneau Objectif de Premier contact (les deux voies, la fin retenue) : relire ce panneau d'abord.

**Par où commencer.** L'essai rouge des six lieux : pour chacun, la règle de fin lue dans ses données, et la phrase de `POUR_GAGNER`. La moisson a déjà le sien (`tests/phrases-t36.test.mjs`). Puis le toucher, à 1400 × 966, 1024 × 768 et 390 × 844.
