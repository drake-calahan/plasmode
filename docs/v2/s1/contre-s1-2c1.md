# Contre-épreuve de la tâche S1-2c1, « la barre d'ordres » (décision 161, première moitié)

Agent des contre-épreuves, qui n'a écrit aucun commit de S1-2c1. Tête éprouvée : `claude/barre-ordres` = bb519178 ; base fbbbab49. Copie
propre : `/tmp/contre-s1-2c1` ; les mutations et le rejeu de l'historique se jouent dans des copies jetables. Tout est joué **sous charge**
(4 cœurs partagés, `nice -n 19`). Aucune mesure de temps.

**Verdict : renvoyé**, pour trois défauts majeurs. Les chiffres du rapport se reproduisent ; ce qui manque est dans les états qu'il ne mesure pas.

- **D1** : [D'abord] sur une épingle déjà « d'abord » : la bulle dit « Servir d'abord », l'ordre part, et la priorité est **ôtée**, sans un mot.
- **D2** : la question « Remplacer quelle épingle ? » d'un Appel, d'un Tenir ou d'un D'abord **se perd sans un mot** quand Azur tombe à merci
  ou que la pioche s'ouvre. Le critère 1 dit le contraire.
- **D3** : une Route tracée ou posée fait allouer **248 octets de plus par image**. Le critère « aucune de plus » n'a été mesuré que sans Route.

## 1. Les critères, rejoués

| Point | Constat | Verdict |
|---|---|---|
| 161-1, table état × geste, un essai par case, forme d'avant citée | 7 gestes × 11 états, 43 essais sur 43 ; table et forme d'avant en tête de `controle.js` | tenu |
| **161-1, « aucun état ne perd un ordre sans un mot »** | faux quand l'écran s'ouvre de lui-même sur une question (D2) | **non reproduit** |
| 161-2, aucune case qui bouge, cases ≥ 54 px (72 à 1 400), 0 panneau coupé | sonde rejouée du début à la fin aux deux lieux, trois tailles, 45 et 72 relevés : cases de 72, 56 et 56 px, 0 qui bouge, 0 coupé, 0 qui défile, 0 erreur de console ; identique au relevé, au pixel | tenu |
| 161 (i), le disque au-dessus de la barre | 0 cellule sous la barre, vue entière ; la croix mène la plus basse au-dessus, au plus fort zoom | tenu |
| 161-3, S1-18 | gestes rejoués : Premier contact à 1400 × 966, 29 ordres sur 29 ; Le détour à 369 × 905, 23 sur 23 ; mêmes comptes et mêmes commandes qu'au relevé. Le relevé recompté : 156 sur 156 aux six tables | tenu, réserve ci-dessous |
| **161 (b), l'écran montre avant ce que l'ordre fera** | vrai partout où j'ai visé, sauf D1 | **non reproduit** |
| 161 (a, c, e, f, g, j) | lus dans le code, dans les essais et sur cinq captures (1400, 823, 369) | tenu |
| Une case, une ligne de données | `CASES` d'`ordres.js` ; le contrôle ne garde de cas que pour l'esquisse de la Route et pour les touches T et F, dont la règle est plus ancienne | tenu |
| Scriptés et automates à l'écran | 59 essais sur 59 | tenu |
| **Allocations par image : aucune de plus** | sans Route : 90,5 contre 90,7, 92,5 contre 92,5, et 107,2 contre 107,4, 78,3 contre 78,3 la question ouverte, comme au rapport. **Avec une Route : 35 contre 283** (D3) | **non reproduit** |
| 160 (e), `feuille.leve` ôté, `prendJeton` pour tout ordre | lu ; essai 160 (a), 161 | tenu |
| Aucun fichier de la logique ni donnée d'un lieu | `git diff --stat fbbbab49..bb519178 -- src/logique` : vide | tenu |
| Suite complète (CI) | journaux relus par `gh api`. Run 51578908684, au commit bb519178 : 3 196 essais, 3 190 réussis, 6 échecs (651, 652, 824, 826, 827, 2957), la dette nommée seule. Run 51573584536 : les mêmes. Run 51569420594 : la fumée des mutations en plus (2637), comme dit | tenu |
| `npm run verifier` | code 0, 248 fichiers | tenu |

**La réserve de S1-18** (une Route de trois jalons prend 5 gestes) est juste : le critère donne à la Route son propre seuil, 6 pour quatre jalons.
Au directeur s'il veut l'autre lecture ; Maj tenue la donne déjà en 3 gestes.

## 2. Essais avant le code

Aucun commit d'essais ne touche `src/`. Les 26 commits portent les deux lignes de fin.

| Essais | Joués à leur commit |
|---|---|
| bf15ceab | les deux fichiers ne se chargent pas (modules absents) ; avec des bouchons : 1 réussi et 38 échecs, 1 et 14, comme au rapport |
| 8a76e51d, 5b7e3cc9 | 4 échecs, puis 5 (les 4 et le neuf) |
| 98ca06c6 ; ec075f4c ; f16d151a | 3 ; 1 ; 2 |
| aa9aacf6 ; b34e34f9 ; 49adfb88 | 2 ; 2 ; 1 |
| 240173dc, b8b378c2 | 1, puis 2 (le premier et le neuf) |
| b5c76462 (la fumée) | 2 |

Au rapport, « 6 ; 1 » (5b7e3cc9) et « 27 ; 1 » (b8b378c2) sont comptés avec le code du premier essai déjà écrit, pas à ces commits.
fcc495e3 et 9acbf79d retouchent des essais neufs dans le commit du code : ils les resserrent, aucun n'est affaibli.

## 3. Mutations

`tools/sondes/mutations-s2c1.mjs` : **61 sur 61 prises**. Les 50 sondes `mutations-*.mjs --verifier` : code 0.

Les miennes, 14, chacune contre huit fichiers d'essais au plus (159 essais) : 7 prises, 7 survivent.

| Mutation | Sort |
|---|---|
| X1, X3, X15 (signe) : la croix monte quand la flèche descend ; le jeu du dernier jalon inversé ; la marge du bas négative | prises |
| X5, X6 (ordre) : la question fermée avant que son mot soit choisi ; [Tenir] qui prend l'Appel avant l'épingle du flocon | prises |
| X8, X10 (oubli d'état) : le jalon refusé gardé après un jalon accepté ; « d'abord » perdu quand la question remplace une épingle | prises |
| **X4 (ordre) : les tracés d'ordre par-dessus les étiquettes** | **survit** |
| X2 (signe) : la vue qui suit la croix pendant que la caméra bouge | survit |
| X7, X9 (oubli) : le jalon refusé reste après l'ordre, ou après Retour arrière | survivent |
| X11, X12, X13 (oubli) : « d'abord » dû jamais oublié ; le bout du trait gardé après la Lame ; Maj perdue avec la fenêtre | survivent |

X7, X9, X11, X12 et X13 changent ce que le joueur voit ou envoie (joué sur le banc des essais).

## 4. Défauts

Les scripts se lancent à la racine du dépôt, par `node --input-type=module -e "…"`.

**D1, majeur : la bulle dit l'inverse de ce que l'ordre fait.** `src/interface/ordres.js`, `viserDabord`.
« D'abord » donné à l'épingle qui l'a déjà le retire (`prioriserEpingle` ; cahier S1 § 2.2). Le champ 50 le dit à l'écran (`OR_DABORD`), et
`viserDabord` ne le lit pas : même bulle, même ligne d'aide, aucun message. De même sur le flocon de cette épingle. La bascule date de
S1-1 ; ce qui est neuf, c'est la bulle, dont l'en-tête promet « l'écran montre avant ce qu'il fera après ».
Vu aussi sur une vraie partie (Premier contact, graine 1) : deux fois la bulle « Servir d'abord », priorité posée, puis ôtée.

```js
import { banc, EPINGLE } from './tests/aides/ordres-s2c1.mjs'; import * as F from './src/logique/trame-format.js';
const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = 1; l[F.OR_DABORD] = 1; l[F.OR_SERVIE] = 1;
const b = banc({ monde: { s1: { ordres: [l] } } }); b.ordre('dabord'); b.survol(EPINGLE); console.log(b.etat().visee.mot);
b.clic(EPINGLE); console.log(b.soumis, b.ligne());   // Servir d'abord ; [{ type: 'prioriser', epingle: 3 }] null
```

Attendu : la bulle dit que l'épingle passe déjà d'abord et ce que le toucher fera (l'ôter, ou rien : au directeur) ; un essai avec `OR_DABORD` à 1.

**D2, majeur : une question ouverte se perd sans un mot.** `src/interface/controle.js`, `quitterQuestion`, appelé par `trameJ2` (l. 1345 et 1365).
La Route est rendue et l'écran le dit (`routeGardee`). L'Appel, Tenir et D'abord disparaissent : ni commande, ni message, même quand un jeton se
libère ensuite. Le silence existait avant ce lot (`question = null`), mais le critère 1 et l'en-tête de `controle.js` (l. 47) disent
qu'il n'y en a plus, et aucun essai ne couvre un état qui s'ouvre de lui-même.
Vu sur une vraie partie : Premier contact, graine 1, journal de `tests/donnees/j2-contact-g1.json` ; question ouverte au tic 4 010, Azur à merci au
tic 4 011, la feuille Traiter s'ouvre, la question a disparu, message vide.

```js
import { banc, DEPART, NU, PIOCHE_OUVERTE } from './tests/aides/ordres-s2c1.mjs'; const plein = { jetons: { libres: 0 } };
const b = banc({ monde: plein }); b.glisser(DEPART, NU); console.log(b.etat().question);
b.trame(plein, PIOCHE_OUVERTE); b.trame(plein, null, 3); console.log(b.etat().question, b.soumis, b.ligne());   // null [] null
```

Attendu : la question revient après la carte ou la feuille, ou l'écran dit « Ordre annulé » (`questionFermee` existe) ; un essai par ouverture.

**D3, majeur : une Route à l'écran alloue 248 octets de plus par image.** `src/interface/trace-ordres.js`, `ordresDans`.
Un dessin complet passe de 35 à 283 octets dès qu'un jalon ou un chemin se trace, Route posée comprise, contre 35 à la base sur la même
trame. La limite sans panneau est 96 (`tests/ecran-allocations.test.mjs`). L'échantillonneur de V8 les donne tous à `ordresDans`, où deux fonctions
(`jalon`, `chemin`) naissent à chaque image. Ni l'essai ni la table du § 3.3 du rapport n'ont de Route ni d'ordre armé.
Lancer : `node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 d3.mjs [route]` ; sans Route 49 octets, avec 297.

```js
import v8 from 'node:v8'; import { banc, JALONS } from './tests/aides/ordres-s2c1.mjs'; import { creerLentilles } from './src/interface/lentilles.js';
const b = banc(); if (process.argv[2]) { b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); }
const ctx = {}, mesure = { width: 7 }, rien = () => {}; ctx.measureText = () => mesure;
for (const m of 'setTransform clearRect fillRect strokeRect beginPath arc fill stroke moveTo lineTo quadraticCurveTo closePath save restore setLineDash fillText strokeText translate rotate scale clip rect roundRect'.split(' ')) ctx[m] = rien;
const L = creerLentilles({ toile: { getContext: () => ctx, width: 823, height: 707, style: {} }, densite: () => 1 });
const etat = { ...b.etat(), visee: null }, o = { largeur: 823, hauteur: 707, u1: true, echelle: 1, eviter: [], eviterRessenti: [] };
const jeunes = () => v8.getHeapSpaceStatistics().find(e => e.space_name === 'new_space').space_used_size;
const dessiner = n => { for (let k = 0; k < n; k++) L.dessiner(b.vue, etat, b.camera, o); };
dessiner(8000); gc(); dessiner(300); const a = jeunes(); dessiner(2000); console.log((jeunes() - a) / 2000, 'octets par dessin');
```

Attendu : aucun octet de plus avec une Route posée, tracée ou en attente ; une variante « Route » dans `tests/aides/allocations-ecran.mjs`.

**m1, mineur : à la pause, [D'abord] ou [Tenir] sur un flocon déjà appelé prend un second jeton.** `src/interface/controle.js`, `donner`.
`viser` ne regarde que les épingles de la trame ; un Appel soumis à la pause n'y est pas encore. Le toucher au repos le sait (« Un Appel part
déjà vers ce flocon », 157 b), pas l'ordre armé. Vu sur une vraie partie (Premier contact, graine 1, tic 161) : flocon touché, puis [D'abord] et le
même flocon ; trois tics après, deux épingles en (34, 34) et 0 jeton libre sur 2.
Reproduire : `banc({ monde: { jetons: { libres: 2 } } })`, `clic(FLOCON)`, `ordre('dabord')` ou `ordre('tenir')`, `clic(FLOCON)` : deux `appeler`.
Attendu : l'Appel qui part reçoit l'ordre, comme T juste après le relâcher ; à corriger avec D1.

**m2, mineur : sept règles sans essai qui les garde** (§ 3). Le code est juste. X4 d'abord : l'essai « un tracé d'ordre passe sous les étiquettes, jamais
dessus » (`tests/barre-s2c1.test.mjs`) compare la première étiquette au premier trait de toute la toile, qui n'est pas celui d'un ordre. Il
reste vert quand les ordres se tracent en dernier.
Attendu : comparer au dernier trait de l'ordre ; un essai pour X2, X7, X9, X11, X12 et X13.

## 5. Ce que je n'ai pas rejoué

Les quatre autres tables de gestes (Premier contact à 823 et 369, Le détour à 1400 et 823) : recomptées dans le relevé, pas rejouées. Les captures : cinq
regardées sur 33. Les fenêtres « relevées à la main » du § 3.2 du rapport.
