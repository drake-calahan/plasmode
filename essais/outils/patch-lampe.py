# Patchs d'essai (copie jetable, décision 89 en préparation) sur le code de la décision 88. Variables d'environnement :
#   ABRI=0 : pas de paillasse ; ABRI=x,y,r : paillasse déplacée.
#   AVANCE=chute|annonce|lampe : défaut de l'option avance du Scripté ; 'chute' : l'étape 4 au tic d'effet de la première
#     lampe (sans lampe, 4 200).
#   FU=n : fu10 de la lampe (entretien × n/10).  KL=n : absorption10.
#   TENUE=0 : sans l'étape de tenue.
import os, sys, json
d = sys.argv[1]
E = lambda k, v='': os.environ.get(k, v)
def sub(p, a, b):
    s = open(p).read()
    if s.count(a) != 1: raise SystemExit(f'patch introuvable dans {p}: {a[:60]}')
    open(p, 'w').write(s.replace(a, b))
q = d + '/logique/lieux/lampe.json'; j = json.load(open(q)); L = j['observateur']['lampe']
if E('ABRI') == '0': del L['abri']
elif E('ABRI'): x, y, r = map(int, E('ABRI').split(',')); L['abri'] = {'x': x, 'y': y, 'rayon': r}
if E('FU'): L['fu10'] = int(E('FU'))
if E('KL'): L['absorption10'] = int(E('KL'))
json.dump(j, open(q, 'w'), ensure_ascii=False, indent=2)
p = d + '/interface/automates/politique-lampe.js'
sub(p, "AN_GENRE, AN_T_ANNONCE, AN_FIN,", "AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_T_EFFET,")
sub(p, "AVANCES = Object.freeze(['annonce', 'lampe', 0, 5400]);", "AVANCES = Object.freeze(['annonce', 'lampe', 'chute', 0, 5400]);")
sub(p, "export function creerMemoireLampe({ curiosite = 1, avance = 'annonce', parade = true } = {}) {",
       "export function creerMemoireLampe({ curiosite = 1, avance = '%s', parade = true } = {}) {" % E('AVANCE', 'annonce'))
sub(p, "pioche: false, appels: [] };", "pioche: false, appels: [], effet: -1 };")
sub(p, "    if (memoire.finLampe < 0) memoire.finLampe = A[b + AN_FIN];", "    if (memoire.finLampe < 0) { memoire.finLampe = A[b + AN_FIN]; memoire.effet = A[b + AN_T_EFFET]; }")
sub(p, "      : memoire.finLampe >= 0 ? memoire.avance === 'annonce' || suivant >= memoire.finLampe : suivant >= TIC_SANS_LAMPE;",
       "      : memoire.finLampe >= 0 ? memoire.avance === 'annonce' || (memoire.avance === 'chute' ? suivant >= memoire.effet : suivant >= memoire.finLampe) : suivant >= TIC_SANS_LAMPE;")
if E('TENUE') == '0':
    sub(p, "  if (memoire.etape4 && memoire.riche !== null && libres > 0 && distances[", "  if (false && memoire.etape4 && memoire.riche !== null && libres > 0 && distances[")
v = 'tools/verif-lampe.mjs'
sub(v, "  sansParade: { automate: 'scripte', options: { parade: false } },",
       "  sansParade: { automate: 'scripte', options: { parade: false } },\n  annonce: { automate: 'scripte', options: { avance: 'annonce' } },\n  chute: { automate: 'scripte', options: { avance: 'chute' } },")
# LAMPEG=r : la lampe tombe sur les cellules du joueur à distance ≤ r du centre du gisement le plus extrait de la ronde
# (au lieu des deux octants) ; sans extraction sur un gisement, les octants.
if E('LAMPEG'):
    o = d + '/logique/observateur.js'
    sub(o, """    const lampe = monde.lampe, liste = org.liste, fu = O.fu10, ax = O.abriX, ay = O.abriY, r2 = O.abriR * O.abriR; let n = 0;
    for (let k = 0; k < org.n; k++) {""", """    const lampe = monde.lampe, liste = org.liste, fu = O.fu10, ax = O.abriX, ay = O.abriY, r2 = O.abriR * O.abriR; let n = 0;
    const Gx = A.gisements; let gb = -1, vb = 0; for (let g = 1; g < Gx.length; g++) if (Gx[g] > vb) { vb = Gx[g]; gb = g; }
    let sx = 0, sy = 0, sn = 0; if (gb > 0) for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === gb) { sx += i % L; sy += (i / L) | 0; sn++; }
    const RG = RGV, gx = sn > 0 ? sx / sn : -1, gy = sn > 0 ? sy / sn : -1;
    for (let k = 0; k < org.n; k++) {
      if (gx >= 0) { const i = liste[k], ex = i % L - gx, ey = ((i / L) | 0) - gy; if (ex * ex + ey * ey <= RG * RG) { lampe[i] = fu; n++; } continue; }""".replace('RGV', E('LAMPEG')))
# TN=n : l'objectif tenir demande n cellules sur le gisement (au lieu de 8, le seuil de tenu).
if E('TN'):
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;",
        "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.lieuCompte[o.gisement + 1] >= %s;" % E('TN'))
# SCELLE=t : F3 (gisement 3 du lieu, 4 du monde) sous couvercle : absorption nulle sur ses cellules avant le tic t.
if E('SCELLE'):
    sub(d + '/logique/observateur.js', "  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;",
        "  if (monde.gisement[i] === 4 && monde.tic < %s) return 0;\n  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;" % E('SCELLE'))
# OBJ2=1 : l'objectif tenir demande F3 et F6 tenus ensemble (gisements 4 et 7 du monde).
if E('OBJ2') == '1':
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;",
        "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.lieuTenu[7] !== 0;")
# CUR=n : Curiosité par défaut du Scripté.
if E('CUR'):
    sub(p, "export function creerMemoireLampe({ curiosite = 1,", "export function creerMemoireLampe({ curiosite = %s," % E('CUR'))
# F6P=x,y : F6 déplacé (place de base de l'outil, sans les distances de la décision 25).
if E('F6P'):
    X, Y = E('F6P').split(',')
    sub(v, "place: Object.freeze([10, 43]), dureeLampe: 720 });", "place: Object.freeze([%s, %s]), dureeLampe: 720 });" % (X, Y))
    sub(v, " || !placeValide(place).tient) {", ") {")
    sub(v, "val('--place', '10,43')", "val('--place', '%s,%s')" % (X, Y))
# OBJ3=1 : l'objectif tenir F3 ne se gagne que si F6 a été tenu au moins une fois avant (gisement 7 du monde).
if E('OBJ3') == '1':
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;",
        "    if (monde.travail.lieuTenu[7] !== 0) monde.travail.f6vu = 1;\n    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.f6vu === 1;")
# BRULE=r : la lampe brûle. À la chute, le centre du gisement le plus extrait de la ronde est visé (sans extraction : pas
# de brûlure) ; tant que la lampe est allumée, chaque tic, les cellules du joueur à distance ≤ r de ce centre, hors
# paillasse et hors cœur, sortent du monde (comme au scalpel). Les octants affamés restent.
# BRULEF3=1 (avec BRULE=r) : la lampe brûle toujours F3 (gisement 4 du monde), quelle que soit l'extraction.
if E('BRULE'):
    o = d + '/logique/observateur.js'
    sub(o, "import { champ, publier, retirer } from './monde.js';", "import { champ, publier, retirer } from './monde.js';\nconst BRULEF3 = %s;" % ('true' if E('BRULEF3') == '1' else 'false'))
    sub(o, """    publier(monde, 'intervention', { genre: 2, cellules: n, matiere: 0 });""",
        """    { const Gx = A.gisements; let gb = -1, vb = 0; for (let g = 1; g < Gx.length; g++) if (Gx[g] > vb) { vb = Gx[g]; gb = g; }
      if (BRULEF3) gb = 4;
      let sx = 0, sy = 0, sn = 0; if (gb > 0) for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === gb) { sx += i % L; sy += (i / L) | 0; sn++; }
      O.bx = sn > 0 ? sx / sn : -1; O.by = sn > 0 ? sy / sn : -1; O.bfin = a.fin; }
    publier(monde, 'intervention', { genre: 2, cellules: n, matiere: 0 });""")
    sub(o, """  if (org === undefined) return;
  // relevé du sol (tous nutriments) de chaque cellule du joueur""", """  if (org !== undefined && O.bx !== undefined && O.bx >= 0 && tic <= O.bfin && O.sansIntervention !== 1) {
    const L = monde.L, RB = %s, ax = O.abriX, ay = O.abriY, r2 = O.abriR * O.abriR, zone = [];
    for (let k = 0; k < org.n; k++) {
      const i = org.liste[k], x = i %% L, y = (i / L) | 0, ex = x - O.bx, ey = y - O.by;
      if (ex * ex + ey * ey > RB * RB) continue;
      const dx = x - ax, dy = y - ay; if (ax >= 0 && dx * dx + dy * dy <= r2) continue;
      if (!estCoeur(org, i)) zone.push(i);
    }
    const P = org.P, K = monde.K, sorti = monde.etatJ2.sorti, cu = org.etat.cumul;
    for (const i of zone) {
      if (monde.proprio[i] !== org.id) continue;
      const mi = monde.m[i], vi = monde.vol[i], delie = monde.tDelie[i] >= 0;
      for (let k = 0; k < K; k++) {
        const q = P.composition[k] * mi + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
        sorti[k] += q; cu.pertes[k] += q; if (delie) cu.pertesDelie[k] += q;
      }
      retirer(monde, i); org.etat.mortes++;
    }
  }
  if (org === undefined) return;
  // relevé du sol (tous nutriments) de chaque cellule du joueur""" % E('BRULE'))
# Variante 'lampe' : l'étape 4 à la fin de la première lampe.
sub(v, "  chute: { automate: 'scripte', options: { avance: 'chute' } },", "  chute: { automate: 'scripte', options: { avance: 'chute' } },\n  lampe: { automate: 'scripte', options: { avance: 'lampe' } },")
# PAILL=x,y : le Scripté (parade) s'abrite à la paillasse (x, y) de l'étape 4 à la fin de la première lampe, puis vise la
# tache riche ; l'épingle de la paillasse n'est pas rappelée par l'étape 3 et l'est à la fin de la lampe.
if E('PAILL'):
    X, Y = E('PAILL').split(',')
    sub(p, "pioche: false, appels: [], effet: -1 };", "pioche: false, appels: [], effet: -1, abri: parade ? { x: %s, y: %s } : null, abriFini: false };" % (X, Y))
    sub(p, """function avancer(vue, sortie, memoire, libres) {
  memoire.etape4 = true;
  sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_FAIBLE });
  if (memoire.riche === null) return libres;
  const c = appelOuRemplacement(vue, memoire.suivi, memoire.riche.x, memoire.riche.y, 'etendue', libres, true);""",
    """function cibleDe(memoire, tic) { return memoire.abri !== null && !memoire.abriFini && (memoire.finLampe < 0 || tic + 1 < memoire.finLampe) ? memoire.abri : memoire.riche; }
function avancer(vue, sortie, memoire, libres) {
  memoire.etape4 = true;
  sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_FAIBLE });
  if (memoire.riche === null) return libres;
  const cb = cibleDe(memoire, vue.tic);
  const c = appelOuRemplacement(vue, memoire.suivi, cb.x, cb.y, 'etendue', libres, true);""")
    sub(p, """  // 1 bis. tenue (décision 88 b) : le corps loin du centre de la tache riche et aucune épingle à ce centre
  if (memoire.etape4 && memoire.riche !== null && libres > 0 && distances[memoire.riche.y * vue.W + memoire.riche.x] > TENUE_DISTANCE) {
    const E = vue.epingles, { x, y } = memoire.riche;""",
    """  // 0. fin de la lampe : l'épingle de la paillasse rappelée, la tache riche visée
  if (memoire.abri !== null && !memoire.abriFini && memoire.finLampe >= 0 && vue.tic + 1 >= memoire.finLampe) {
    memoire.abriFini = true;
    const E0 = vue.epingles;
    for (let p = 0; p < EP_LIGNES; p++) { const e = p * EP_LARGEUR, n = E0[e + EP_NUMERO]; if (n !== VIDE && E0[e + EP_X] === memoire.abri.x && E0[e + EP_Y] === memoire.abri.y) { lever(memoire.suivi, n); sortie.push({ type: 'rappeler', epingle: n }); libres++; } }
    if (memoire.etape4 && memoire.riche !== null && libres > 0) { sortie.push({ type: 'appeler', x: memoire.riche.x, y: memoire.riche.y, typeAppel: 'etendue' }); libres--; }
  }
  // 1 bis. tenue (décision 88 b) : le corps loin du centre de la tache riche et aucune épingle à ce centre
  const cbT = memoire.riche === null ? null : cibleDe(memoire, vue.tic);
  if (memoire.etape4 && cbT !== null && libres > 0 && distances[cbT.y * vue.W + cbT.x] > TENUE_DISTANCE) {
    const E = vue.epingles, { x, y } = cbT;""")
    sub(p, """      if (n === VIDE || !((A[b + AN_CIBLE] >> octant(E[e + EP_X] - A[b + AN_CX], E[e + EP_Y] - A[b + AN_CY])) & 1)) continue;""",
    """      if (n === VIDE || !((A[b + AN_CIBLE] >> octant(E[e + EP_X] - A[b + AN_CX], E[e + EP_Y] - A[b + AN_CY])) & 1)) continue;
      if (memoire.abri !== null && E[e + EP_X] === memoire.abri.x && E[e + EP_Y] === memoire.abri.y) continue;""")
    sub(p, "  const ecarte = memoire.parade ? (x, y) =>", "  const ecarte = memoire.parade && !(memoire.abri !== null && memoire.abriFini) ? (x, y) =>")
    sub(p, """  if (memoire.etape4 && memoire.pousserEnAttente && libres > 0 && memoire.riche !== null) {
    const p = epingleLaPlusProche(vue, memoire.riche.x, memoire.riche.y);""",
    """  if (memoire.etape4 && memoire.pousserEnAttente && libres > 0 && memoire.riche !== null) {
    const cbP = cibleDe(memoire, vue.tic);
    const p = epingleLaPlusProche(vue, cbP.x, cbP.y);""")
# Variantes 'ruee' (étape 4 au tic 0, sans parade : droit sur la tache riche) et 'abri0' (étape 4 au tic 0, avec parade).
sub(v, "  lampe: { automate: 'scripte', options: { avance: 'lampe' } },", "  lampe: { automate: 'scripte', options: { avance: 'lampe' } },\n  ruee: { automate: 'scripte', options: { avance: 0, parade: false } },\n  abri0: { automate: 'scripte', options: { avance: 0 } },")
# BRULECOEUR=1 : la brûlure n'épargne pas les cœurs.
if E('BRULECOEUR') == '1':
    sub(d + '/logique/observateur.js', "      if (!estCoeur(org, i)) zone.push(i);", "      zone.push(i);")
# BRULECOUL=w,y1,y2 (avec BRULE) : la brûlure vise le chemin direct, les cellules de |x − 57| ≤ w et y1 ≤ y ≤ y2.
if E('BRULECOUL'):
    w, y1, y2 = E('BRULECOUL').split(',')
    sub(d + '/logique/observateur.js', "      if (ex * ex + ey * ey > RB * RB) continue;", "      if (!(Math.abs(x - 57) <= %s && y >= %s && y <= %s)) continue;" % (w, y1, y2))
# BRULECIC=1 (avec BRULE) : les cases brûlées portent une cicatrice de 360 tics à l'extinction de la lampe (rien n'y naît).
if E('BRULECIC') == '1':
    o = d + '/logique/observateur.js'
    sub(o, "const BRULEF3 = ", "const CIC = %s, BRULEF3 = " % E('CIC', '360'))
    sub(o, "      retirer(monde, i); org.etat.mortes++;\n    }\n  }", "      retirer(monde, i); org.etat.mortes++;\n      (O.brule || (O.brule = new Uint8Array(monde.N)))[i] = 1;\n    }\n  }\n  if (O.brule && O.bfin !== undefined && tic > O.bfin && tic <= O.bfin + CIC && (tic - O.bfin - 1) % 300 === 0) { const fin = Math.min(tic + 360, O.bfin + 1 + CIC), f16 = (fin & 0xffff) || 1, der = tic + 300 > O.bfin + CIC; for (let i = 0; i < monde.N; i++) if (O.brule[i]) { monde.cicatrice[i] = f16; if (der) O.brule[i] = 0; } }")
# (PAILL, suite) après la lampe : le gisement révélé le plus proche du centre de la tache riche, appelé (type gisement)
# tant qu'il n'est pas tenu et qu'aucune épingle n'est posée à son centre.
if E('PAILL'):
    sub(p, "  GENRES_ANNONCE, VIDE, PI_ETAT,\n} from '../lecteur-trame.js';", "  GENRES_ANNONCE, VIDE, PI_ETAT, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, tenuDe,\n} from '../lecteur-trame.js';")
    sub(p, "  // 1 bis. tenue (décision 88 b) :", """  if (memoire.abri !== null && memoire.abriFini && memoire.riche !== null && libres > 0) {
    const G = vue.gisements; let bb = -1, bd = Infinity;
    for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] < 0) continue; const dx = G[b + GI_X] - memoire.riche.x, dy = G[b + GI_Y] - memoire.riche.y, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; bb = b; } }
    if (bb >= 0 && bd <= 100 && tenuDe(G[bb + GI_TENU_RAYON]) !== 1) {
      const gx = G[bb + GI_X], gy = G[bb + GI_Y], E1 = vue.epingles; let pose = false;
      for (let p = 0; p < EP_LIGNES && !pose; p++) { const e = p * EP_LARGEUR; pose = E1[e + EP_NUMERO] !== VIDE && E1[e + EP_X] === gx && E1[e + EP_Y] === gy; }
      if (!pose) { sortie.push({ type: 'appeler', x: gx, y: gy, typeAppel: 'gisement' }); libres--; }
    }
  }
  // 1 bis. tenue (décision 88 b) :""")
if E('PAILL') and E('PTYPE'):
    sub(p, "      if (!pose) { sortie.push({ type: 'appeler', x: gx, y: gy, typeAppel: 'gisement' }); libres--; }", "      if (!pose) { sortie.push({ type: 'appeler', x: gx, y: gy, typeAppel: '%s' }); libres--; }" % E('PTYPE'))
# PPOUSSE=1 (avec PAILL) : à l'extinction, une Poussée vers l'épingle la plus proche de la tache riche (dès qu'un jeton est libre).
if E('PAILL') and E('PPOUSSE') == '1':
    sub(p, "    memoire.abriFini = true;\n", "    memoire.abriFini = true; memoire.pousseeFin = true;\n")
    sub(p, "  // 5. coeurRepu et jeton libre après l'étape 4 : pousser vers la tache riche\n",
        "  if (memoire.pousseeFin && libres > 0 && memoire.riche !== null) { const p = epingleLaPlusProche(vue, memoire.riche.x, memoire.riche.y); if (p >= 0) { sortie.push({ type: 'pousser', epingle: vue.epingles[p * EP_LARGEUR + EP_NUMERO] }); libres--; memoire.pousseeFin = false; } }\n  // 5. coeurRepu et jeton libre après l'étape 4 : pousser vers la tache riche\n")
# PFAR=k (avec PAILL) : l'Appel d'après la lampe vise k cases au-delà du centre du gisement (côté opposé au départ).
if E('PAILL') and E('PFAR'):
    sub(p, "      const gx = G[bb + GI_X], gy = G[bb + GI_Y], E1 = vue.epingles; let pose = false;", "      const gx = G[bb + GI_X], gy = G[bb + GI_Y] + %s, E1 = vue.epingles; let pose = false;" % E('PFAR'))
