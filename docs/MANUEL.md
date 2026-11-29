# PLASMODE : manuel du joueur

Tu n'es pas un être. Tu es l'instinct d'une chose qui pousse : une souche de *Physarum*, la boîte 7, observée par un laborantin dont tu lis le carnet. La campagne compte six actes et un épilogue, vingt-trois lieux, de la boîte de Petri jusqu'à la ville.

## 1. Installer et lancer

| Tu es sur… | Fais ceci |
|---|---|
| **Un PC Windows** | Télécharge `plasmode-<version>.zip` depuis la page des versions, décompresse-le, double-clique sur `Jouer.bat`. Rien d'autre à installer : si Node.js est absent, Windows sert le jeu tout seul. |
| **Linux ou macOS** | Décompresse la même archive, puis lance `./jouer.sh` (il faut Node.js ou Python 3). |
| **Un téléphone ou une tablette** | Ouvre https://drake-calahan.github.io/plasmode/ dans Chrome (Android) ou Safari (iPhone, iPad), puis « Ajouter à l'écran d'accueil » ou « Installer l'application ». Le jeu se lance alors en plein écran et fonctionne hors connexion. |
| **N'importe quel ordinateur, sans rien télécharger** | Ouvre la même adresse dans Chrome, Edge ou Firefox. |

Il faut un navigateur récent et une carte graphique qui gère WebGL 2 (tout PC ou téléphone de ces dernières années). Le jeu se joue couché sur téléphone.

Pour quitter sur PC : bouton « Quitter » du menu, ou Alt+F4. Le petit serveur local s'arrête seul.

<!-- actes:debut -->
## 1 bis. Les actes et leurs lieux

| Acte | Quand | Lieux |
|---|---|---|
| I · La boîte | Jours 1 à 5 | Éveil, Le détour, Premier contact, La lampe |
| II · L’incubateur | Jours 6 à 15 | Carmin, Mer de sel, La fièvre, Trois cœurs, Le dédale, L’étau |
| III · Dehors | Nuits 16 et 17 | Le noir, Le Léviathan, Le grand bac, Le couvercle |
| IV · Le laboratoire | Nuit 17 et Jour 18 | Le siphon, La réserve, Les murs |
| V · L’hôte | Jours 19 à 21 | Sous la plinthe, La fourmilière |
| VI · Lui | Jours 22 et 23 | Le pouce, Lui |
| Épilogue · La ville | Nuit 24 | La rue, La ville |
<!-- actes:fin -->

## 2. Le principe

- Ton organisme est un réseau de veines fait d'agents simulés sur la carte graphique.
- Le **cœur** nourrit le réseau. Un **nœud** de nourriture relié au cœur par une veine devient une source : ta masse grandit.
- Une veine coupée, et tout ce qui est derrière dépérit. C'est vrai pour toi comme pour les rivales.
- Au contact, la matière la plus dense dévore l'autre. Concentre-toi pour percer, étale-toi pour grandir.
- Tu gagnes un lieu en remplissant son objectif (en haut à gauche). Tu le perds si ton cœur tombe.
- À ta première victoire sur un lieu, tu choisis une **mutation** parmi trois (quatre si tu as fait trois étoiles). Elle te suit pour le reste de la culture.

## 3. Commandes au clavier et à la souris

| Action | Commande |
|---|---|
| Attirer la matière | Clic gauche maintenu |
| Tracer un courant que la matière suit | Clic gauche maintenu, en déplaçant la souris |
| Repousser la matière, effacer les courants | Clic droit maintenu |
| Taille de l'appel, largeur des courants | Molette |
| Zoom (la vue glisse quand la souris touche un bord) | Ctrl + molette |
| Appel total | Maj maintenu + clic gauche |
| Sursaut (et course de l'hôte, à l'acte V et après) | Espace |
| Toxine | E |
| Bourgeon | A |
| Organe sur le nœud survolé | 1, 2, 3, 4 (X pour résorber) |
| Marcher avec l'hôte (acte V) | Z Q S D ou les flèches |
| Changer de corps | Tab |
| Laisser un corps posté, rappeler la meute | F, G |
| Phéromone | R |
| Vue d'ensemble | V maintenu |
| Capture d'écran | C |
| Masquer l'interface | H |
| Pause | Échap |

## 4. Commandes au doigt

- **Un doigt** : appeler la matière, et tracer un courant en glissant.
- **Deux doigts** : écarter pour zoomer, glisser pour déplacer la vue.
- **Les pastilles du bas** se touchent. « Repousser », « Appel total » et « Vue d'ensemble » s'arment et restent armées jusqu'au prochain toucher ; « Sursaut », « Toxine », « Bourgeon » se déclenchent là où ton doigt s'est posé en dernier.
- **Organes** : touche un de tes nœuds, puis l'organe voulu dans la bulle qui s'ouvre.
- **Dans un hôte** : le pouce gauche, posé dans le tiers gauche de l'écran, tient un manche virtuel ; l'autre main guide la matière.

## 5. Les organes

Un organe se pose sur un de tes nœuds et prend un peu plus de la moitié de ce que ce nœud rapporte.

- **Épine** : un nuage corrosif permanent, et un nœud deux fois plus long à prendre.
- **Sporange** : bombarde de spores le nœud ennemi le plus proche.
- **Ganglion** : trace un courant en partant de lui, il le retient et le rejoue sans fin.
- **Œil** : éclaire le noir et dévoile les courants des rivales.

## 6. Ce que tu rencontreras

- **Les rivales** Azur, Carmin, Lichen, puis le Léviathan ; plus loin la Moisissure et le Biofilm (le laboratoire), les globules (le pouce) et l'Égout (la ville) : elles tracent leurs propres courants et font pousser leurs propres organes.
- **Le phage** court le long des veines et retourne ta matière contre toi : tranche devant lui.
- **Les amibes** dissolvent ce qu'elles touchent, mais éclatent si on les gave d'un coup.
- **La lampe, le sel, l'antibiotique, la vapeur** : les interventions du laborantin.
- **Le laborantin lui-même**, à l'échelle du laboratoire : il javellise tes nœuds un à un.
- **Les hôtes** (acte V) : une fourmi engluée dans ta matière devient ton corps. Les fourmis traversent la poussière qui te tue ; les soldats mordent tes corps et crachent leur acide sur ta matière. Un corps posté garde ton réseau vivant autour de lui.
- **Le pouce et Lui** (acte VI) : d'abord la main et le bras du laborantin, avec des globules blancs pour rivales, des macrophages qui rampent, de l'antiseptique qui tombe, et son carnet qui s'écrit pendant que tu joues. Puis « Lui » tout entier, revenu au laboratoire avec son pulvérisateur, et son collègue Mercier, qu'il faut prendre aussi.
- **La rue et la ville** (épilogue) : des passants à gagner d'une main serrée, des agents en combinaison, des réverbères qui brûlent, des stations de métro à relier avant l'aube.

## 7. Les fins

Le jeu retient ce que ta souche a le plus fait à sa première victoire sur chaque lieu : dévorer ses rivales, mémoriser des courants avec ses Ganglions, ou trancher dans sa propre matière. La dernière page du carnet en dépend. Il y a trois fins : « Croissance absolue » si tu as surtout dévoré, « Symbiose » si tu as surtout mémorisé, « Mue » si tu as surtout tranché.

## 8. Réglages

Dans le menu « Réglages » : Volume général, Musique, Rivales (douces, normales, féroces), Profil graphique (Auto, Fluide, Éblouissant), Finesse de la matière, Halo lumineux, Secousses d'écran, Images par seconde. Si la cadence chute pendant un lieu, le jeu réduit d'abord la résolution du dessin, puis baisse la finesse d'un cran au lieu suivant. Sur téléphone, la finesse part plus bas ; tu peux la remonter.

Après chaque défaite sur un même lieu, le jeu s'adoucit un peu (jusqu'à quatre fois).

## 9. Sauvegarde

La progression est enregistrée par le navigateur. Sur PC avec `Jouer.bat`, elle vit dans le dossier `.profil` à côté du jeu : garde ce dossier si tu déplaces le jeu. En ligne ou sur téléphone, elle est liée au navigateur et à l'adresse du site.

## 10. En cas de souci

- **« PLASMODE ne peut pas démarrer »** : le navigateur ou la carte graphique ne gère pas WebGL 2 avec rendu en virgule flottante. Mets à jour le navigateur et le pilote graphique, ou essaie Chrome.
- **Le jeu est lent** : Réglages, baisse la finesse de la matière ; ferme les autres onglets.
- **Pas de son** : le son démarre au premier clic ou au premier toucher.
- **Sur téléphone, l'écran dit de tourner l'appareil** : le jeu se joue couché.
