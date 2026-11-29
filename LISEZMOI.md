# PLASMODE

Tu n'es pas un être. Tu es l'instinct d'une chose qui pousse.

Une souche de Physarum, la boîte 7, observée par un laborantin dont tu lis le carnet. Six actes et un épilogue, vingt-trois lieux : d'abord la boîte, puis ce qu'il y a autour, puis le laboratoire entier, puis ce qui marche dans ses murs, puis la rue, puis la ville.

## Lancer le jeu

Double-clique sur `Jouer.bat`. Le jeu s’ouvre en plein écran dans une fenêtre Chrome dédiée (ou Edge si Chrome est absent). Sous Linux ou macOS : `./jouer.sh`. Sur téléphone et tablette, ou sans rien installer : https://drake-calahan.github.io/plasmode/ (voir `docs/MANUEL.md`).
Rien à installer : si Node.js est absent, Windows sert le jeu tout seul. Le petit serveur local s'arrête tout seul quand tu fermes le jeu.

Pour quitter : bouton « Quitter » du menu, ou Alt+F4.

## Commandes

| Action | Commande |
|---|---|
| Attirer la matière | Clic gauche maintenu |
| Tracer un courant que la matière suit | Clic gauche maintenu, en déplaçant la souris |
| Repousser la matière, effacer les courants | Clic droit maintenu |
| Taille de l'appel, largeur des courants | Molette |
| Zoom (la vue glisse quand la souris touche un bord) | Ctrl + molette |
| Appel total (toute la matière répond) | Maj maintenu + clic gauche |
| Sursaut | Espace |
| Toxine | E |
| Bourgeon (source temporaire) | A |
| Marcher avec l'hôte (acte V) | Z Q S D ou les flèches |
| Changer de corps (acte V) | Tab |
| Laisser un corps posté ici (acte V) | F |
| Rappeler la meute (acte V) | G |
| Phéromone : attire ouvrières et soldats (acte V) | R |
| Vue d'ensemble, tant que la touche est tenue (acte V) | V |
| Organe sur le nœud survolé : Épine, Sporange, Ganglion, Œil | 1, 2, 3, 4 (X pour résorber) |
| Capture d'écran (dossier `captures`) | C |
| Masquer ou afficher l'interface | H |
| Pause | Échap |
| Plein écran | F11 |

Les capacités et les organes se débloquent au fil des boîtes. Un nouveau geste de traçage remplace le courant précédent.

## Le principe

- L'organisme est un réseau de veines fait de deux millions d'agents simulés sur la carte graphique.
- Le cœur nourrit le réseau. Un nœud de nourriture relié au cœur par une veine devient une source et fait grandir ta masse.
- Une veine coupée, et tout ce qui se trouve derrière dépérit. C'est vrai pour toi comme pour les colonies rivales.
- Au contact, la matière la plus dense dévore l'autre. Concentre-toi pour percer, étale-toi pour grandir.
- Un cœur tient tant que ses nœuds sont reliés, et cesse de se régénérer quand il est cerné : tranche le corps avant la tête.
- Tu gagnes une boîte en dévorant le cœur de chaque rivale (certaines boîtes ont un autre objectif, affiché en haut à gauche). Tu la perds si ton cœur tombe.
- Après chaque boîte gagnée, tu choisis une mutation qui te suit pour le reste de la culture. La couleur de ta souche change avec elles.

## Les organes

Pose le curseur sur un de tes nœuds et presse une touche. Un organe prend un peu plus de la moitié (55 %) de ce que rapporte son nœud.

- **Épine (1)** : un nuage corrosif permanent autour du nœud, deux fois plus long à prendre. Arrête le phage.
- **Sporange (2)** : bombarde de spores le nœud ennemi le plus proche ; la matière éclot derrière les lignes.
- **Ganglion (3)** : trace un courant en partant de lui, il le retient et le rejoue sans fin.
- **Œil (4)** : éclaire le noir alentour et dévoile les courants que tracent les rivales.

## Les hôtes (acte V)

- Une fourmi prise dans ta matière ralentit. Appelle la matière sur elle : noyée assez longtemps, elle devient tienne.
- Ton cœur est alors dans ce corps. Tu le pilotes au clavier pendant que la souris continue de guider la matière, qui naît là où tu marches.
- Les fourmis traversent la poussière de plâtre qui tue ta matière : elles t'emmènent là où tu ne pouvais pas ramper.
- Chaque corps contaminé rejoint la meute. Tab passe de l'un à l'autre, F en laisse un posté là où il est, G rappelle tout le monde. Un corps posté garde le réseau vivant autour de lui : sans lui, ce que ton cœur ne relie plus meurt de faim.
- Les soldats mordent tes corps et crachent leur acide sur ta matière. Ne les affronte pas à découvert : attends-les sur ton terrain, ils s'y engluent et changent de camp.
- Si ton dernier corps meurt, le cœur gît à terre. Engloutis vite un autre corps, avant qu'un soldat ne le trouve.
- Espace fait toujours sursauter la matière, et ton hôte bondit avec elle.

## Ce qui ne joue pas comme toi

- **Le phage** court le long des veines, retourne la matière contre son hôte et meurt dès qu'il n'a plus rien de relié à dévorer. Tranche devant lui au clic droit.
- **Les amibes** rampent vers la matière et la dissolvent. Gavées d'un seul coup par un courant épais, elles éclatent et laissent un nœud riche.
- **La lampe, le sel, l'antibiotique** : les interventions du laborantin.

## Ce qu'il y a dedans

- Une campagne en six actes, un épilogue et vingt-trois lieux, avec le carnet du laborantin, un boss (le Léviathan), une évasion sous un mur de vapeur où ton cœur migre de kyste en kyste.
- Un changement d'échelle : au quatrième acte, le monde devient le plan du laboratoire, quatre fois plus vaste. Chambre froide qui engourdit, salle des machines qui excite, et le laborantin en personne, qui va vers tes nœuds les plus riches et ta matière la plus épaisse, et les arrose de javel.
- Un changement de jeu : au cinquième acte, tu contamines une fourmi et tu marches. Une fourmilière à prendre, soldats et reine compris, puis un dernier hôte, beaucoup plus grand.
- Un épilogue dans la rue, la nuit, sous les réverbères : des passants à gagner d'une main serrée, des agents en combinaison qui arrivent à mesure que la foule grossit, et la bouche du métro au bout. Puis la ville vue de haut, comme une dernière boîte : des stations à relier, des lignes de métro, un organisme des égouts à dévorer, et l'aube pour limite.
- Trois rivales au caractère distinct : Azur l'équilibrée, Carmin la rapide qui sursaute, Lichen l'épaisse qui crache sa toxine. Elles tracent leurs propres courants et font pousser leurs propres organes.
- Vingt et une mutations à accumuler, des étoiles à gagner sur chaque boîte.
- Culture sans fin : des boîtes tirées au hasard, de plus en plus hostiles, un génome propre à chaque culture, trois souches jouables.
- Contempler : regarder trois colonies se disputer une boîte, zoom à la molette.
- Le carnet : relire les pages déjà découvertes.
- Réglages : volume, musique, férocité des rivales, finesse de la matière, halo.

## Technique

WebGL2 pur, aucun moteur, aucune dépendance. Tout le son est synthétisé en direct.
La progression est enregistrée dans le dossier `.profil` à côté du jeu.
Le dossier `tools` contient les scripts d'essai automatique (ils pilotent une vraie fenêtre Chrome) ; il n'est pas nécessaire pour jouer.
