# Audit UX du sprint S1 (décision 149 a)

Objet : jouer la campagne de j3 à l'écran, en joueur qui découvre, et mesurer lieu par lieu la densité de décision, les
temps morts, les points d'action simultanés, ce que le joueur ne peut pas exprimer et la lisibilité des victoires.
Code joué : j3 à 717f522, dans une copie détachée (/tmp/audit-s1, retirée à la fin). Rien n'est versé dans
plasmode-j3 ni plasmode-j4.

## 0. Conditions et méthode

- Chromium sans tête (Playwright, SwiftShader), 1400 × 966, requête de banc
  `mute&pc&profil=1&f=0&banc&campagne=1&lieu=<lieu>&graine=N&vitesse=0&dpr=0.5`, carte de titre par `seanceBanc`.
  Le temps n'avance que par `__v2.avancer(s)` : le jeu attend le joueur entre deux pas. Toute durée murale est
  sous charge (`nice -n 19`, un second pilote d'une autre file tournait en parallèle) ; les durées données ici sont
  des durées de jeu (tics / 10), pas des durées murales.
- Gestes seulement : souris (bas, déplacements, haut), clics de boutons, touches. `window.__v2` n'a servi qu'à lire
  (positions, jetons, épingles, objectif) et à convertir des coordonnées du monde en pixels pour viser.
- Chaque geste est journalisé (`captures-audit/journal-gestes.jsonl`, 118 lignes pour Contact, Lampe, Dédale,
  Carmin ; `outils/journal-session1.jsonl` pour Éveil et Détour). Captures regardées une à une avec l'outil Read.
- Méthodes appliquées (compétences chargées par l'outil Skill) : design:design-critique (première impression,
  utilisabilité, hiérarchie, cohérence), design:ux-copy (clair, concis, cohérent, utile ; erreurs « ce qui s'est
  passé + pourquoi + comment réparer »), design:accessibility-review (WCAG 2.1 AA : contraste 1.4.3, clavier 2.1.1,
  cibles 2.5.5, identification des erreurs 3.3.1).

Définitions opératoires (à garder pour comparer les sprints) :
- **Décision** : un geste qui change l'état de la partie (commande acceptée : Appel, Lever, Poussée, Morsure confirmée,
  cran, vœu d'organe, déplacement du cœur, carte choisie). Fermer une bulle, ouvrir une feuille, survoler : non.
- **Temps mort** : intervalle de plus de 30 s de jeu entre deux décisions. C'est une borne haute de « rien d'utile à
  faire » : le banc ne distingue pas « rien à faire » de « je ne vois pas quoi faire ». Les deux sont des défauts.
- **Points d'action simultanés** : épingles (Appels, Morsures) posées en même temps, lues dans `observer().epingles`.

## 1. Mesures par lieu

| Lieu (graine) | Issue | Durée | Décisions | /min | Gestes bruts | Temps morts > 30 s | Part | Épingles max | Victoire comprise |
|---|---|---|---|---|---|---|---|---|---|
| Éveil (1) | gagné | 2:50 | 5 | 1,8 | n. c. | 130 s | 76 % | 2 | oui |
| Le détour (1) | gagné | 10:29 | 13 | 1,2 | n. c. | 361 s | 57 % | 2 | en partie |
| Premier contact (1) | gagné | 9:54 | 8 | 0,8 | 28 | 540 s | 91 % | 2 (3 un instant) | non |
| La lampe (1) | gagné | 9:57 | 10 | 1,0 | 22 | 490 s | 82 % | 2 | en partie |
| Le dédale (1) | perdu | 8:43 | 8 | 0,9 | 29 | 519 s | 99 % | 3 | non |
| Carmin seul (26) | perdu | 12:00 | 10 | 0,8 | 27 | 717 s | 99 % | 3 | en partie |
| **Campagne** | 4/6 | 53:53 | **54** | **1,0** | | **2 757 s** | **85 %** | **2 puis 3** | |

« Gestes bruts » : clics (fermetures de bulles comprises), glissers et touches du journal ; n. c. : non compté
pour la session 1 (journal d'un autre format). Le rapport gestes bruts / décisions est de 2,7 à 3,6 : deux gestes sur
trois ne changent rien (lecture, refus, glissers perdus).

Détail des décisions et des temps morts : `outils/notes.txt` (Contact, Lampe, Dédale, Carmin) et
`outils/notes-session1.txt` (Éveil, Détour). Exemple, Premier contact : Appels t5, t7, t764 ; Morsures t3567, t4169,
t4773 ; Poussée t4421 ; Appel t4775 ; temps morts 9→759 (75 s), 1017→3567 (255 s), 3569→4169 (60 s),
4423→4773 (35 s), 4777→5927 (115 s).

Points d'action : `JETONS_ACTE_I = 2` et `JETONS_ACTE_II = 3` (src/logique/intention.js l. 124 et 126), plafond
`JETONS_MAX = 6` (src/logique/corps.js l. 277). Aucun lieu joué ne dépasse 3 épingles.

## 2. Constats, du plus grave au moins grave

### Critiques (le joueur perd ou gagne sans savoir pourquoi, ou n'a rien à décider)

**C1. Un geste par minute, et 85 % du temps passé à attendre.** 54 décisions en 53:53 de jeu ; sur 3 234 s de jeu,
2 757 s sont des intervalles de plus de 30 s sans décision. Le plus long : 255 s à Premier contact (t1017→t3567), où
les 2 jetons sont pris par des épingles qui avancent seules. C'est le « on pose 2 objectifs et on attend » du testeur,
mesuré. Causes vues à l'écran : (a) 2 jetons à l'acte I, 3 à l'acte II, et un jeton reste pris tant que son épingle
tient, même atteinte ou inutile (Lampe : épingle est « Cible : sol · âge 3:00 » gardée, l08 ; Contact : épingle 2 du
flocon nord-ouest jamais atteinte, jeton pris ≈ 7 min sans signal) ; (b) aucune autre commande ne coûte un jeton ni ne
s'enchaîne : pas de file d'ordres, pas de route, pas de priorité ; (c) le Pouls (3 rangées × 3 crans) est le seul
levier global et il ne demande qu'un réglage par lieu (Lampe : Curiosité 2 à t5, plus rien ensuite).
Code : intention.js l. 124–126 ; feuille d'épingle « Son jeton est pris tant qu'elle tient » (k07).
Captures : c04-attente, c05-t759, l05-t509, l13-t2765, x05-t613, k03-suite.

**C2. Premier contact : la victoire est arrivée sans que le joueur sache par où.** Gagné à t5940 (9:54) par
extinction d'Azur (2 cellules à t5927, 0 ensuite) ; `aMerci` est resté faux, la feuille Dévorer / Épargner n'est
jamais apparue. Or l'objectif dit « Azur : l'épargner, ou ne lui laisser aucune cellule » (textes/acte1.js l. 150) :
la voie « épargner » n'a aucun bouton tant qu'Azur n'est pas à merci (feuilleTraiter, acte1.js l. 214–228 ; la
feuille d'Azur n'offre que [Morsure], c14). Aucun compteur des cellules d'Azur. La carte de fin « Objectif tenu ·
Durée 9:54 · Pic de cellules 242 » (c33 ; eveil.js l. 84 et l. 358) ne dit ni la voie ni le choix. C'est exactement
le reproche « contre Azur, la victoire ne se déclenche pas ou ses conditions ne sont pas claires ». La décision 148 b–c
(V1, en cours dans une autre file) vise ce point ; cet audit en donne la mesure : 0 signe de progrès vers l'une ou
l'autre voie pendant 9:54.

**C3. Le dédale : perdu sur un message faux, après trois refus mal nommés.**
- Fin à t5232 (8:43) : « Plus de cœur · Ton cœur de départ est mort. » (x20) alors qu'un cœur vit, repu, trésor
  40/40 en (39, 66). Le titre « Plus de cœur » contredit l'écran ; seule la ligne dit la vraie cause.
  Code : textes/acte2.js l. 308 (`plusDeCoeur` et `coeurDepartMort` portent la même phrase), ecran-j2.js l. 29–35.
- [Déplacer le cœur] refusé trois fois de suite (t3530–t3541) avec « Hors du corps : le cœur ne va que dans ton
  corps. » sur des cellules du corps (`corpsProche(28,62)` rend (28,61), à l'écran (430, 480), x17). Le refus réel est
  « cellule que le cœur n'atteint pas » (décision 122 d) ; le texte dit autre chose. Chaque refus ferme le mode :
  3 gestes à refaire par essai. Code : controle.js l. 925–932, textes/acte2.js l. 73.
- Le déplacement accepté à t1520 annonçait « coût 50 S » avec 17 S en trésor ; le trésor est resté figé à 1,77 S
  pendant ≈ 200 s alors que le bandeau affichait + 7 à + 11 S par pouls : rien ne dit que le coût absorbe le surplus.
- Le cœur est resté en (70, 62) de t1620 à t3541 (objectif 5 %, 52/1000) alors que le carnet dit « Ton cœur affamé
  avance seul, d'un pas par pouls » (acte2.js l. 266).
- Un glisser parti du cœur pendant l'attente de cible (t8) est absorbé sans effet ni message.
Captures : x02–x04, x08, x11, x15, x17, x20.

**C4. Carmin : un objectif atteint puis perdu, jugé à une « ronde 4 » invisible.** L'objectif a affiché « Stock
tenu » à 2:16 (t5832), puis « Manque 47 P » à 0:00 ; fin « Stock trop bas · Moins de 100 P en stock à la fin de la
ronde 4. » (k21). Aucun compteur de ronde à l'écran ; le joueur ne sait pas quand l'examen a lieu
(carmin.json `objectif.a = 7200`). Pendant le raid, l'objectif disait « Manque 9 P » et la case du bandeau « 0 P »
(k14) : deux stocks qui ne s'accordent pas, déjà relevé par la relecture de Carmin (hud.js `panneauStock` l. 834,
appel l. 2236). Le levier du revenu en P n'est pas lisible : sous [Récolter], « prévu 0,4 P par pouls » (k08), soit
250 pouls pour 100 P, hors de portée en 12 min, sans dire ce qui l'augmenterait.

### Majeurs (le joueur veut exprimer quelque chose et ne peut pas, ou perd des gestes)

**M1. Gestes perdus ou détournés, sans retour.** Sur les 6 lieux, 15 gestes perdus (12 sans aucun message, 3 avec
un message faux, C3) et 2 gestes qui ont posé un Appel non voulu, dont :
- glisser au tic 0 (le contrôle n'a pas encore de trame : la vue glisse) — Éveil, Contact ; artefact possible du
  banc à vitesse 0, mais un joueur rapide le subira aussi ;
- glisser parti à côté du corps (au-delà de l'aimant) : la vue glisse de façon silencieuse (Contact : 297 px ;
  Lampe t4367 ; Carmin t5126–t5430, 2 de suite au pire moment, juste après le raid) ; ensuite la carte a bougé et les
  visées suivantes ratent (`corpsProche(50,40)` à l'écran en (417, 307) au lieu de ≈ (620, 400)) ;
- glisser vers un mur (cibleAppel rend null) : rien, aucun message ;
- [Morsure] puis [Confirmer] avec 0 Appel libre (Contact t1016) : commande soumise, sans effet ni message ;
- à l'inverse, 2 Appels involontaires au Détour : un clic sur la croix d'une bulle (t3) et un clic sur son texte
  (t5722) ont posé un Appel au sol ; le premier a pris un des 2 jetons pendant 140 s (notes-session1.txt).
Code : controle.js l. 131–137 (corpsSous), selection.js l. 254 (cibleAppel) et l. 360 (surCorps).
Proposition : un glisser qui ne devient pas un Appel le dit (« Pars de ton corps » / « Un mur : pas de chemin ») ;
la vue ne glisse que bouton droit, molette ou touches ; refus écrit pour toute commande sans jeton.

**M2. Ce que le joueur voudrait exprimer et ne peut pas** (constaté en jouant, à rapprocher du message du testeur) :
1. Poser un 3e ou 4e point à l'acte I : impossible (2 jetons). Un glisser de plus ouvre « Remplacer quelle
   épingle ? » (Éveil t763, e08), même quand le bandeau dit « Appels libres : 1 » (jeton verrouillé).
2. Un ordre sur l'Appel : « va là puis là », « passe par ici », « n'y va qu'après le pouls », « rentre ». Seules
   [Poussée], [Lever], [Remplacer] existent ; aucune n'enchaîne. Au Dédale, contourner deux anneaux a demandé
   7 Appels successifs ; le corps a pris le couloir ouest, un cul-de-sac (« Le couloir s'arrête sur le grain »,
   x12), sans moyen de dire « pas par là ».
3. Une politique par lieu ou par organe : les organes n'existent qu'à l'acte II, un seul par site mûr, et leur seule
   décision est un vœu (Citerne, k10–k11). On ne peut pas régler, vider, déplacer, ni relier un organe à une colonie.
4. Épargner Azur avant qu'elle soit à merci (C2).
5. Dire « tiens ce pont » avant un raid : la menace dit « Un second chemin te la garde », mais l'Appel du second chemin
   (t3072, épingle 5) n'a rien produit avant le raid de t4974, qui a coupé la colonie nord-ouest.

**M3. Les objectifs ne montrent pas leur progrès réel.**
- Lampe : « Touche le flocon caché, puis tiens le riche après la lampe » (acte1.js l. 151) ; aucun indice de lieu ;
  le flocon (46, 64, `sansTache`) n'est apparu en tache qu'après Curiosité 2 ; aucune étape cochée. La barre (≈ 93 %)
  mesure 1 − d/d0 (distance au riche, src/logique/lieux/objectifs.js l. 21 et l. 351), pas le temps à tenir, et n'a
  pas de légende.
- Détour : victoire 1:30 après la deuxième coupe, sans décompte ; le scalpel annonce 3:39 puis 4:44 (le décompte
  remonte).
- Dédale : « Sortir le cœur · 0 % » reste à 0 % tant que le cœur ne bouge pas, même quand le corps a franchi deux
  anneaux.

**M4. Menaces et feuilles en jargon de développeur.**
- Feuille d'Azur : « Voracité 0,0 · Expansion 0,0 · Prudence 12,0 · Rancune 0,0 · Flair 0,0 S sur 10 pouls · U −15,4
  · prix 15,6 » (c14 ; lexique.js l. 70, vue-ecran.js l. 448).
- « Vigilance 8/6 » (Lampe, l03 ; acte1.js l. 124) : un compteur au-delà de son plafond, sans explication, survol muet.
- Fantôme : « + 23 − 10 ± 0 ± 0 = + 13 · 1 meurent · 0 tombent » ; « lysat », « ronde », « S », « P » jamais définis
  à l'écran ; « Capillaire de ton corps » au survol du repère d'Azur (eveil.js l. 317).
- Citerne : la bulle dit « le P y pourrit deux fois moins vite », la carte « stock × 4 » (k09, k10).

### Mineurs (gêne, incohérence)

- **Recouvrements.** La feuille du bas fait 270 px sur 966 (28 %, controle.js l. 128–130) et reste ouverte après
  [Lever] avec un texte périmé (Lampe, l09) ; le carnet couvre l'épingle sud (Éveil) et l'étiquette « Objectif · flocon
  riche » (Lampe, l22) ; bulle et carnet disent la même phrase au même moment (Carmin, k09).
- **Deux grammaires d'écran.** Dédale : objectif en texte nu en haut à droite, boutons « ❚❚ » et « pause » en double
  (x01). Carmin : panneaux Objectif et Menace à gauche, boutons à icône et légende (k01). Même acte, même jour de
  campagne.
- **Le repère « site mûr »** : le carnet dit « Un site de ton corps est mûr. Touche-le » (acte2.js l. 272) sans marque
  visible (Dédale, x18) ; à Carmin la bulle pointe bien le site (k09) : faire de même partout.
- **« Un autre cœur a pris le relais »** (acte1.js l. 432 et l. 450) arrive sans dire pourquoi ni où.
- **Carte de titre de La lampe jouée seule** : « Elle a épargné la bleue » quel que soit le choix fait à Premier contact.
- **[Appel] de la feuille de colonie** (Carmin t1210) a remplacé l'épingle 2 sans poser la question « Remplacer quelle
  épingle ? » que pose le glisser.
- **La Retenue démarre à Piller** (relevé par la relecture de Carmin, confirmé k04).

## 3. Le message du testeur (21/12), point par point

| Reproche | Mesure de l'audit | Verdict |
|---|---|---|
| « On pose 2 objectifs et on attend » | 1,0 décision/min ; 85 % du temps en intervalles > 30 s ; 2 jetons à l'acte I | confirmé (C1) |
| Pas de stratégie ni de variété | un seul verbe (l'Appel) porte 40 des 54 décisions (74 %) ; le Pouls se règle une fois | confirmé (C1, M2) |
| Vouloir poser plusieurs points | plafond 2 puis 3 ; le 3e glisser ouvre « Remplacer » | confirmé (M2.1) |
| Plusieurs interactions sur l'Appel | 3 verbes ([Poussée], [Lever], [Remplacer]), aucun enchaînement | confirmé (M2.2) |
| Interagir plus avec les organes | absents de l'acte I ; un vœu par site à l'acte II, rien après | confirmé (M2.3) |
| Contre Azur, victoire non déclenchée ou floue | victoire par extinction sans aucun signe de progrès ; Épargner jamais offert | confirmé pour « floue » ; « non déclenchée » non reproduit (graine 1) (C2) |
| Clavier et souris | ZQSD/WASD et flèches déplacent la vue, 1–9 raccourcis, L, P ; aucun Appel au clavier | voir § 5 |
| « Du challenge, pas du fan service » | 2 défaites sur 6, toutes deux par incompréhension (C3, C4), aucune par erreur tactique lisible | le défi existe mais il est opaque |

Décompte des 54 décisions par verbe : Appel 40 (Éveil 5, Détour 11, Contact 4, Lampe 7, Dédale 7, Carmin 6 dont 1
depuis une feuille), Morsure 4, Lever 3, Poussée 2, cran (Curiosité, Retenue) 2, déplacer le cœur 1, vœu d'organe 1,
carte de pioche 1. Source : notes et journaux cités au § 1.

## 4. Critique de design (design:design-critique)

**Première impression (2 s).** À l'ouverture d'un lieu, l'œil va au corps doré, puis aux taches dorées des
gisements : c'est juste. Au Dédale, l'objectif est un texte nu en haut à droite (« Sortir le cœur · 0 % ») qui ne dit
pas quoi faire maintenant ; la consigne est dans le carnet, en bas (x01). À Carmin, le panneau Objectif + Menace donne en 2 s le but et le danger : c'est la meilleure
disposition de la campagne.

**Utilisabilité.**

| Constat | Gravité | Recommandation |
|---|---|---|
| Glisser hors du corps = vue qui glisse en silence | critique | vue au bouton droit / touches ; glisser raté = message |
| Refus « Hors du corps » sur une cellule du corps | critique | dire la vraie règle et montrer les cellules atteignables |
| Jeton pris par une épingle atteinte ou morte | majeur | libérer à l'atteinte, ou le dire sur la feuille et dans le bandeau |
| Victoire de Contact sans progrès visible | critique | deux jauges : « Pression n/6 » et « Azur : N cellules » (148 b) |
| Feuilles qui restent ouvertes, texte périmé | mineur | fermer après l'action, ou rafraîchir |

**Hiérarchie.** Au Dédale, le bandeau économique (« + 10 − 4 − 2 ± 0 = + 4 », x05) occupe la place la plus lue (haut
gauche) et parle en équation ; l'objectif, plus important, est plus petit. La Menace à Carmin est bien hiérarchisée
(titre daté en gras, consigne dessous). Les épingles et le cercle d'aimant n'ont pas d'état « atteint ».

**Cohérence.** Deux grammaires d'écran (Dédale contre Carmin) ; « Appel », « épingle », « point » et « objectif »
désignent la même chose selon l'endroit ; la Citerne a deux effets écrits différents ; « ❚❚ » et « pause » en double.

**Ce qui marche.** La menace datée de Carmin (6:00 → 0:15 → « Raid en cours ») ; la bulle « première fois » qui pointe
l'objet (colonie, site mûr) ; le carnet qui commente en une ligne ; le fantôme qui montre le coût avant [Confirmer] ;
la lisibilité du corps vivant contre la carte.

## 5. Accessibilité (design:accessibility-review, WCAG 2.1 AA)

Mesures sur captures (2e centile contre 99,5e centile de luminance de la zone, formule WCAG) :

| Élément | Avant-plan | Fond | Rapport | Requis | Résultat |
|---|---|---|---|---|---|
| Carnet sur la carte (x01) | (236,229,208) | (10,15,18) | 15,3:1 | 4,5:1 | conforme |
| Aparté en italique (x12) | (236,229,208) | (9,14,17) | 15,4:1 | 4,5:1 | conforme |
| Texte de la Menace (k14) | (255,217,207) | (86,19,11) | 10,8:1 | 4,5:1 | conforme |
| Ligne grise de l'objectif (k01) | (201,193,171) | (12,13,13) | 10,8:1 | 4,5:1 | conforme |
| Panneaux sous la carte de fin (k21) | (22,21,18) | (9,9,7) | 1,1:1 | sans objet (voilé) | — |

| # | Constat | Critère | Gravité | Recommandation |
|---|---|---|---|---|
| A1 | L'Appel, la Morsure et la cible du cœur ne se font qu'au glisser ou au toucher : aucune voie clavier | 2.1.1 Clavier | majeur | curseur de visée au clavier (flèches + Entrée), Tab entre épingles |
| A2 | Refus sans message (glisser raté, mur, Morsure sans jeton) ; refus au texte faux (« Hors du corps ») | 3.3.1 Identification des erreurs | majeur | chaque refus dit quoi, pourquoi, comment réparer |
| A3 | Jauges sans légende (barre de la Lampe = distance) ; « Vigilance 8/6 » | 1.3.1 / 3.3.2 | majeur | légende courte sous chaque barre |
| A4 | Couleur seule : Azur bleu, Carmin rose, points de Carmin bleus près des épingles (k03, k14) | 1.4.1 Couleur | mineur | forme ou étiquette en plus de la teinte |
| A5 | Boutons du bas ≈ 72 × 72 px (Pouls, Lentille, Zoom, Lame, Pause) | 2.5.5 Cible | conforme | — |

Non mesuré : taille du × des bulles, ordre de tabulation, lecteur d'écran, zoom 200 %, réglage du délai (2.2.1) hors banc.

## 6. Textes d'interface (design:ux-copy) — réécritures proposées

| Où (code) | Aujourd'hui | Proposition |
|---|---|---|
| acte2.js l. 73 | Hors du corps : le cœur ne va que dans ton corps. | Trop loin : ton cœur n'atteint que les cellules éclairées. Touche l'une d'elles. |
| acte2.js l. 308 | Plus de cœur · Ton cœur de départ est mort. | Ton premier cœur est mort de faim. Un autre bat encore, mais seul le premier comptait. |
| acte1.js l. 150 | Azur : l'épargner, ou ne lui laisser aucune cellule | Azur : épargne-la quand son cœur cède, ou efface-la. Il lui reste N cellules. |
| eveil.js l. 84 / l. 358 | Objectif tenu · Durée · Pic de cellules | Azur effacée en 9:54 (ou : Azur épargnée, Humeur + 3). |
| acte1.js l. 151 | Touche le flocon caché, puis tiens le riche après la lampe | 1. Trouve le flocon caché (Curiosité aide). 2. Après la lampe, tiens le flocon riche 0:30. |
| acte1.js l. 124 | Vigilance 8/6 | Le laborantin t'observe : 8 (au-delà de 6, il agit). |
| carmin (objectif) | … à la fin de la ronde 4 | … à 0:00 (ronde 3 sur 4). |
| bulle Citerne | le P y pourrit deux fois moins vite | Une seule valeur, la même que la carte (« stock × 4 » ou « pourrit 2 × moins vite »). |
| glisser raté (absent) | rien | Pars de ton corps pour appeler. / Un mur : aucun chemin par là. |
| Morsure sans jeton (absent) | rien | Aucun Appel libre : lève une épingle d'abord. |

## 7. Au directeur : ce qui n'est pas tranché, avec proposition

1. **Densité de décision (C1, M2).** Mesure : 1,0 décision/min, 85 % d'attente. Proposition : fixer une cible de
   sprint (par exemple ≥ 3 décisions/min et ≤ 40 % d'intervalles > 30 s sur la campagne, mesurées avec les définitions
   du § 0) et l'atteindre par trois leviers à arbitrer : (a) jetons rendus à l'atteinte de l'épingle ; (b) un ordre
   composé sur l'Appel (chemin à plusieurs points, Maj+glisser pour enchaîner) ; (c) une décision de pouls récurrente
   (prélever, stocker, couper, relier) plutôt qu'un réglage unique.
2. **Nombre de points simultanés.** 2 à l'acte I, 3 à l'acte II, plafond 6 dans le code. Proposition : 3 dès Éveil,
   4 au Dédale et à Carmin, à vérifier au banc des 10 graines avant de décider.
3. **Premier contact (C2).** Proposition : offrir [Épargner] dès que la pression est visible (pas seulement à merci)
   et afficher les deux voies avec leurs compteurs ; la carte de fin dit la voie. Recouvre la décision 148 b–c en cours
   dans la file V1 : à confronter avec sa sonde avant d'écrire.
4. **Dédale (C3).** Proposition : ne pas perdre un lieu sur la mort du « cœur de départ » quand un cœur vit, ou le dire
   dès le titre du lieu et pendant la faim (« ton premier cœur meurt dans N pouls »).
5. **Carmin (C4).** Proposition : un compteur « ronde n/4 » et un seul stock affiché ; « Stock tenu » ne s'affiche que
   si la condition tient jusqu'à l'examen.
6. **Organes à l'acte I.** Le message du testeur les réclame ; le cahier ne les ouvre qu'à l'acte II. À trancher : un
   organe simple dès le Détour, ou garder la progression actuelle et le dire.
7. **Vue et glisser (M1).** Changer le geste de vue (bouton droit / touches) touche gestes.js et controle.js, communs à
   tous les lieux : à décider avant tout lot d'écran.

## 8. Limites

- Une seule partie par lieu, une graine par lieu (1, et 26 pour Carmin comme au banc d'I5-carmin-b) ; mes décisions
  ne sont pas celles d'un autre joueur ; les chiffres sont des ordres de grandeur, pas des moyennes.
- Éveil et Le détour viennent d'une session précédente de cet audit (notes-session1.txt, journal-session1.jsonl,
  captures e00–e12 et d00–d19) ; je ne les ai pas rejoués dans cette session.
- Banc : vitesse 0, temps avancé par pas de 5 s par mon pilote ; un joueur réel subit le temps continu (vitesse × 1),
  ce qui ne change pas les durées de jeu mais rend l'attente plus longue à vivre.
- Profil allégé (`profil=1&f=0&dpr=0.5`), SwiftShader : rendu moins fin que sur un vrai GPU ; aucune mesure de coût.
- Sous charge : un autre pilote (file 149 e) tournait sur la même machine.
- La lecture de `__v2` a servi à viser : un joueur réel vise moins bien, donc rate plus (M1 est une borne basse).
- Non lus faute de temps : /mnt/project-files/plasmode-v2/travail/ui-u1/ (audit-design.md, relecture-finale-2.md),
  docs/v2/j4/lot-l11-3.md et lot-l11-5.md.

## 9. Pièces

- Captures : `captures-audit/` (c* Contact, l* Lampe, x* Dédale, k* Carmin, e* Éveil, d* Détour) et le journal des
  gestes `captures-audit/journal-gestes.jsonl`.
- Notes de mesure : `outils/notes.txt`, `outils/notes-session1.txt`.
- Outils : `outils/pilote.mjs` (serveur de commande Playwright), `outils/appel`, `outils/jouer.sh`, `outils/suivre.py`.
