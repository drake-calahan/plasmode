# Patchs d'essai de La lampe (copie jetable du runner ; rien n'est fusionné). Argument : le dossier src.
# LAMPE=ecrite|fixe|vivant : ecrite = la règle du dépôt ; fixe = octants de l'annonce, absorption × KL sous la lampe ;
#   vivant = octants qui suivent l'extraction de la ronde en cours jusqu'à GEL tics avant la chute, absorption × KL.
# SANSPARADE=1 : le Scripté ne rappelle pas ses épingles des secteurs annoncés et ne les évite pas (joueur sans parade).
# ABRI=n : dans les n derniers tics avant la chute, Appel (ou remplacement) d'un gisement hors des secteurs.
import sys, os
d = sys.argv[1]; E = os.environ.get
mode = E('LAMPE', 'ecrite'); KL = E('KL', '0'); GEL = E('GEL', '0')
def sub(p, a, b):
    s = open(p).read(); assert s.count(a) == 1, (p, a); open(p, 'w').write(s.replace(a, b, 1))
if mode == 'vivant':
    sub(d + '/logique/observateur.js', "  // 2. Σ|Qm|", """  if (O.genre === 2) { const Oc = A.octants, An = O.annonces; let o0 = 0, bs = -1;
    for (let o = 0; o < 8; o++) { const s2 = Oc[o] + Oc[(o + 1) % 8]; if (s2 > bs) { bs = s2; o0 = o; } }
    for (let r = 0; r < An.length; r++) { const a = An[r]; if (a.genre === 2 && a.etat === 0 && bs > 0 && monde.tic < a.tEffet - GEL) a.cible = (1 << o0) | (1 << ((o0 + 1) % 8)); } }
  // 2. Σ|Qm|""".replace('GEL', GEL))
if mode in ('vivant', 'fixe'):
    p = d + '/logique/transport.js'
    sub(p, "  const gele = P.delieGele === 0 ? 0 : 1;", "  const gele = P.delieGele === 0 ? 0 : 1;\n  const lampeF = monde.lampe ?? null;")
    sub(p, "        const xF = xa * jxF[a]; xa = surG ? xF : xa;", "        const xF = xa * jxF[a]; xa = surG ? xF : xa;\n        if (lampeF !== null && lampeF[i] !== 0) xa *= %s;" % KL)
p = d + '/interface/automates/politique-lampe.js'
if E('SANSPARADE') == '1':
    sub(p, "(x, y) => dansSecteur(vue, x, y) || vain(memoire, vue.tic, x, y)", "(x, y) => vain(memoire, vue.tic, x, y)")
    sub(p, "      lever(memoire.suivi, n);\n      sortie.push({ type: 'rappeler', epingle: n });", "      continue;")
if E('ABRI'):
    sub(p, "  AN_GENRE, AN_T_ANNONCE, AN_FIN,", "  AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_T_EFFET, AN_ETAT,")
    sub(p, "pioche: false, appels: [] };", "pioche: false, appels: [], abris: [] };")
    sub(p, "  // 4. fin de la lampe (ou tic 4 200 sans lampe ; ou le tic 5 400 de la variante)", """  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b + AN_GENRE] !== GENRES_ANNONCE.lampe || A[b + AN_ETAT] !== 0) continue;
    const te = A[b + AN_T_EFFET];
    if (te - vue.tic > %s || te <= vue.tic || memoire.abris.includes(te)) continue;
    const g = gisementLePlusRiche(vue, sortie, (x, y) => dansSecteur(vue, x, y));
    if (g < 0) continue;
    const c = centreGisement(vue, g), k = appelOuRemplacement(vue, memoire.suivi, c.x, c.y, 'gisement', libres, true);
    if (k === null) continue;
    memoire.abris.push(te); sortie.push(k); if (k.type === 'appeler') libres--;
  }
  // 4. fin de la lampe (ou tic 4 200 sans lampe ; ou le tic 5 400 de la variante)""" % E('ABRI'))
# OMBRE=x,y,r : la paillasse ; la lampe ne tombe pas sur les cellules du disque (x, y, r).
if E('OMBRE'):
    X, Y, R = E('OMBRE').split(',')
    sub(d + '/logique/observateur.js', "      if ((a.cible >> o) & 1) { lampe[i] = fu; n++; }",
        "      const ox = i %% L - %s, oy = ((i / L) | 0) - %s; if (ox * ox + oy * oy <= %s * %s) continue;\n      if ((a.cible >> o) & 1) { lampe[i] = fu; n++; }" % (X, Y, R, R))
# TOT=1 : l'étape 4 (garde 0,8, Appel de la tache riche) dès la première annonce de lampe.
if E('TOT') == '1':
    sub(p, "  // 4. fin de la lampe (ou tic 4 200 sans lampe ; ou le tic 5 400 de la variante)",
        "  if (!memoire.etape4 && memoire.avance === 'lampe' && memoire.finLampe >= 0) libres = avancer(vue, sortie, memoire, libres);\n  // 4. fin de la lampe (ou tic 4 200 sans lampe ; ou le tic 5 400 de la variante)")
# ABRIG=x,y : à la première annonce de lampe, Appel de gisement (ou remplacement) au point (x, y).
if E('ABRIG'):
    X, Y = E('ABRIG').split(',')
    sub(p, "pioche: false, appels: [] };", "pioche: false, appels: [], abriG: false };")
    sub(p, "  // 4. fin de la lampe (ou tic 4 200 sans lampe ; ou le tic 5 400 de la variante)",
        "  if (!memoire.abriG && memoire.finLampe >= 0) { memoire.abriG = true; const k = appelOuRemplacement(vue, memoire.suivi, %s, %s, 'gisement', libres, true); if (k !== null) { sortie.push(k); if (k.type === 'appeler') libres--; } }\n  // 4. fin de la lampe (ou tic 4 200 sans lampe ; ou le tic 5 400 de la variante)" % (X, Y))
# TENIR=1 : après l'étape 4, à chaque jeton libre, rappel de la tache riche (Appel sans type, au plus une fois par APPEL_VAIN).
if E('TENIR') in ('1', '2'):
    sub(p, "  for (let k = 0; k < atteintes && libres > 0; k++) {",
        """  if (memoire.etape4 && memoire.riche !== null && libres > 0 && !vain(memoire, vue.tic, memoire.riche.x, memoire.riche.y)) {
    memoire.appels.push(memoire.riche.x, memoire.riche.y, vue.tic); sortie.push({ type: 'appeler', x: memoire.riche.x, y: memoire.riche.y%s }); libres--;
  }
  for (let k = 0; k < atteintes && libres > 0; k++) {""" % (", typeAppel: 'etendue'" if E('TENIR') == '2' else ''))
# TENIR=3 : après l'étape 4, si aucune épingle ne vise plus la tache riche, la rappeler (Appel d'étendue) avec un jeton libre.
if E('TENIR') == '3':
    sub(p, "  for (let k = 0; k < atteintes && libres > 0; k++) {",
        """  if (memoire.etape4 && memoire.riche !== null && libres > 0) {
    const Ep = vue.epingles; let vise = false;
    for (let q = 0; q < EP_LIGNES; q++) { const e = q * EP_LARGEUR; if (Ep[e + EP_NUMERO] !== VIDE && Ep[e + EP_X] === memoire.riche.x && Ep[e + EP_Y] === memoire.riche.y) vise = true; }
    if (!vise) { sortie.push({ type: 'appeler', x: memoire.riche.x, y: memoire.riche.y, typeAppel: 'etendue' }); libres--; }
  }
  for (let k = 0; k < atteintes && libres > 0; k++) {""")
# TENIR=4 : après l'étape 4, F3 révélé et non tenu sans épingle dessus : Appel de gisement à son centre ; F3 pas révélé :
# comme TENIR=3 (Appel d'étendue au centre de la tache riche si aucune épingle ne le vise).
if E('TENIR') in ('4', '5'):
    sub(p, "  GENRES_ANNONCE, VIDE, PI_ETAT,", "  GENRES_ANNONCE, VIDE, PI_ETAT, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, tenuDe,")
    sub(p, "  for (let k = 0; k < atteintes && libres > 0; k++) {",
        """  if (memoire.etape4 && memoire.riche !== null && libres > 0) {
    const G = vue.gisements, Ep = vue.epingles, rx = memoire.riche.x, ry = memoire.riche.y; let gx = -1, gy = -1, tenu = false;
    for (let q = 0; q < GI_LIGNES; q++) { const b = q * GI_LARGEUR; if (G[b + GI_NUMERO] < 0) continue; const dx = G[b + GI_X] - rx, dy = G[b + GI_Y] - ry;
      if (dx * dx + dy * dy <= 16) { gx = G[b + GI_X]; gy = G[b + GI_Y]; tenu = tenuDe(G[b + GI_TENU_RAYON]) === 1; } }
    const tx = gx >= 0 ? gx : rx, ty = gx >= 0 ? gy : ry; let vise = false;
    for (let q = 0; q < EP_LIGNES; q++) { const e = q * EP_LARGEUR; if (Ep[e + EP_NUMERO] === VIDE) continue; const dx = Ep[e + EP_X] - tx, dy = Ep[e + EP_Y] - ty; if (dx * dx + dy * dy <= 9) vise = true; }
    if (!tenu && !vise && !(VAINT && vain(memoire, vue.tic, tx, ty))) { memoire.appels.push(tx, ty, vue.tic); sortie.push({ type: 'appeler', x: tx, y: ty, typeAppel: gx >= 0 ? 'gisement' : 'etendue' }); libres--; }
  }
  for (let k = 0; k < atteintes && libres > 0; k++) {""".replace('VAINT', 'true' if E('TENIR') == '5' else 'false'))
# TENIR=6 : comme TENIR=3, mais seulement quand le corps est à plus de TD cellules (4 par défaut) du centre de la tache riche.
if E('TENIR') == '6':
    sub(p, "  for (let k = 0; k < atteintes && libres > 0; k++) {",
        """  if (memoire.etape4 && memoire.riche !== null && libres > 0 && distances[memoire.riche.y * vue.W + memoire.riche.x] > 5 * %s) {
    const Ep = vue.epingles; let vise = false;
    for (let q = 0; q < EP_LIGNES; q++) { const e = q * EP_LARGEUR; if (Ep[e + EP_NUMERO] !== VIDE && Ep[e + EP_X] === memoire.riche.x && Ep[e + EP_Y] === memoire.riche.y) vise = true; }
    if (!vise) { sortie.push({ type: 'appeler', x: memoire.riche.x, y: memoire.riche.y, typeAppel: 'etendue' }); libres--; }
  }
  for (let k = 0; k < atteintes && libres > 0; k++) {""" % E('TD', '4'))
# F3=x,y : F3 déplacé (données de La lampe).
if E('F3'):
    import json
    X, Y = map(int, E('F3').split(','))
    q = d + '/logique/lieux/lampe.json'; j = json.load(open(q))
    for g in j['gisements']:
        if g['numero'] == 3: g['x'] = X; g['y'] = Y
    json.dump(j, open(q, 'w'), ensure_ascii=False, indent=2)
# F3R=rayon,parCellule : F3 plus large ; TN=n : l'objectif tenir demande n cellules reliées sur le gisement (au lieu de 8).
if E('F3R'):
    import json
    R_, PC = map(int, E('F3R').split(','))
    q = d + '/logique/lieux/lampe.json'; j = json.load(open(q))
    for g in j['gisements']:
        if g['numero'] == 3: g['rayon'] = R_; g['parCellule'] = PC
    json.dump(j, open(q, 'w'), ensure_ascii=False, indent=2)
if E('TN'):
    sub(d + '/logique/lieux/objectifs.js', "    if (monde.travail.lieuTenu[o.gisement + 1] !== 0) { issue = 1; progres = 1000; }",
        "    if (monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.lieuCompte[o.gisement + 1] >= %s) { issue = 1; progres = 1000; }" % E('TN'))
# TMIN=t : l'objectif tenir ne se gagne qu'à partir du tic t (la fin de la première lampe : 4 200).
if E('TMIN'):
    sub(d + '/logique/lieux/objectifs.js', "    if (monde.travail.lieuTenu[o.gisement + 1] !== 0) { issue = 1; progres = 1000; }",
        "    if (monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.tic >= %s) { issue = 1; progres = 1000; }" % E('TMIN'))
