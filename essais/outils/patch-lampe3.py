# Patchs d'essai de La lampe, passe de conception de l'acte I (cahier du J3, § 0.8, décision 2 ; branche essais/lampe-3,
# jamais fusionnée), sur le code de b63cc08 (décision 89 du J2). Appliqué à la copie de la tâche, jamais commis dans src/.
# Variables d'environnement (aucune : le code de b63cc08, plus la mesure de F6 pendant la première lampe) :
#   F6P=x,y   F6 (gisement 6, sans tache) déplacé en (x, y) : lampe.json et la place de base de tools/verif-lampe.mjs
#             (les distances de la décision 25 ne sont plus exigées).
#   F6Q=q     F6 à q S par cellule (108 par défaut).   F6R=r  richesse10 de F6 (20 par défaut).
#   FAM=g|r   famine pendant la lampe qui brûle (piste 89 h) : sur toute cellule du joueur (g) ou sur le disque de rayon r
#             autour du centre de la lampe ; l'absorption y vaut KL/10 (KL=0 par défaut) ; les cellules de F6 en sont
#             exceptées (le garde-manger, à l'ombre) sauf FAMX=0.
#   SF6=d     Scripté (avec parade) : de la première annonce de la lampe qui brûle à son extinction, un gisement révélé non
#             tenu à d cellules au plus du point d'attente, hors du disque de la lampe (le garde-manger), est appelé (Appel
#             de gisement) dès qu'il est vu, un jeton libre ou l'épingle la plus ancienne hors du point d'attente rappelée ;
#             rappelé au plus une fois par 600 tics tant qu'il n'est pas tenu.
#   SCUR=2    Scripté (avec parade, Curiosité 1) : Curiosité 2 de l'étape 4 à l'extinction de la première lampe, puis 1.
#   SUCC=1    succession (piste 89 g) : quand aucun cœur non provisoire ne reste, le premier cœur provisoire devient cœur
#             (provisoire = 0) au lieu de la défaite « plus de cœur ».
#   APRES=t   l'objectif tenir se gagne à partir du tic t (4 320 par défaut).
#   EXPL=r    F6 ne se révèle qu'aux exploratrices : la révélation des cellules nées ne l'annonce plus ; à chaque tic, une
#             cellule exploratrice du joueur (élue, Curiosité non nulle : gExploratrice > 0) à r cellules au plus du centre de F6 l'annonce (gisementRevele).
#   OBJF6=2   la même, mais F6 touché (une cellule reliée à un cœur non provisoire) à n'importe quel tic avant la victoire.
#   SF6T=1    (avec SF6) le garde-manger continue après l'extinction tant qu'aucun gisement appelé par lui n'a été tenu.
#   OBJF6=1   l'objectif tenir de La lampe (celui qui porte « apres ») ne se gagne que si F6 a été tenu avant « apres ».
#   LDUREE=t  durée de la lampe (720 par défaut) : lampe.json (l'objectif « apres » suit : 3 600 + t, sauf APRES) et la
#             base de tools/verif-lampe.mjs.
import os, sys, json
d = sys.argv[1]
E = lambda k, v='': os.environ.get(k, v)
def sub(p, a, b):
    s = open(p).read()
    if s.count(a) != 1: raise SystemExit(f'patch introuvable dans {p} ({s.count(a)} fois) : {a[:70]}')
    open(p, 'w').write(s.replace(a, b))

v = 'tools/verif-lampe.mjs'
# -- mesure (toujours) : les tics où F6 est tenu pendant la première lampe (tEffet + 1 à tEffet + durée), et le premier
sub(v, "  if (ticTenu < 0 && org.n > 0 && gisementTenu(monde, org, gF6)) ticTenu = tic;",
       "  if (ticTenu < 0 && org.n > 0 && gisementTenu(monde, org, gF6)) ticTenu = tic;\n"
       "    if (tEffet >= 0 && tic > tEffet && tic <= tEffet + dn.dureeLampe && org.n > 0 && gisementTenu(monde, org, gF6)) { f6Lampe++; if (f6Lampe1 < 0) f6Lampe1 = tic; }")
sub(v, "  let ticGagne = null, ticRevele = -1, ticTenu = -1,", "  let f6Lampe = 0, f6Lampe1 = -1;\n  let ticGagne = null, ticRevele = -1, ticTenu = -1,")
sub(v, "    f6: { ticRevele, ticTenu, distMin }, ticEtape4,", "    f6: { ticRevele, ticTenu, distMin, lampe: f6Lampe, lampe1: f6Lampe1 }, ticEtape4,")

q = d + '/logique/lieux/lampe.json'; j = json.load(open(q)); G6 = [g for g in j['gisements'] if g['numero'] == 6][0]
if E('F6P'):
    X, Y = map(int, E('F6P').split(','))
    G6['x'], G6['y'] = X, Y
    sub(v, "place: Object.freeze([10, 43]), dureeLampe: 720 });", "place: Object.freeze([%d, %d]), dureeLampe: 720 });" % (X, Y))
    sub(v, " || !placeValide(place).tient) {", ") {")
    sub(v, "val('--place', '10,43')", "val('--place', '%d,%d')" % (X, Y))
if E('F6Q'): G6['parCellule'] = float(E('F6Q'))
if E('F6R'):
    G6['richesse10'] = int(E('F6R'))
    sub(v, "if (!entre(richesseF6, 20, 25))", "if (false && !entre(richesseF6, 20, 25))")
    sub(v, "richesseF6: Number(val('--richesseF6', 20))", "richesseF6: Number(val('--richesseF6', %s))" % E('F6R'))
    sub(v, "export const DONNEES_BASE = Object.freeze({ richesse10: 15, pasQuantite: 0, richesseF6: 20,", "export const DONNEES_BASE = Object.freeze({ richesse10: 15, pasQuantite: 0, richesseF6: %s," % E('F6R'))
if E('LDUREE'):
    t = int(E('LDUREE')); j['observateur']['lampe']['duree'] = t; j['objectif']['apres'] = 3600 + t
    sub(v, "]), dureeLampe: 720 });", "]), dureeLampe: %d });" % t)
if E('APRES'): j['objectif']['apres'] = int(E('APRES'))
json.dump(j, open(q, 'w'), ensure_ascii=False, indent=2)

o = d + '/logique/observateur.js'
if E('FAM'):
    R = -1 if E('FAM') == 'g' else int(E('FAM'))
    ex = 0 if E('FAMX') == '0' else 7   # F6 : gisement 6 du lieu, 7 du monde
    sub(o, "export function facteurAbsorption(monde, i) {\n  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;",
           "export function facteurAbsorption(monde, i) {\n"
           "  const Of = monde.etatJ2.observateur;\n"
           "  if (Of.famOn === 1 && monde.gisement[i] !== %d) {\n"
           "    if (%d < 0) return %s;\n"
           "    const Lf = monde.L, dx = i %% Lf - Of.famX, dy = ((i / Lf) | 0) - Of.famY;\n"
           "    if (dx * dx + dy * dy <= %d) return %s;\n"
           "  }\n"
           "  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;" % (ex, R, int(E('KL', '0')) / 10, R * R, int(E('KL', '0')) / 10))
    sub(o, "  if (O.forme === 1 && O.sansIntervention !== 1) {\n    for (let r = 0; r < An.length; r++) { const a = An[r]; if (a.genre === 2 && a.etat === 1 && tic > a.tEffet && tic <= a.fin) brulerDisque(monde, O, org, a); }",
           "  O.famOn = 0;\n  if (O.forme === 1 && O.sansIntervention !== 1) {\n    for (let r = 0; r < An.length; r++) { const a = An[r]; if (a.genre === 2 && a.etat === 1 && tic > a.tEffet && tic <= a.fin) { brulerDisque(monde, O, org, a); O.famOn = 1; O.famX = a.cx; O.famY = a.cy; } }")

if E('EXPL'):
    fx, fy = (G6['x'], G6['y'])
    sol = d + '/logique/sol.js'; t = open(sol).read()
    a = "ng += (g !== 0) & ((rp[g] & bit) === 0);"
    if t.count(a) != 2: raise SystemExit('patch EXPL : révélation introuvable')
    open(sol, 'w').write(t.replace(a, "ng += (g !== 0) & (g !== 7) & ((rp[g] & bit) === 0);"))
    sub(o, "  // relevé du sol (tous nutriments) de chaque cellule du joueur\n",
           "  { const rp = monde.etat.gisementsReveles, bit = 1 << (org.id - 1);\n"
           "    if (rp.length > 7 && (rp[7] & bit) === 0 && org.P.gExploratrice > 0) for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.elu[i] === 0) continue; const dx = i %% monde.L - %d, dy = ((i / monde.L) | 0) - %d; if (dx * dx + dy * dy <= %d) { rp[7] |= bit; publier(monde, 'gisementRevele', { gisement: 7, org: org.id }); break; } } }\n"
           "  // relevé du sol (tous nutriments) de chaque cellule du joueur\n" % (fx, fy, int(E('EXPL')) ** 2))
if E('OBJF6') == '2':
    # (variante 2 : F6 touché, une cellule reliée à un cœur non provisoire, à n'importe quel tic avant la victoire)
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;\n    if (tenu && (o.apres",
        "    if (o.apres !== undefined && monde.travail.lieuCompte[7] > 0) monde.travail.f6vu = 1;\n"
        "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && (o.apres === undefined || monde.travail.f6vu === 1);\n    if (tenu && (o.apres")
if E('OBJF6') == '1':
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;\n    if (tenu && (o.apres",
        "    if (o.apres !== undefined && monde.travail.lieuTenu[7] !== 0 && tic < o.apres) monde.travail.f6vu = 1;\n"
        "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && (o.apres === undefined || monde.travail.f6vu === 1);\n    if (tenu && (o.apres")

p = d + '/interface/automates/politique-lampe.js'
if E('SF6') or E('SCUR'):
    sub(p, "depart: null, disque: null, attente: null, audela: null, eteinte: false,",
           "depart: null, disque: null, attente: null, audela: null, eteinte: false, gm: [],")
if E('SF6'):
    D = int(E('SF6'))
    sub(p, "  // 1 bis. tenue (décision 88 b) : le corps loin de la cible",
        "  // (essai SF6) le garde-manger : de la première annonce à l'extinction, un gisement révélé non tenu près du point d'attente\n"
        "  if (memoire.parade && memoire.attente !== null && (!memoire.eteinte || (%s && !memoire.gmFait))) {\n"
        "    const G = vue.gisements, at = memoire.attente, dq = memoire.disque;\n"
        "    for (let r = 0; r < GI_LIGNES; r++) {\n"
        "      const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] < 0) continue;\n"
        "      if (tenuDe(G[b + GI_TENU_RAYON]) === 1) { for (let q = 0; q < memoire.gm.length; q += 3) if (memoire.gm[q] === G[b + GI_X] && memoire.gm[q + 1] === G[b + GI_Y]) memoire.gmFait = true; continue; }\n"
        "      const gx = G[b + GI_X], gy = G[b + GI_Y];\n"
        "      if (Math.hypot(gx - at.x, gy - at.y) > %d || Math.hypot(gx - dq.x, gy - dq.y) <= dq.r + 2) continue;\n"
        "      let k = -1; for (let q = 0; q < memoire.gm.length; q += 3) if (memoire.gm[q] === gx && memoire.gm[q + 1] === gy) k = q;\n"
        "      if (k >= 0 && vue.tic - memoire.gm[k + 2] < APPEL_VAIN) continue;\n"
        "      if (epinglee(vue, gx, gy)) continue;\n"
        "      if (libres <= 0) {\n"
        "        const Ep = vue.epingles; let pm = -1, t0 = 0;\n"
        "        for (let pp = 0; pp < EP_LIGNES; pp++) { const e = pp * EP_LARGEUR; if (Ep[e + EP_NUMERO] === VIDE || (Ep[e + EP_X] === at.x && Ep[e + EP_Y] === at.y)) continue; if (pm < 0 || Ep[e + EP_T0] < t0) { pm = pp; t0 = Ep[e + EP_T0]; } }\n"
        "        if (pm < 0) break;\n"
        "        const nn = Ep[pm * EP_LARGEUR + EP_NUMERO]; lever(memoire.suivi, nn); sortie.push({ type: 'rappeler', epingle: nn }); libres++;\n"
        "      }\n"
        "      if (k >= 0) memoire.gm[k + 2] = vue.tic; else memoire.gm.push(gx, gy, vue.tic);\n"
        "      sortie.push({ type: 'appeler', x: gx, y: gy, typeAppel: 'gisement' }); libres--;\n"
        "      break;\n"
        "    }\n"
        "  }\n"
        "  // 1 bis. tenue (décision 88 b) : le corps loin de la cible" % ('true' if E('SF6T') == '1' else 'false', D))
    sub(p, "  AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_CIBLE, AN_CX, AN_CY, AN_LARGEUR, AN_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES,",
           "  AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_CIBLE, AN_CX, AN_CY, AN_LARGEUR, AN_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, EP_T0,")
if E('SCUR'):
    sub(p, "  memoire.etape4 = true;\n  sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_FAIBLE });",
           "  memoire.etape4 = true;\n  sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_FAIBLE });\n"
           "  if (memoire.parade && memoire.curiosite === 1 && memoire.attente !== null) { sortie.push({ type: 'regler', parametre: 'curiosite', valeur: %s }); memoire.scur = true; }" % E('SCUR'))
    sub(p, "    memoire.eteinte = true;\n", "    memoire.eteinte = true;\n    if (memoire.scur) sortie.push({ type: 'regler', parametre: 'curiosite', valeur: 1 });\n")

if E('SUCC') == '1':
    sub(d + '/logique/lieux/regle.js', "  if (coeur === 0) { perdre(monde, L, 'plusDeCoeur'); return; }",
        "  if (coeur === 0) for (let h = 0; h < cs.length; h++) if (cs[h].provisoire === 1) { cs[h].provisoire = 0; coeur = 1; break; }\n"
        "  if (coeur === 0) { perdre(monde, L, 'plusDeCoeur'); return; }")
print('patchs :', ' '.join(k + '=' + E(k) for k in ['F6P', 'F6Q', 'F6R', 'FAM', 'KL', 'FAMX', 'SF6', 'SCUR', 'SUCC', 'APRES', 'LDUREE', 'EXPL', 'OBJF6', 'SF6T'] if E(k)) or 'aucun')
