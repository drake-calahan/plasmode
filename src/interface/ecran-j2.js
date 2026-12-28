// PLASMODE v2 — l'écran du J2 au-dessus du HUD du J1 (cahier du jalon 2, § 5.1 à § 5.7, § 4.6 ; lot C2, tâche 2).
// Le lot I a écrit les modèles des places neuves (hud.js : modeleHud avec `notions`, piocheModele, panneauPouls,
// carteFinActeModele ; lentilles.js : couchesJ2), mais pas leur rendu dans le DOM ni sur la toile (rapport du lot I,
// limites). Ce module les pose, à côté de creerHud, sans le modifier :
//   - les boutons de coin Pouls et Lame, le marqueur de menace (étage 2) ;
//   - les décisions de la feuille (Rétracter, Trancher, Poussée ici, Morsure, Traiter, Dévorer, Épargner) ;
//   - le panneau Pouls (une rangée de trois crans par réglage ouvert, avec leurs aperçus) ;
//   - le fantôme en attente : ce qu'il calcule ou son addition, et [Confirmer] ;
//   - l'écran de la pioche (cartes, focus, [Prendre], [Fantôme 10 pouls] et sa barre, l'attente) ;
//   - les cartes de titre de chaque lieu (textes/campagne.js), de fin de lieu ([Continuer], [Rejouer]) et « Fin de l'acte I »
//     ([Rejouer l'acte]) ;
//   - sur une toile propre, sous les boutons : la Solidité, les menaces en tirets, les épingles des rivales, les Poussées,
//     et les cellules du fantôme (champ 22 : bit 0 meurt, bit 1 tombe, bit 2 région).
// Il ne lit que la trame (vue), la caméra, les états du contrôle et les modèles de hud.js ; ses boutons passent par
// controle.bouton(nom, k, t) ou par les `actions` de la page (cartes, fantôme de carte).
import { presser } from './appui-bouton.js';
import { disposition, cransPouls, carteFinActeModele, PUCE_TOUCHER, ENTETE_RANGEE, placeRefus, surDisque, zoneFantome, placeAlerte } from './hud.js';
export { placeRefus };
import { couchesJ2, couchesActe2, largeurTexte, soucheDe, tracerMenace } from './lentilles.js';
import { versEcranDans } from './camera.js';
import { filetUtile, tracerFilet } from './filet-coeur.js';
import { tracerTraitPropose, tracerTraitsAnnonces } from './trace-lame.js';
import { JE_LIBRES, OB_FIN, OB_ID, OB_PROGRES, OBJECTIFS } from './lecteur-trame.js';
import { creerBarre } from './barre.js';
import { ANNULER } from './textes/ordres.js';
import { ranger } from './feuille-doigt.js';
import { rivaleEclairee, tracerLumiereLame } from './lumiere-lame.js';
import { creerMots } from './etiquettes.js';
import { boitesAnnonces } from './annonces.js';
import { bouton as texteBouton, ligneProfil, PIOCHE, AIDE_TITRE, RACCOURCIS, SIGNES_BOUTONS, PAR_POULS, prixBref } from './textes/acte1.js';
import { ETIQUETTES, ISSUES, duree } from './textes/eveil.js';
import { nomLieu, CAMPAGNE, pageDuLieu } from './textes/campagne.js';
import { ISSUES_ACTE_II, aideGestes, CARNET_ACTE_II, A_SUIVRE, ligneIssue, PREMIER_COEUR_SEUL } from './textes/acte2.js';
import { releverFin } from './fin-azur.js';
import { blocsFin, cellulesAuPlus, sansMarque, phrasesFin, ligneStockFin, JUGEES, COEUR_DEVORE, TON_PROFIL } from './textes/fins.js';
import { ligneMarque, ligneProfilFin, lireReglage } from './textes/ressenti.js';
import { insecable } from './textes/typographie.js';
import { pageDesSignes } from './legende-signes.js';

/** (Lot V1) L'écart entre le bas du panneau Objectif et la Menace, à l'échelle 1 (ECART_U1 de hud.js). */
const ECART_MENACE = 8;
// (contre-s1-1d.md, D1) sous cette largeur (183 px à 823 × 707), « Garde Moyenne » (124 px) et « en cours » (52 px) se touchaient :
// le cran tenu de la Garde se dit « Moyenne », entre « Garde Forte » et « Garde Faible »
const CRAN_ETROIT = 220;
/** Les issues du J2 que textes/eveil.js n'écrit pas (§ 4.6 : « objectif manqué »). */
export const ISSUES_J2 = Object.freeze({ objectifManque: 'Objectif manqué' });

/** Les premières lignes de carteFinLieuModele : le lieu, la durée, le plus grand nombre de cellules ; l'écran les met sur une ligne grise (250 b). */
const ENTETE_FIN = 3;
/**
 * (Lot I5-dédale) Le modèle de la carte de fin d'un lieu (`carte` : seance.issue() ; rang, cause, tic, pic ; lot L3, tâche
 * 4 : aSuivre) : `{ titre, lignes, blocs, profil }`. Titre : ISSUES, puis ISSUES_J2, puis ISSUES_ACTE_II (coeurDepartMort, qui tombait sur « Fin datée ») ; lignes :
 * le nom du lieu, la durée, le pic, puis les lignes de fin du lieu (lot V1, décision 148 c : textes/fins.js, phrasesFin). (T3-3, décision 250) `blocs` : ces dernières dans l'ordre où elles se lisent,
 * [{ genre : 'premiere' | 'cause' | 'geste' | 'suite', texte }] ; `profil` : les axes et le Profil d'une victoire, que l'écran plie ; [] pour une défaite.
 */
export function carteFinLieuModele(carte) {
  // (sprint S1, lot S1-1d, § 3.4) au Dédale, seul le premier cœur compte : « Plus de cœur » n'est vrai que si aucun autre ne bat
  // (`coeurs` : ceux de la dernière trame) ; avant, « Plus de cœur · Ton cœur de départ est mort » dans les deux cas
  const dedale = CAMPAGNE[carte.rang]?.lieu === 'dedale' && carte.cause === 'plusDeCoeur';
  // (décision 159 b) à Premier contact, `carte.azur` (le suivi d'Azur) : dévoré par elle, le titre le dit
  const azur = carte.azur ?? null, devore = azur !== null && azur.devore === true && carte.cause !== 'objectif' && CAMPAGNE[carte.rang]?.lieu === 'contact';
  const titre = devore ? COEUR_DEVORE : dedale && carte.coeurs > 0 ? ISSUES_ACTE_II.coeurDepartMort : ISSUES[carte.cause] ?? ISSUES_J2[carte.cause] ?? ISSUES_ACTE_II[carte.cause] ?? ISSUES.finDatee;
  const phrases = [], profil = [], suite = [];
  // (lot V1 du J3, décision 148 c) les lignes de fin du lieu (textes/fins.js) : une défaite dit sa cause en clair puis
  // ce qui aurait gagné, une victoire ce qui l'a donnée ; à Premier contact, le choix fait sur Azur (carte.choix,
  // choixAzur de vue-ecran.js, suivi de trame en trame ; lot U1e, décision 138 c) ; au Dédale et à Carmin, leurs lignes de
  // l'acte II (ligneIssue, décision 108 i). Forme d'avant : la ligne de l'acte II seule (ligneIssue), puis CHOIX_AZUR à
  // Premier contact quand un choix était lu ; aucune ligne de plus aux lieux de l'acte I.
  // (décision 194 e) une partie perdue au temps dit ce qui a manqué et un geste : la dernière trame dit où en était Azur (fin-azur.js)
  const derniere = carte.cause === 'finDatee' ? azur?.vue ?? null : null, lieu = CAMPAGNE[carte.rang]?.lieu;
  const fin = derniere === null ? null : lieu === 'contact' ? releverFin(derniere, azur) : lieu === 'lampe' && derniere.objectif[OB_ID] === OBJECTIFS.tenir ? { tenu: derniere.objectif[OB_PROGRES] >= 999 } : null, stock = lieu === 'carmin' ? carte.stock ?? null : null;   // (T3-6, 267 b) ce qui manquait à 0:00 (fin-stock.js)
  for (const l of phrasesFin(CAMPAGNE[carte.rang]?.lieu, carte.cause, carte.choix ?? null, azur, fin ?? stock, carte.detour ?? null, carte.dedale ?? null)) phrases.push(dedale && carte.coeurs === 0 && l === ligneIssue('dedale', 'plusDeCoeur') ? PREMIER_COEUR_SEUL : l);
  // (lot S1-1d, S1-06) à Carmin, le P stocké du dernier pouls (champ 49), la valeur du bandeau
  // (267 b) sauf sur une partie que l'objectif a jugée, dont la carte dit ce qui manquait à cet instant
  if (Number.isFinite(carte.stockP) && (stock === null || !JUGEES.has(carte.cause))) phrases.push(ligneStockFin(carte.stockP));
  // (lot S1-1d, § 3.3 point 7) les marques gagnées dans le lieu, chacune avec ce qui l'a donnée, puis le profil. (Décision 250 c) à part, et d'une victoire seulement : « Réseau + 1 » sur une défaite disait le
  // contraire du titre, et quatre joueurs neufs sur quatre ne l'ont pas compris ; ce qui est compté ne change pas
  if (carte.cause === 'objectif' && Array.isArray(carte.marques) && carte.marques.length > 0) {
    for (const m of carte.marques) profil.push(ligneMarque(m.categorie, m.fait));
    if (Array.isArray(carte.profil)) profil.push(ligneProfilFin(carte.profil.map((v, k) => ligneProfil(k, Math.round(1000 * v)))));
  }
  // (lot L3, tâche 4 ; décision 144 d) la carte « à suivre » : le lieu suivant n'est pas encore livré à l'écran
  if (carte.aSuivre === true) suite.push(A_SUIVRE);
  // (décision 262) l'horloge s'arrête à 0:00 : retenue par ta merci, la partie n'a pas duré plus que son lieu
  const fini = azur?.vue?.objectif?.[OB_FIN] ?? -1, tics = fini >= 0 ? Math.min(carte.tic + 1, fini) : carte.tic + 1;
  return { titre, lignes: [nomLieu(carte.rang), duree(tics), cellulesAuPlus(carte.pic), ...phrases.map(sansMarque), ...suite], blocs: [...blocsFin(phrases), ...suite.map(texte => ({ genre: 'suite', texte }))], profil };
}
/**
 * (Lot L2-5, décision 119 c) Le modèle du bouton du carnet : `{ montre, marque }`. Montré dans un lieu de l'acte II qui a
 * sa page (CAMPAGNE) ; marqué « page neuve » quand la page s'est ouverte (`page` : carnet.page(), `{ jour, temps }` ou
 * null) et que le joueur ne l'a pas encore lue (`lue`). La marque n'ouvre rien et ne met pas le jeu en pause.
 */
export function boutonCarnetModele({ rang, page = null, lue = false }) {
  const montre = carnetMontre(rang);
  return { montre, marque: marqueCarnet(montre, page, lue) };
}
const TEXTE_CARNET_MARQUE = `${CARNET_ACTE_II.bouton}\n${CARNET_ACTE_II.pageNeuve}`;
/** (Lot L2-5, 119 c) Le lieu de ce rang a-t-il sa page du carnet, et son bouton ? */
export const carnetMontre = rang => { const c = CAMPAGNE[rang]; return !!c && c.acte === 2 && !!c.page; };
const marqueCarnet = (montre, page, lue) => (montre && page !== null && !lue ? CARNET_ACTE_II.pageNeuve : null);
/** Les couleurs de la toile du J2 (cellules du fantôme, menaces, souches). */
const COULEURS = {
  // (lot I2) la lentille Traces : le voile de l'habituation, les points du sel
  voileTraces: 'rgb(236, 230, 214)', selTraces: 'rgba(255, 255, 255, 0.9)',
  // (lot I3b) le voile du Phage (§ 2.4) ; le glyphe des sites (trait et remplissage d'un organe)
  voilePhage: 'rgb(150, 80, 210)', site: 'rgba(255, 236, 170, 0.95)', organe: 'rgba(255, 236, 170, 0.35)',
  meurt: 'rgba(255, 92, 70, 0.55)', tombe: 'rgba(255, 190, 70, 0.45)', rentre: 'rgba(10, 16, 22, 0.72)', region: 'rgba(240, 232, 205, 0.10)',
  solidite: 'rgba(255, 244, 214, 0.9)', menace: 'rgba(255, 120, 90, 0.95)',
  stock: 'rgba(250, 244, 226, 0.7)',
  souches: [null, 'rgba(214, 72, 64, 0.9)', 'rgba(70, 140, 230, 0.9)', 'rgba(150, 200, 90, 0.9)', 'rgba(200, 150, 230, 0.9)'],
  fond: 'rgba(16, 13, 9, 0.78)', texte: '#f4ead0', hausse: 'rgba(120, 235, 160, 0.55)', baisse: 'rgba(255, 110, 90, 0.55)',
};
const TIRETS = [5, 4], PLEIN = [];

/**
 * Crée l'écran du J2 dans `hud` (l'élément .hud de creerHud). `actions` : { commencer, continuer, rejouer, rejouerActe,
 * reprendre (le [Continuer] de la carte de titre, la sauvegarde), fantomeCarte(k), annulerFantomeCarte(), progression() }.
 * Rend `{ disposer(l, h), image(m, vue, camera, etat, options), titre(t, o), fin(carte, o), finActe(carte), cacher(),
 * carteMontree() }`.
 */
export function creerEcranJ2({ document = globalThis.document, hud, controle, actions = {} }) {
  const A = { commencer() {}, continuer() {}, rejouer() {}, rejouerActe() {}, reprendre() {}, fantomeCarte() {}, annulerFantomeCarte() {}, progression: () => 0, ...actions };
  const creer = (tag, classe, role, parent) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (role) e.setAttribute('data-role', role);
    if (parent) parent.appendChild(e);
    return e;
  };
  const bouton = (classe, nom, parent, texte, action) => {
    const b = creer('button', classe, null, parent);
    b.setAttribute('type', 'button'); b.tabIndex = -1;
    if (nom) b.setAttribute('data-nom', nom);
    b.textContent = insecable(texte);
    presser(b, controle, action);
    return b;
  };
  const montrer = (e, oui) => { if (e.hidden === !!oui) e.hidden = !oui; };
  // (lot U1d, U1-14) un bouton de coin : sous u1, deux enfants (signe, 18 px ; mot, 14 px) et la classe u1b ; sinon son texte
  const signeMot = (b, u1, [signe, mot], avant) => {
    const cle = u1 ? `${signe}|${mot}` : `|${avant}`;
    if (b.signeMotJ2 === cle) return;
    b.signeMotJ2 = cle;
    b.className = u1 ? `${b.className.replace(/ u1b\b/g, '')} u1b` : b.className.replace(/ u1b\b/g, '');
    if (!u1) { b.textContent = insecable(avant); return; }
    b.textContent = '';
    creer('span', 'signe', null, b).textContent = insecable(signe); creer('span', 'mot', null, b).textContent = insecable(mot);
  };
  const px = n => `${Math.round(n)}px`;
  // (lot S1-1d) la réponse d'un geste raté ; la page l'appelle aussi à l'Éveil, dont les places sont celles du J1
  // (contre-s1-1d.md, D1) `economie` et `monte` : la largeur vraie de l'Économie, le panneau Pouls monté (placeRefus de hud.js)
  function placerRefus(disposee, largeur, economie = 0, monte = false, haut = undefined, pris = 0, ecarte = null) {
    const r = placeRefus(disposee, largeur, economie, monte, haut, pris, ecarte); placer(refusLigne, r); ligneDite.x = r.x; ligneDite.y = r.y; ligneDite.l = r.l; ligneDite.h = r.h; refusLigne.style.fontSize = px(Math.round(16 * disposee.e));
    refusEconomie = economie; refusMonte = monte; refusHaut = haut; refusAlerte = disposee.alerte ?? null; refusPortrait = disposee.portrait === true; refusPris = pris; refusEcarte = ecarte; refusPuces = disposee.places.puces.y;
  }
  const ligneDite = { x: 0, y: 0, l: 0, h: 0 };   // sa place, donnée à la page tant qu'elle se voit (d.ligneDite)
  let refusEconomie = 0, refusMonte = false, refusPortrait = false, refusHaut = undefined, refusAlerte = null, refusPris = 0, refusEcarte = null, refusPuces = 0;
  const placer = (e, r) => {
    e.style.left = px(r.x); e.style.top = px(r.y); e.style.width = px(r.l); e.style.height = px(r.h);
    e.gaucheHud = Math.round(r.x) | 0; e.hautHud = Math.round(r.y) | 0; e.largeurHud = Math.round(r.l) | 0; e.hauteurHud = Math.round(r.h) | 0;
  };
  const texte = (e, t) => { const s = t ?? ''; if (e.texteJ2 !== s) { e.texteJ2 = s; e.textContent = insecable(s); } };
  // un attribut réécrit seulement s'il change (sa dernière valeur gardée sur l'élément)
  const attribut = (e, n, v) => { const c = (e.attributsJ2 ??= {}); if (c[n] !== v) { c[n] = v; e.setAttribute(n, v); } };

  // la toile du J2, sous tout le reste du HUD
  const toile = creer('canvas', 'couchesJ2', 'couches-j2');
  toile.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
  hud.insertBefore(toile, hud.firstChild && hud.firstChild.nextSibling ? hud.firstChild.nextSibling : null);
  const menace = creer('div', 'place menace', 'menace', hud);
  menace.addEventListener('click', () => { if (menace.getAttribute('data-genre') === 'merci') controle.bouton('merci'); });   // (décision 262) la feuille fermée se rouvre d'ici
  // (lot U1a, U1-4) le panneau Menace de la disposition u1 : mot d'en-tête, titre, ligne (montés quand u1 est posé ; le
  // marqueur d'une ligne d'avant les remplace par son texte hors de u1)
  const menaceMot = creer('span', 'kicker', 'menace-kicker'), menaceTitre = creer('span', 'titre', 'menace-titre'), menaceLigne = creer('span', 'ligne', 'menace-ligne');
  const pouls = bouton('place coin pouls', 'pouls', hud, texteBouton('pouls'), () => controle.bouton('pouls'));
  pouls.setAttribute('data-role', 'pouls');
  const lame = bouton('place coin lame', 'lame', hud, texteBouton('lame'), () => controle.bouton('lame'));
  lame.setAttribute('data-role', 'lame'); lame.setAttribute('aria-label', texteBouton('lame'));
  // (S1-2c1, décision 161 a) là où la barre d'ordres existe, elle reprend ce bouton (barre.js) et n'en laisse rien à redessiner ici
  let armee = false, u1Coin = false, enBarre = false;
  const motLame = () => enBarre || signeMot(lame, u1Coin, armee ? SIGNES_BOUTONS.lameArmee : SIGNES_BOUTONS.lame, texteBouton('lame'));
  const barreOrdres = creerBarre({ document, parent: hud, controle, placer: (e, r) => placer(e, r), boutons: { lame } });
  // les décisions, dans la feuille du J1 (sa section Décision du J1 ne porte que [Lever] : elle est cachée au J2)
  const feuille = hud.querySelector('[data-role=feuille]'), decisionJ1 = hud.querySelector('[data-role=decision]');
  const decisions = creer('section', 'decision', 'decisions', feuille || hud);
  creer('h3', null, null, decisions).textContent = insecable(ETIQUETTES.decision);
  const listeDecisions = creer('div', null, null, decisions);
  // (lot U1c, U1-11 ; maquette contact-2-merci-823) l'entête de la feuille en cartes (Traiter sous u1), en tête de la
  // feuille : son titre (« Le cœur d'Azur ne tient plus · 0:18 ») et, le temps arrêté, « Temps arrêté : choisis »
  const entete = creer('div', 'entete', 'feuille-entete', null);
  if (feuille) feuille.insertBefore(entete, feuille.firstChild);
  const enteteTitre = creer('span', 'titre', 'feuille-titre', entete), enteteArret = creer('span', 'arret', 'feuille-arret', entete);
  entete.hidden = true;
  // (254 b 1) au portrait, la première ligne d'une feuille à boutons, au-dessus d'eux ; le texte passe après (feuille-doigt.js)
  const ficheTitre = creer('div', 'fiche-titre', 'fiche-titre', feuille || hud), vuJ1 = hud.querySelector('[data-role=vu]'); ficheTitre.hidden = true;
  // le panneau Pouls
  const panneau = creer('div', 'place feuille', 'panneau-pouls', hud);
  const crans = creer('div', null, 'crans', hud);
  crans.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
  // le fantôme en attente
  const fantome = creer('div', 'place fantome-j2', 'fantome', hud);
  // (décision 160 h) [Confirmer] tient au bord droit, le texte prend le reste : centrés ensemble, le bouton partait de 190 px quand
  // l'addition remplaçait « aperçu 30 % », et le toucher tombait à côté
  fantome.style.cssText = 'pointer-events:auto;display:flex;gap:10px;align-items:center;align-content:center;justify-content:flex-end;background:rgb(18,16,12);border-radius:12px;padding:0 10px';
  const fantomeTexte = creer('div', null, 'fantome-texte', fantome);
  fantomeTexte.style.cssText = 'flex:1 1 0;min-width:0;text-align:right;white-space:pre-line';
  // (décision 164 b) [Appel jusqu'ici] passe d'abord quand la Morsure ne toucherait pas la rivale ; caché sinon
  const jusquici = bouton('action', 'appelJusquici', fantome, texteBouton('appelJusquici'), () => controle.bouton('appelJusquici'));
  jusquici.hidden = true;
  // (décision 254 b 5) un devis se refuse : [Annuler], à côté de [Confirmer], qui garde le bord. Forme d'avant : Échap, ou un toucher ailleurs, que rien n'annonçait
  bouton('action', 'annulerDevis', fantome, ANNULER, () => controle.bouton('annulerDevis'));
  // (décision 257 b) [Lever et rétracter], quand un Appel encore posé renverrait le bras ; caché sinon
  const lever = bouton('action', 'leverRetracter', fantome, texteBouton('leverRetracter'), () => controle.bouton('leverRetracter'));
  lever.hidden = true;
  const confirmer = bouton('action', 'confirmer', fantome, texteBouton('confirmer'), () => controle.bouton('confirmer'));
  // (S1-2c3, décision 172 b, 1) l'Appel que le glisser d'une Morsure pouvait vouloir dire, après [Mordre], l'ordre que le ruban disait ; caché sinon
  const ici = bouton('action', 'appelIci', fantome, texteBouton('appel'), () => controle.bouton('appelIci'));
  ici.hidden = true;
  // (décision 236 b) la même coupe, sur l'autre corps que croise le trait ; caché sinon
  const autre = bouton('action', 'autreCorps', fantome, '', () => controle.bouton('autreCorps'));
  autre.hidden = true;
  // la pioche
  const pioche = creer('div', 'pioche', 'pioche', hud);
  const piocheTitre = creer('h2', null, null, pioche), piocheProfil = creer('div', null, 'profil', pioche);
  // (décision 93 c du J2) l'en-tête tient au-dessus des cartes du portrait (2 étages, 80 px) : 4 + 20 + 2 + 3 × 17 = 77 px
  piocheTitre.style.cssText = 'margin:4px 0 0;line-height:20px;text-align:center;font-size:18px;font-weight:600';
  piocheProfil.style.cssText = 'text-align:center;margin:2px 12px 0;line-height:17px;font-size:14px;opacity:0.85';
  const piocheCartes = creer('div', null, 'cartes', pioche);
  // (décision 92 d) la carte ouverte en grand : nom, revers, aperçu, chiffres d'arène, planche A/B pleine largeur, [Fermer]
  // (décision 93 c du J2, contre-d92 défaut 6) sur un fond opaque : les petites cartes ne se devinent plus au travers
  const grande = creer('div', 'carteGrande', 'pioche-grande', pioche);
  grande.style.cssText = 'position:absolute;box-sizing:border-box;padding:12px;font-size:14px;line-height:18px;background:rgb(24,20,15);border:1px solid #ece5d0;border-radius:12px;overflow:hidden';
  grande.hidden = true;
  const piocheBas = creer('div', null, 'pioche-bas', pioche);
  piocheBas.style.cssText = 'position:absolute;left:0;right:0;bottom:8px;text-align:center';
  const piocheAttente = creer('div', null, 'attente', piocheBas);
  const prendre = bouton('action', 'prendre', piocheBas, texteBouton('prendre'), () => controle.bouton('prendre'));
  prendre.style.cssText = 'min-width:160px;min-height:48px;font-size:16px';
  // (lot I3, décision 96 h) [Passer] à côté de [Prendre], à la pioche passable seulement
  const passer = bouton('action', 'passer', piocheBas, texteBouton('passer'), () => controle.bouton('passer'));
  passer.style.cssText = 'min-width:120px;min-height:48px;font-size:16px;margin-left:8px';
  passer.setAttribute('data-role', 'passer'); passer.hidden = true;
  // (lot I3, J3-95) l'annonce du dernier refus : une ligne sous le bandeau, en 16 px (14 px au moins), sans toucher
  const refusLigne = creer('div', 'refus', 'refus', hud);
  // (lot S1-1d) sur une plaque sombre, à l'échelle de l'écran, hors des panneaux (placeRefus) : c'est toute la réponse d'un geste
  // raté. Avant : 16 px sans fond, à 96 px du haut, sur les panneaux d'un écran étroit
  refusLigne.style.cssText = 'position:absolute;text-align:center;pointer-events:none;z-index:4;color:#f0c0a8;line-height:1.25';
  const COULEUR_REFUS = '#f0c0a8', COULEUR_ETAT = '#f1ead6';
  let refusTon = COULEUR_REFUS;
  refusLigne.style.fontSize = '16px';
  const refusTexte = creer('span', null, null, refusLigne);
  let refusMuet = false;   // (164 h)
  refusTexte.style.cssText = 'display:inline-block;padding:2px 10px;border-radius:8px;background: rgba(10, 9, 7, 0.8)';
  refusLigne.setAttribute('role', 'status'); refusLigne.setAttribute('aria-live', 'polite');   // (S1-1d ; WCAG 4.1.3)
  refusLigne.hidden = true;
  pioche.addEventListener('pointerdown', () => { const p = A.progression(); if (p > 0 && p < 1) A.annulerFantomeCarte(); }, true);
  // les cartes pleines
  const titre = creer('div', 'cartePleine', 'titre-j2', hud), fin = creer('div', 'cartePleine', 'fin-j2', hud), acte = creer('div', 'cartePleine', 'fin-acte', hud);
  // (décision 93 a du J2) l'aide des gestes : une carte pleine, ouverte par [Gestes] de la carte de titre
  const aide = creer('div', 'cartePleine', 'aide-gestes', hud);
  // (lot L2-5, décision 119 c) le bouton du carnet de l'acte II, sous l'objectif (sous la ligne des refus), et la page du
  // lieu qu'il ouvre, sur une carte pleine que [Fermer] referme
  const carnetPage = bouton('action', 'carnet', hud, CARNET_ACTE_II.bouton, () => ouvrirPage(fermerPage));
  carnetPage.setAttribute('data-role', 'carnet-page');
  carnetPage.style.cssText = 'position:absolute;pointer-events:auto;min-height:48px;font-size:var(--t, 14px);line-height:calc(16px * var(--e, 1));white-space:pre-line;padding:2px';
  const pageCarnet = creer('div', 'cartePleine', 'page-carnet', hud);
  const etatCarnet = { rang: -1, page: null, lue: false, donnee: -1, cle: '' };   // (245 b) donnee : le rang du lieu dont la carte de titre a montré la page
  for (const e of [menace, pouls, lame, decisions, panneau, fantome, pioche, titre, fin, acte, aide, carnetPage, pageCarnet]) e.hidden = true;

  let d = disposition(0, 0, { j2: true }), montree = null;
  // (contre-épreuve du lot C2) les éléments du HUD que l'écran du J2 replace : « Cœur repu » / Délié à droite du marqueur
  // de menace (§ 5.1 ; creerHud les pose aux places du J1, où le marqueur s'écrivait dessus), la feuille, la question et
  // la rangée de puces
  const duHud = {};
  for (const role of ['alterne', 'feuille', 'question', 'puces', 'objectif', 'economie']) duHud[role] = hud.querySelector(`[data-role=${role}]`);
  // l'objectif abrégé du lieu va à la ligne (§ 5.1 : 40 caractères sur deux lignes ; c2-3, c2-4, c2-12)
  if (duHud.objectif) duHud.objectif.className += ' objectif-j2';
  // (décision 91 a, c2-6) la feuille du J2 : ses décisions empilées, Pourquoi la part la plus large au paysage, et sur
  // toute la largeur, sous Vu et les décisions, au portrait (data-forme, posé par disposer) : le Pourquoi de la feuille
  // Traiter tient entier (sa dernière ligne était coupée au bas des 200 px du paysage)
  if (duHud.feuille) duHud.feuille.className += ' feuille-j2';
  // (254 b 1) au portrait, l'aperçu d'un acte prend la place de la feuille ouverte (feuille-doigt.js). Forme d'avant (c2-5) : la boîte prenait le haut de la feuille, qui passait dessous
  let bandeDe = null, bandeMots = '', bandeDeux = false;   // ce que la hauteur de la bande a mesuré (mesurerBande)
  const JEU_BANDE = 12;   // px au-dessus et au-dessous du texte, ensemble
  const placeFantome = { x: 0, y: 0, l: 0, h: 0 }, placeCarnet = { x: 0, y: 0, l: 0, h: 0 };

  function disposer(largeur, hauteur, { u1 = false, portraitU1 = false, rang = -1, barre = null } = {}) {
    d = disposition(largeur, hauteur, { j2: true, u1, portraitU1, barre, carnetPage: carnetMontre(rang) });
    const P = d.places;
    if (P.menace) placer(menace, P.menace);
    menace.className = d.panneaux ? 'place menace u1' : 'place menace'; alerte = false;
    if (P.pouls) placer(pouls, P.pouls);
    placerRefus(d, largeur);
    if (P.lame) placer(lame, P.lame);
    enBarre = !!(P.cases && P.cases.lame); barreOrdres.disposer(d, barre);
    // (lot U1d, U1-14) sous u1, un signe et un mot ; sinon le mot seul, comme avant
    signeMot(pouls, d.u1, SIGNES_BOUTONS.pouls, texteBouton('pouls')); u1Coin = d.u1; motLame();
    if (duHud.alterne) placer(duHud.alterne, P.alterne);
    if (duHud.objectif) placer(duHud.objectif, P.objectif);
    // (119 c) le bouton du carnet : 112 × 48, aligné à droite de l'objectif, sous la ligne des refus (top 96, 16 px)
    // (lot U1a, U1-2) dans la disposition u1, l'objectif est à gauche : le bouton passe sous la colonne de droite
    const o = d.u1 ? P.alterne : P.objectif;
    placeCarnet.x = o.x + o.l - 112; placeCarnet.y = o.y + o.h + 28; placeCarnet.l = 112; placeCarnet.h = 48;
    // (S1-1d, S1-05) sous u1, l'Économie et l'Objectif grandissent avec leurs lignes et le couvraient : un bouton de coin
    // de plus, au-dessus de Pouls au paysage, entre Lame et Zoom au portrait
    if (P.carnetPage) { placeCarnet.x = P.carnetPage.x; placeCarnet.y = P.carnetPage.y; placeCarnet.l = P.carnetPage.l; placeCarnet.h = P.carnetPage.h; }   // (S1-2c1) au bout de la barre du portrait
    else if (d.panneaux && (P.lame || P.barre) && P.moins) {
      const b = P.pouls.l;
      if (d.portrait) { placeCarnet.x = P.lame.x + b + 4; placeCarnet.l = Math.min(112, P.moins.x - placeCarnet.x - 4); placeCarnet.y = P.lame.y; placeCarnet.h = b; }
      else { placeCarnet.x = P.pouls.x; placeCarnet.l = b; placeCarnet.y = P.pouls.y - b; placeCarnet.h = b; }
    }
    placer(carnetPage, placeCarnet);
    // (S1-1d, S1-05) la bulle et les étiquettes l'évitent, au lieu `rang` qui a sa page (hud.js, PLACES_BULLE)
    if (carnetMontre(rang)) d = { ...d, places: { ...d.places, carnetPage: placeCarnet } };
    // la feuille, la question et la rangée de puces aux places du J2 (la feuille du portrait sous les deux rangées)
    const forme = d.portrait ? 'portrait' : 'paysage';
    if (duHud.feuille) { placer(duHud.feuille, P.feuille); attribut(duHud.feuille, 'data-forme', forme); attribut(duHud.feuille, 'data-serre', d.serre ? '1' : '0'); ranger(duHud.feuille, { titre: ficheTitre, decisions, vu: vuJ1 }, d.portrait); }
    if (duHud.question) { placer(duHud.question, P.question ?? P.feuille); attribut(duHud.question, 'data-forme', forme); }
    if (fantome.getAttribute('data-forme') !== forme) {   // (254 b 1) au portrait, le texte puis les boutons, comme une feuille ; au paysage, [Confirmer] au bord droit
      attribut(fantome, 'data-forme', forme); fantome.style.display = d.portrait ? 'block' : 'flex'; fantome.style.padding = d.portrait ? '10px 14px' : '0 10px'; fantome.style.overflowY = d.portrait ? 'auto' : ''; fantome.style.alignContent = d.portrait ? 'normal' : 'center'; fantomeTexte.style.textAlign = d.portrait ? 'left' : 'right';
    }
    if (duHud.puces) placer(duHud.puces, P.puces);
    placer(panneau, P.feuille);
    poserBande();
    return d;
  }

  // ---------------------------------------------------------------- la toile
  const soucheEclairee = vue => { const o = rivaleEclairee(vue); return o > 0 ? soucheDe(vue, o) : 0; };   // (244) celle que la ligne de la Lame nomme
  const p = { x: 0, y: 0 }, sortieCouches = {};
  // (contre-épreuve du lot C2) le contexte du dessin en cours : traits et etiquette sont faites une fois, pas à chaque dessin
  let ctx = null;
  const optionsCouches = { solidite: 0, mesurer: largeurTexte, sortie: sortieCouches };
  const sortieActe2 = {}, optionsActe2 = { besoins: false, traces: false, sortie: sortieActe2 };   // (J3, § 2.2) la lentille Besoins
  function traits(segments, couleur, largeur, tirets) {
    if (!segments.length) return;
    ctx.strokeStyle = couleur; ctx.lineWidth = largeur; ctx.setLineDash(tirets); ctx.beginPath();
    for (const s of segments) { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }
    ctx.stroke();
  }
  // (lot U1a, U1-1) la police et la hauteur des étiquettes à l'échelle de l'écran (refaites quand la disposition change)
  // (lot I4) `ton` : la couleur du texte (le ton d'alerte du Front commun), COULEURS.texte sinon
  const annonces = [];
  let muets = null;   // (T2b-4, 206) les genres de mots que les signes disent
  const mots = creerMots();   // (163 c) les mots de la dernière image, que le contrôle lit
  let echelleEtiquette = 0, policeEtiquette = '14px system-ui, sans-serif', hauteurEtiquette = 18;
  // (décision 163 c) `genre`, `o` : ce que nomme le mot, pour le toucher (etiquettes.js)
  const muette = (genre, o) => muets !== null && (muets.has(genre) || (genre === 'intention' && muets.has(o.genre) && ((o.genre !== 'sort' && o.genre !== 'morsure') || o.cible === 1)));   // un sort ou une Morsure qui n'est pas pour toi garde son mot
  function etiquette(t, x, y, ton, genre, o) {
    if (muette(genre, o)) return;
    if (d.e !== echelleEtiquette) { echelleEtiquette = d.e; policeEtiquette = `${Math.round(14 * d.e)}px system-ui, sans-serif`; hauteurEtiquette = Math.round(18 * d.e); }
    const l = Math.round(largeurTexte(t) * d.e);
    ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.fond; ctx.fillRect(x - l / 2, y - hauteurEtiquette / 2, l, hauteurEtiquette);
    mots.noter(genre, t, x, y, l, hauteurEtiquette, o);
    ctx.fillStyle = ton; ctx.font = policeEtiquette; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(insecable(t), x, y);
  }
  function dessiner(vue, camera, etat, solidite, besoins, traces, premiere, trait, mot) {
    const dpr = globalThis.devicePixelRatio || 1, L = camera.largeurEcran, H = camera.hauteurEcran;
    const w = Math.max(1, Math.round(L * dpr)), h = Math.max(1, Math.round(H * dpr));
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
    ctx = toile.getContext ? toile.getContext('2d') : null;
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, L, H); mots.vider();
    const ech = camera.echelle;
    // (décision 172 c) la Lame armée éclaire où elle coupe (champ 53)
    if (etat !== null && etat !== undefined && etat.lame === true) tracerLumiereLame(ctx, vue, camera, d.e);
    // (décision 218 b) d'où mange son cœur, tant que tu le vois : la Lame armée, sur lui et sur l'Objectif, et la première fois
    if (filetUtile(vue, etat, premiere)) tracerFilet(ctx, vue, camera, d.e);
    tracerTraitsAnnonces(ctx, camera, vue, d.e);   // (224 d) où une rivale va couper ton corps
    if (trait !== null) tracerTraitPropose(ctx, camera, trait, d.e);   // (221 b) la coupe après laquelle il ne mangera plus : par où tracer
    // le fantôme (champ 22, bits 0 à 2) et l'aperçu d'une carte (bits 3 à 10 : 2 bits par arête, 1 hausse, 2 baisse)
    // (T2b-1b, 5) le bras que [Rétracter] rentre s'éteint : l'ocre des cellules qui tombent se perdait sur l'or du corps
    const F = vue.fantome, tombe = etat !== null && etat !== undefined && etat.fantome?.type === 'rendre' ? COULEURS.rentre : COULEURS.tombe;
    if (F) {
      for (let i = 0; i < vue.N; i++) {
        const b = F[i];
        if (b === 0) continue;
        const x = i % vue.W, y = (i - x) / vue.W;
        versEcranDans(camera, x, y, p);
        if (b & 4) { ctx.fillStyle = COULEURS.region; ctx.fillRect(p.x, p.y, ech, ech); }
        if (b & 1) { ctx.fillStyle = COULEURS.meurt; ctx.fillRect(p.x, p.y, ech, ech); }
        else if (b & 2) { ctx.fillStyle = tombe; ctx.fillRect(p.x, p.y, ech, ech); }
        if (b & 0x7f8) {
          let hausse = 0, baisse = 0;
          for (let k = 0; k < 4; k++) { const c = (b >> (3 + 2 * k)) & 3; hausse += c === 1 ? 1 : 0; baisse += c === 2 ? 1 : 0; }
          if (hausse || baisse) { ctx.fillStyle = hausse >= baisse ? COULEURS.hausse : COULEURS.baisse; ctx.fillRect(p.x + ech / 4, p.y + ech / 4, ech / 2, ech / 2); }
        }
      }
    }
    // (227) le mot sous le doigt est sur la toile du dessous : ni la lumière ni une cellule qui s'éteint ne le barre
    if (mot !== null) ctx.clearRect(mot.x - mot.l / 2, mot.y - mot.h / 2, mot.l, mot.h);
    // (J3, § 2.2) la lentille Besoins : une case de la teinte de sa satisfaction en P sur chaque cellule du joueur, et un
    // point pâle dont l'aire suit son stock de P (rapporté au plus grand stock à l'écran)
    optionsActe2.besoins = besoins; optionsActe2.traces = traces; optionsActe2.echelle = d.e;
    const S2 = couchesActe2(vue, etat, camera, optionsActe2), A2 = S2.besoins;
    // (lot I2) la lentille Traces : un voile pâle dont l'opacité suit hab, puis un point blanc sur chaque case salée
    if (S2.traces) {
      const Ct = S2.traces.cellules;
      for (let k = 0; k < Ct.length; k++) {
        const c = Ct[k];
        if (c.opacite > 0) { ctx.globalAlpha = c.opacite; ctx.fillStyle = COULEURS.voileTraces; ctx.fillRect(c.x - c.l / 2, c.y - c.l / 2, c.l, c.l); }
      }
      ctx.globalAlpha = 1; ctx.fillStyle = COULEURS.selTraces; ctx.beginPath();
      for (let k = 0; k < Ct.length; k++) { const c = Ct[k]; if (c.sel) { const r = Math.max(1, 0.15 * c.l); ctx.moveTo(c.x + r, c.y); ctx.arc(c.x, c.y, r, 0, 2 * Math.PI); } }
      ctx.fill();
    }
    // (lot I3b, § 2.4) le Phage : un voile violet d'opacité ι (1 au clignotement), sous toute lentille
    if (S2.phage) {
      const Cp = S2.phage.cellules;
      for (let k = 0; k < Cp.length; k++) { const c = Cp[k]; ctx.globalAlpha = c.opacite; ctx.fillStyle = COULEURS.voilePhage; ctx.fillRect(c.x - c.l / 2, c.y - c.l / 2, c.l, c.l); }
      ctx.globalAlpha = 1;
    }
    // (lot I3b, § 5.2) le glyphe de chaque site : germe en tirets, mûr en trait plein, organe rempli
    for (let k = 0; k < S2.sites.length; k++) {
      const g = S2.sites[k];
      ctx.setLineDash(g.genre === 'germe' ? TIRETS : PLEIN); ctx.strokeStyle = COULEURS.site; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 2 * Math.PI);
      if (g.genre === 'organe') { ctx.fillStyle = COULEURS.organe; ctx.fill(); }
      ctx.stroke();
    }
    ctx.setLineDash(PLEIN);
    if (A2) {
      const Cb = A2.cellules;
      for (let k = 0; k < Cb.length; k++) { const c = Cb[k]; ctx.fillStyle = c.teinte; ctx.fillRect(c.x - c.l / 2, c.y - c.l / 2, c.l, c.l); }
      if (A2.stockMax > 0) {
        ctx.fillStyle = COULEURS.stock; ctx.beginPath();
        for (let k = 0; k < Cb.length; k++) {
          const c = Cb[k], r = 0.35 * c.l * Math.sqrt(Math.max(0, c.stock) / A2.stockMax);
          if (r >= 0.5) { ctx.moveTo(c.x + r, c.y); ctx.arc(c.x, c.y, r, 0, 2 * Math.PI); }
        }
        ctx.fill();
      }
    }
    // (lot I4, J3-87) le Front commun d'une rivale en contact, en 14 px au-dessus du contact ; alerte au ton de la menace
    if (S2.frontCommun) etiquette(S2.frontCommun.texte, S2.frontCommun.x, S2.frontCommun.y, S2.frontCommun.alerte ? COULEURS.menace : COULEURS.texte, 'frontCommun', null);
    optionsCouches.solidite = solidite; optionsCouches.echelle = d.e;
    const C = couchesJ2(vue, etat, camera, optionsCouches);
    if (C.solidite) {
      for (const t of C.solidite.territoires) traits(t.segments, COULEURS.souches[t.org] ?? COULEURS.solidite, t.trait, PLEIN);
      for (const c of C.solidite.contours) traits(c.segments, COULEURS.solidite, 2, c.plein ? PLEIN : TIRETS);
      for (const t of C.solidite.tombe) etiquette(t.texte, t.x, t.y, COULEURS.texte, 'tombe', null);
      for (const a of C.solidite.autres) etiquette(a.nom, a.x, a.y, COULEURS.texte, 'structureAutre', a);
      if (C.solidite.fragilite) etiquette(C.solidite.fragilite, L / 2, d.places.carnet ? d.places.carnet.y - 14 : H - 80, COULEURS.texte, 'fragilite', null);
    }
    // (lot U1a, U1-4) les menaces : cercles de 30 px × e au moins, liserés noirs, tirets rouges, plaque « ✂ Scalpel 2:59 »
    for (const m of C.menaces) tracerMenace(ctx, m, d.e, largeurTexte);
    boitesAnnonces(vue, camera, d.e, largeurTexte, soucheDe, annonces);   // (réunion de T2a) où chaque mot se pose, l'un au-dessus de l'autre au besoin
    let a = 0;
    for (const e of C.epinglesRivales) {
      if (!muette('intention', e)) { ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.souches[e.org] ?? COULEURS.menace; ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, 2 * Math.PI); ctx.fill(); }   // (T2b-4, 219 d) sans mot, ce point ne disait rien à personne : son signe, ou son épingle, le remplace (signes.js)
      // (lot I4, § 2.3) la pastille du Troc proposé : un anneau de la souche autour de l'épingle
      if (e.pastille) { ctx.strokeStyle = COULEURS.souches[e.org] ?? COULEURS.menace; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 11, 0, 2 * Math.PI); ctx.stroke(); }
      if (e.texte) { const b = annonces[a++]; etiquette(e.texte, b.x, b.y, COULEURS.texte, 'intention', e); }
    }
    for (const q of C.poussees) { const b = annonces[a++]; etiquette(q.texte, b.x, b.y, COULEURS.texte, 'poussee', q); }
    ctx.setLineDash(PLEIN);
  }

  // Un bouton de décision de la feuille ; (J3, § 2.3) avec son aperçu sous son nom (les crans de la Retenue : le plafond,
  // puis N* du cran, décision 82 d) et, s'il est le cran tenu, data-tenu à 1.
  // (lot I3) La carte d'un site passe son rang k au contrôle (controle.bouton('vouer', k)) ; un bouton grisé (inactif :
  // [Nourrir d'abord] sans jeton libre) porte aria-disabled et data-inactif, et son toucher passe quand même au contrôle,
  // qui le refuse.
  // (lot I4c, décision 141 d ; U1-14) une décision d'une feuille d'I4 (signe et mot) : la classe u1b, le signe puis le mot,
  // comme les boutons de coin d'U1 ; son aperçu est son mot
  function decisionDe(x) {
    const b = bouton('action', x.nom, null, x.texte, () => (x.k !== undefined ? controle.bouton(x.nom, x.k) : controle.bouton(x.nom)));
    if (x.inactif) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('data-inactif', '1'); }
    if (x.signe !== undefined) {
      b.className += ' u1b'; b.textContent = '';
      creer('span', 'signe', null, b).textContent = insecable(x.signe); creer('span', 'mot', null, b).textContent = insecable(x.mot ?? '');
      return b;
    }
    if (x.apercu !== undefined) {
      creer('span', 'apercu', 'apercu', b).textContent = insecable(x.apercu);
      if (x.apercuEquilibre !== undefined) creer('span', 'apercu', 'equilibre', b).textContent = insecable(x.apercuEquilibre);
      b.setAttribute('data-tenu', x.tenu ? '1' : '0'); b.setAttribute('aria-pressed', x.tenu ? 'true' : 'false');
      b.lireHud = lireReglage(x.texte, [x.apercu, x.apercuEquilibre].filter(t => t !== undefined).join(', '));   // (T3-6, 267 d) l'appui long lisait « Pillersans plafondaucun équilibre »
    }
    return b;
  }

  // ---------------------------------------------------------------- l'image
  // (contre-épreuve du lot C2) les clés des listes refaites (décisions, crans, cartes, profil, addition du fantôme) sont
  // des tableaux gardés d'un redessin à l'autre et comparés valeur à valeur : un redessin qui ne change rien n'alloue rien
  const AUCUNE = Object.freeze([]);
  const cleDecisions = [], cleCrans = [], cleCartes = [], cleProfil = [], cleGrande = [];
  const presentes = [], BOUTONS_AUCUN = Object.freeze({ pouls: false, lame: false, lameArmee: false });
  // une clé s'ouvre, reçoit ses valeurs une à une (poser : réécrite où elle diffère) et se ferme : vrai si elle a changé
  let nCle = 0;
  const poser = (cle, v) => { if (cle[nCle] !== v) { cle[nCle] = v; cle.change = true; } nCle++; };
  const ouvrir = cle => { nCle = 0; cle.change = false; };
  const fermer = cle => { if (cle.length !== nCle) { cle.length = nCle; cle.change = true; } return cle.change; };

  /**
   * Pose le modèle du J2 (`m` : modeleHud avec notions) ; `vue`, `camera`, `etat` (controle.etat()) ; options : { solidite
   * (0, 1, 2), besoins (J3 : le lieu ouvre la lentille Besoins), fantome (le résultat lu au champ 31 par observer, ou null), carteResultat }.
   */
  // (lot V1 du J3, décision 148 b ; vu au banc, contact-1400-g4-03-merci) le panneau Objectif de la disposition u1 grandit
  // avec ses lignes (height: auto) : à Premier contact, ses deux voies le font passer sous la place de la Menace (99 px en
  // 1400 × 966). La Menace se pose sous son bas réel (offsetHeight, lu seulement quand elle est montrée), à l'écart de la
  // disposition, jamais plus haut que sa place ; sans mesure (hors d'un navigateur), à sa place.
  function sousObjectif() {
    const P = d.places, o = duHud.objectif;
    if (!P.menace || !P.objectif || !o) return;
    const h = o.offsetHeight, bas = Number.isFinite(h) && h > 0 ? P.objectif.y + h + Math.round(ECART_MENACE * d.e) : 0;
    // (S1-1d, S1-05) au portrait, elle est à côté de l'Objectif : elle garde sa place
    const y = Math.round(bas > P.menace.y && !d.portrait ? bas : P.menace.y) | 0;
    if (menace.hautHud !== y) { menace.style.top = px(y); menace.hautHud = y; }
  }
  // (contre-s1-1d.md, D1 ; La lampe, 1400 × 966 : 232 × 9 px) le panneau Pouls monté au paysage se pose sous le bas vrai de
  // l'Objectif, de la Menace et de l'Économie, qui grandissent avec leurs lignes (offsetHeight), sans descendre sur la menace qu'il
  // évite (limite), ses crans à 48 px × e au moins ; sans mesure (hors d'un navigateur), à sa place
  const placeMontee = { x: 0, y: 0, l: 0, h: 0 };
  function sousPanneaux(pp) {
    if (d.portrait || pp === d.places.feuille || !(pp.minimum > 0)) return pp;
    const P = d.places;
    let y = pp.y;
    if (duHud.objectif && P.objectif) y = Math.max(y, sous(duHud.objectif, P.objectif.y));
    if (P.menace) y = Math.max(y, sous(menace, menace.hautHud));
    if (duHud.economie && P.economie) y = Math.max(y, sous(duHud.economie, P.economie.y));
    if (y === pp.y) return pp;
    placeMontee.x = pp.x; placeMontee.y = y; placeMontee.l = pp.l; placeMontee.h = Math.max(pp.minimum, Math.min(pp.h, Math.floor(pp.limite - y)));
    return placeMontee;
  }
  // (corrections de S1-1f, m6 ; banc de la fenêtre) l'Objectif, la Menace et l'Économie grandissent avec leurs lignes : tant qu'une bulle
  // est montrée, leur place vraie est lue ici, et la bulle les évite à l'image qui suit (zonesBulle de hud.js) ; sans mesure (hors d'un
  // navigateur), ou caché, un panneau a une hauteur nulle et ne compte pas
  function mesurerPanneaux(bulle) {
    const V = bulle ? d.vraies ??= { change: false, objectif: { x: 0, y: 0, l: 0, h: 0 }, menace: { x: 0, y: 0, l: 0, h: 0 }, economie: { x: 0, y: 0, l: 0, h: 0 } } : d.vraies ?? null, P = d.places;
    if (V === null) return;
    V.change = false;   // (lu par la page : une mesure qui change demande l'image qui suit, même jeu arrêté)
    if (!bulle) { if (menace.hidden) V.menace.h = 0; return; }
    mesurer(V, V.objectif, duHud.objectif, P.objectif, false, 0); mesurer(V, V.menace, menace, alerte ? d.alerte : P.menace, false, !alerte && P.menace && Number.isFinite(menace.hautHud) ? menace.hautHud - P.menace.y : 0);
    mesurer(V, V.economie, duHud.economie, P.economie, true, 0);
  }
  // (S1-2c2) la plaque de la Menace au portrait, quand une rivale va dévorer ton cœur (placeAlerte de hud.js), ou sa place d'une seule ligne
  let alerte = false;
  function poserAlerte(plaque) {
    if (plaque === alerte) return;
    alerte = plaque; d.alerte = plaque ? placeAlerte(d) : null; placer(menace, plaque ? d.alerte : d.places.menace); menace.className = plaque ? 'place menace u1' : 'place menace';
  }
  // La bande de l'aperçu à sa place (zoneFantome de hud.js) ; au portrait, la page la mesure et la pose (feuille-doigt.js)
  function poserBande() { placer(fantome, zoneFantome(d, placeFantome)); }
  // (S1-2c2, vu aux captures) La bande prend la hauteur de son texte, lue ici et seulement quand le texte, le bouton à côté ou la place change :
  // l'aperçu d'une Morsure tient sur trois lignes à 1400 px, six à 390. Sans mesure (hors d'un navigateur), la place seule
  function mesurerBande(mots, deux) {
    if (d.portrait || (bandeDe === d && bandeMots === mots && bandeDeux === deux)) return;
    bandeDe = d; bandeMots = mots; bandeDeux = deux;
    const n = fantomeTexte.offsetHeight, h = n > 0 ? n + JEU_BANDE : 0;
    if ((d.bandeFantome ?? 0) === h) return;
    d.bandeFantome = h; poserBande();
  }
  // `droite` : le panneau est ancré à droite et grandit vers la gauche ; `bas` : de combien il est descendu sous sa place
  function mesurer(V, o, e, p, droite, bas) {
    const n = !e || !p || e.hidden ? 0 : e.offsetHeight, h = n > 0 ? n : 0, L = h > 0 ? e.offsetWidth : 0, l = h === 0 ? 0 : L > 0 ? L : p.l;
    const x = h === 0 ? 0 : droite ? p.x + p.l - l : p.x, y = h === 0 ? 0 : p.y + bas;
    if (o.x !== x || o.y !== y || o.l !== l || o.h !== h) { o.x = x; o.y = y; o.l = l; o.h = h; V.change = true; }
  }
  const sous = (e, haut) => { const h = e.hidden ? 0 : e.offsetHeight; return Number.isFinite(h) && h > 0 ? haut + h + ECART_MENACE : 0; };
  function image(m, vue, camera, etat, { solidite = 0, besoins = false, traces = false, carteResultat = null, muets: tus = null, premiere = false, trait = null, mot = null } = {}) {
    muets = tus;
    // (au J2 seulement : Éveil garde la feuille du J1 et son [Lever])
    // (T2b-26, 271 d) à l'Éveil, une fiche qui porte [Appel ici] a tous ses boutons ici, [Lever] compris
    if (decisionJ1 && (m.boutons || m.feuille?.decisions !== undefined)) montrer(decisionJ1, false);
    // le marqueur de menace
    // (décision 262) « Dévorer ou épargner ? » ouverte, ou son aperçu, dit la merci et son compte : le panneau, qui la rouvre, se tait. Au téléphone couché, il couvrait [Dévorer]
    const repond = m.menace && m.menace.genre === 'merci' && ((m.feuille && m.feuille.genre === 'traiter') || etat?.fantome?.acte === 'devorer' || etat?.fantome?.acte === 'epargner');
    montrer(menace, !!m.menace && !repond); poserAlerte(!!m.menace && m.menace.genre === 'sort' && d.portrait && !d.panneaux);
    if (m.menace && (d.panneaux || alerte)) {
      // (lot U1a, U1-4) le panneau Menace : mot, titre (le temps qui reste, lu par resteMenace comme la toile) et ligne
      if (menaceMot.parentNode !== menace) { menace.textContent = ''; menace.texteJ2 = undefined; menace.appendChild(menaceMot); menace.appendChild(menaceTitre); menace.appendChild(menaceLigne); }
      texte(menaceMot, m.menace.mot); texte(menaceTitre, m.menace.titre); texte(menaceLigne, m.menace.ligne); montrer(menaceLigne, !!m.menace.ligne);
      attribut(menace, 'data-genre', m.menace.genre);
      if (alerte) { const h = menace.offsetHeight; if (h > 0) d.alerte.h = h; } else sousObjectif();
    } else if (m.menace) {
      if (menaceMot.parentNode === menace) menace.texteJ2 = undefined;
      texte(menace, m.menace.court ?? m.menace.texte); attribut(menace, 'data-genre', m.menace.genre);
    }
    // Pouls et Lame
    const B = m.boutons ?? BOUTONS_AUCUN;
    montrer(pouls, B.pouls); if (!enBarre) montrer(lame, B.lame);
    if (armee !== !!B.lameArmee) { armee = !!B.lameArmee; motLame(); }
    attribut(hud, 'data-lame', B.lameArmee ? '1' : '0');   // (163 d) la Lame armée, les panneaux de texte laissent passer le trait (hud.js, STYLE_HUD)
    attribut(pouls, 'aria-pressed', m.pouls ? 'true' : 'false'); 
    if (!enBarre) { attribut(lame, 'data-armee', B.lameArmee ? '1' : '0'); attribut(lame, 'aria-pressed', B.lameArmee ? 'true' : 'false'); }
    barreOrdres.image(etat ?? {}, !!m.pioche, vue ? vue.jetons[JE_LIBRES] : 1, vue !== null && vue !== undefined && etat?.lame === true ? soucheEclairee(vue) : 0, m.propose ?? null, m.bandeau?.attente ?? -1);   // (S1-2c1) la barre et l'aide de l'ordre armé ; cachées sous la pioche
    // les décisions de la feuille
    const D = m.feuille && Array.isArray(m.feuille.decisions) ? m.feuille.decisions : AUCUNE;
    ouvrir(cleDecisions);
    let grille = false;
    for (let k = 0; k < D.length; k++) {
      poser(cleDecisions, D[k].nom); poser(cleDecisions, D[k].texte); poser(cleDecisions, D[k].apercu); poser(cleDecisions, D[k].apercuEquilibre); poser(cleDecisions, D[k].tenu); poser(cleDecisions, D[k].k); poser(cleDecisions, D[k].inactif);
      poser(cleDecisions, D[k].signe); poser(cleDecisions, D[k].mot);
      if (D[k].apercu !== undefined) grille = true;
    }
    // (décision 82 f) [Appel] de la feuille du gisement à colonie, après les crans
    const ap = m.feuille && m.feuille.appel ? m.feuille.appel : null;
    poser(cleDecisions, ap !== null ? ap.texte : null); poser(cleDecisions, ap !== null && ap.inactif === true);   // (274 c)
    if (fermer(cleDecisions)) {
      if (ap !== null) listeDecisions.replaceChildren(...D.map(decisionDe), decisionDe(ap));
      else listeDecisions.replaceChildren(...D.map(decisionDe));
    }
    // (décision 82 d) les boutons à aperçu (la Retenue) sur deux colonnes ; au portrait, Vu, les boutons, puis Pourquoi
    // (lot I4) plus de 3 boutons sans aperçu (la feuille de la rivale de l'acte II) : la grille de 2 colonnes ; au portrait, ce que la largeur en tient, 3 à 390 px
    // (lot I4c, décision 141 d) une feuille d'I4 sous la grammaire d'U1 : data-u1, ses boutons en ligne (sans grille)
    const u1 = !!(m.feuille && m.feuille.u1);
    if (duHud.feuille) attribut(duHud.feuille, 'data-u1', u1 ? '1' : '0');
    if (duHud.feuille) attribut(duHud.feuille, 'data-grille', u1 ? '0' : grille ? '1' : D.length > 3 ? '2' : '0');
    // (lot U1c, U1-11) la feuille en cartes : data-cartes, et son entête
    const enCartes = !!(m.feuille && m.feuille.cartes);
    if (duHud.feuille) attribut(duHud.feuille, 'data-cartes', enCartes ? '1' : '0');
    montrer(entete, enCartes);
    if (enCartes) { texte(enteteTitre, m.feuille.titre); texte(enteteArret, m.feuille.arret); montrer(enteteArret, m.feuille.arret !== null); }
    const auDoigt = d.portrait && !enCartes && (D.length > 0 || ap !== null) && m.feuille.vu?.length > 0;   // (254 b 1)
    montrer(ficheTitre, auDoigt); if (auDoigt) { texte(ficheTitre, m.feuille.vu[0]); attribut(ficheTitre, 'data-haut', m.feuille.haut === 2 ? '2' : '1'); } if (duHud.feuille) attribut(duHud.feuille, 'data-titre', auDoigt ? '1' : '0');
    // (lot I4, § 3.3) la feuille de Troc garde [‹] sous le fantôme en attente (T4)
    montrer(decisions, (D.length > 0 || ap !== null) && (!m.fantome || (m.feuille !== null && m.feuille.genre === 'troc')));
    // le panneau Pouls
    const rangees = m.pouls ? m.pouls.rangees : AUCUNE;
    montrer(panneau, rangees.length > 0); montrer(crans, rangees.length > 0);
    if (rangees.length) {
      // les places des crans ne changent qu'avec la disposition ou les rangées présentes
      // (lot U1d, U1-12) la place du panneau : celle de la feuille, ou au-dessus de la cible d'une menace (m.pouls.place,
      // placePouls de hud.js : le panneau ne se pose plus sur la lampe)
      const pp = sousPanneaux(m.pouls.place || d.places.feuille);
      ouvrir(cleCrans);
      poser(cleCrans, d); poser(cleCrans, pp.x); poser(cleCrans, pp.y); poser(cleCrans, pp.l); poser(cleCrans, pp.h);
      for (let k = 0; k < rangees.length; k++) {
        const R = rangees[k];
        poser(cleCrans, R.parametre); poser(cleCrans, R.etat ?? '');
        for (let j = 0; j < R.crans.length; j++) { poser(cleCrans, R.crans[j].valeur); poser(cleCrans, R.crans[j].texte); poser(cleCrans, R.crans[j].detail); poser(cleCrans, R.crans[j].effet ?? ''); poser(cleCrans, R.crans[j].fait ?? ''); poser(cleCrans, R.crans[j].etat ?? ''); poser(cleCrans, !!R.crans[j].courant); }
      }
      if (fermer(cleCrans)) {
        presentes.length = 0;
        for (const r of rangees) presentes.push(r.parametre);
        const enfants = [];
        placer(panneau, pp);
        for (const c of cransPouls(d, presentes, pp)) {
          const R = rangees.find(r => r.parametre === c.parametre), k = R.crans.findIndex(x => x.valeur === c.valeur), cr = R.crans[k];
          // (contre-s1-1d.md, D2) au portrait, trois crans de 112 px n'ont pas la place de ces mots : une ligne au-dessus de la
          // rangée dit le cran en cours et son verrou
          if (d.portrait && k === 0 && R.etat) {
            const t = creer('div', 'etatRangee', null, null); creer('span', null, null, t).textContent = insecable(R.etat); creer('span', 'parPouls', null, t).textContent = insecable(PAR_POULS);
            t.style.left = px(c.x); t.style.top = px(c.y - ENTETE_RANGEE); t.style.width = px(pp.l - 2 * (c.x - pp.x)); t.style.height = px(ENTETE_RANGEE); enfants.push(t);
          }
          const b = bouton('place cran', 'cran', null, cr.texte, () => controle.bouton('cran', c.parametre, c.valeur));
          // (lot U1d, U1-13) sous u1, deux lignes : le nom du cran (16 px, gras) puis ses chiffres (14 px)
          if (d.u1 && cr.nom) { b.className += ' mots'; b.textContent = ''; creer('span', 'nom', null, b).textContent = insecable(cr.etat && cr.bref && c.l < CRAN_ETROIT ? cr.bref : cr.nom); const t = creer('span', 'detail', null, b); t.textContent = insecable(cr.effet && cr.court ? cr.court : cr.detail);
            // « veines + 14,8 S par pouls » : 165,4 px mesurés pour une colonne de 165 ; coupée, sa ligne de plus sortait du cran
            if (!cr.court) t.style.whiteSpace = 'nowrap'; }
          else if (d.portrait && cr.nom) { b.className += ' mots'; b.textContent = ''; creer('span', 'nom', null, b).textContent = insecable(cr.bref ?? cr.nom); const t = creer('span', 'detail', null, b); t.textContent = insecable(prixBref(cr.fait && cr.court ? cr.court : cr.detail)); b.style.padding = '3px 4px';
            // (245 a) ce qu'il fait, à la taille du téléphone aussi ; sa colonne le coupe en deux lignes. « veines + 29,6 S » : 102,3 px mesurés, une colonne de 109 à 390 px de large, 99 à 360, plus ses bords
            if (cr.fait) { t.style.whiteSpace = 'nowrap'; const f = creer('span', 'effet', null, b); f.textContent = insecable(cr.fait); f.style.whiteSpace = 'normal'; } }
          // (lot U1e, 138 c) ce que fait le cran et ce qu'il risque, puis « en cours » en haut à droite du cran tenu
          if (d.u1 && cr.nom && cr.effet) creer('span', 'effet', null, b).textContent = insecable(cr.effet);
          if (d.u1 && cr.nom && cr.etat) creer('span', 'etat', null, b).textContent = insecable(cr.etat);
          b.setAttribute('data-parametre', c.parametre); b.setAttribute('data-valeur', String(c.valeur)); b.setAttribute('data-courant', cr.courant ? '1' : '0'); b.lireHud = lireReglage(cr.nom, cr.fait || cr.detail);
          placer(b, c); enfants.push(b);
        }
        crans.replaceChildren(...enfants);
      }
    }
    // le fantôme en attente ; (254 b 1) au portrait, la feuille dont il vient se cache le temps d'y répondre
    montrer(fantome, !!m.fantome); attribut(hud, 'data-devis', m.fantome ? '1' : '0');
    mesurerPanneaux(m.bulle != null || m.emergences?.length > 0 || m.motsCarte === true || m.menace != null || muets !== null || m.feuille != null);   // (S1-2c2) les mots de la carte les évitent aussi ; (T2b-4) ses signes de même ; (226 b) une feuille aussi, dont la carte montre le trait
    if (m.fantome) {
      // (lot I4) [Confirmer] grisé quand le contrôle le refuserait (confirmerInactif de hud.js)
      attribut(confirmer, 'aria-disabled', m.fantome.inactif ? 'true' : 'false'); attribut(confirmer, 'data-inactif', m.fantome.inactif ? '1' : '0');
      // (sprint S1, lot S1-1d, § 3.3 point 5) l'acte, ses termes nommés, qui meurt, l'Humeur et le jeton (texteFantome de hud.js).
      // Avant, écrit ici : « Morsure · + 23 − 8 … · 8 meurent · 3 tombent », « Épargner · Fantôme 40 % » (lot V1, M2)
      texte(fantomeTexte, m.fantome.texte);
      const loin = m.fantome.appelJusquici !== undefined, aussi = m.fantome.appelIci !== undefined, corps = m.fantome.autreCorps !== undefined, leve = m.fantome.leverRetracter !== undefined, deux = loin || aussi || corps || leve; montrer(lever, leve);
      montrer(jusquici, loin); if (loin) texte(jusquici, m.fantome.appelJusquici); texte(confirmer, m.fantome.confirmer); montrer(ici, aussi); if (aussi) texte(ici, m.fantome.appelIci); montrer(autre, corps); if (corps) texte(autre, m.fantome.autreCorps);
      mesurerBande(m.fantome.texte, deux);
    }
    // (lot I3, J3-95) l'annonce d'un refus
    // (décision 154 c) au portrait, qui n'a pas le panneau Économie, cette place dit aussi ce que fait le corps sans Appel
    // (T2b-17, 245 c) l'état du corps se tait tant qu'une feuille, le carnet, une bulle ou une consigne se lit au bas du téléphone ; un refus s'écrit à côté (placeRefus)
    const pris = d.portrait && d.panneaux ? m.basPris ?? 0 : 0, dit = m.refus ?? (refusPortrait && pris === 0 ? m.etatCorps ?? null : null);
    // (S1-1e, vu aux captures de T1) ni l'un ni l'autre sous une carte pleine : un refus vit 90 tics, et la partie finie les arrête
    montrer(refusLigne, dit !== null && montree === null);
    // (164 h) la bulle dit déjà la cause sous le doigt : la ligne se tait à l'œil et reste dans la page, qu'un lecteur d'écran la lise (WCAG 4.1.3)
    const muet = m.refusMuet === true;
    if (muet !== refusMuet) { refusMuet = muet; refusLigne.style.clipPath = muet ? 'inset(50%)' : ''; }
    // (décision 211, vu aux images à 390 px) sa place tant qu'elle se voit : elle s'écrit sur la table, et les mots de la carte et de l'aperçu ne vont pas dessous (principal.js)
    d.ligneDite = dit !== null && montree === null && !muet ? ligneDite : null;
    const ton = m.refus == null || m.nouvelle === true ? COULEUR_ETAT : COULEUR_REFUS;   // (décision 154 c) un état n'est pas un refus ; (161 g) un ordre servi non plus
    if (ton !== refusTon) { refusTon = ton; refusLigne.style.color = ton; }
    if (dit !== null) {
      const eco = d.u1 && duHud.economie && !duHud.economie.hidden && duHud.economie.offsetWidth > 0 ? duHud.economie.offsetWidth : 0, monte = surDisque(d, m.pouls ?? null);
      if (eco !== refusEconomie || monte !== refusMonte || m.hautRefus !== refusHaut || refusAlerte !== (d.alerte ?? null) || refusPris !== pris || refusEcarte !== (m.refusEcarte ?? null) || refusPuces !== d.places.puces.y) placerRefus(d, d.largeur, eco, monte, m.hautRefus, pris, m.refusEcarte ?? null);   // (154 q.5, 260 a 2) hors des menaces
      texte(refusTexte, dit.texte);
    }
    // la pioche ; (lot P1, décision 122 c) jamais sous une carte pleine (fin, acte, titre, aide, page) : la pioche vient
    // avant la carte de fin (seance.issue(), page.js), et un contrôle qui la garde encore ne la remontre pas par-dessus
    montrer(pioche, !!m.pioche && montree === null);
    if (m.pioche) {
      const P = m.pioche;
      texte(piocheTitre, P.titre ?? PIOCHE.titre);
      ouvrir(cleProfil);
      for (const v of P.profil) poser(cleProfil, v);
      if (fermer(cleProfil)) texte(piocheProfil, P.profil.join(' · '));
      const prog = A.progression();
      ouvrir(cleCartes);
      poser(cleCartes, P.focus); poser(cleCartes, Math.round(prog * 50)); poser(cleCartes, carteResultat); poser(cleCartes, P.fantome);
      poser(cleCartes, P.planche);
      for (const c of P.cartes) {
        poser(cleCartes, c.k); poser(cleCartes, c.x); poser(cleCartes, c.y); poser(cleCartes, c.l); poser(cleCartes, c.h); poser(cleCartes, c.nom); poser(cleCartes, !!c.fantome);
        poser(cleCartes, c.revers); poser(cleCartes, c.apercu); poser(cleCartes, c.vignette);
      }
      if (fermer(cleCartes)) {
        piocheCartes.replaceChildren(...P.cartes.map(c => {
          const e = bouton('cartePioche', 'carte', null, '', () => controle.bouton('carte', c.k));
          e.setAttribute('data-k', String(c.k)); e.setAttribute('aria-pressed', String(P.focus === c.k));
          e.style.left = px(c.x); e.style.top = px(c.y); e.style.width = px(c.l); e.style.height = px(c.h);
          if (P.focus === c.k) e.style.borderColor = '#ece5d0';
          const n = creer('div', null, null, e); n.textContent = insecable(c.nom); n.style.cssText = 'font-size:16px;font-weight:600;margin-bottom:8px';
          // (décision 92 d) le revers écrit, l'aperçu analytique, la vignette de la planche (B, l'allèle : décision 93 c du J2) : la toucher ouvre la
          // carte comme ailleurs sur elle ; la bascule A et B se fait sur la planche de la carte en grand
          if (c.revers) { const r = creer('div', null, 'revers', e); r.textContent = insecable(c.revers); r.style.marginBottom = '6px'; }
          if (c.apercu) { const a = creer('div', null, 'apercu', e); a.textContent = insecable(c.apercu); a.style.cssText = 'margin-bottom:6px;color:#e8c890'; }
          if (c.planche && c.vignette > 0) {
            const v = creer('img', null, 'vignette', e), b = c.planche.montree === 'B';
            v.setAttribute('src', b ? c.planche.b : c.planche.a); v.setAttribute('alt', c.planche.legendes[b ? 1 : 0]);
            v.style.cssText = 'display:block;margin:0 auto;border-radius:6px;image-rendering:pixelated';
            v.style.width = px(c.vignette); v.style.height = px(c.vignette);
          }
          if (c.fantome) {
            const f = bouton('action', 'fantomeCarte', e, P.fantome, () => A.fantomeCarte(c.k));
            f.style.cssText = 'display:block;width:100%;min-height:48px;margin-top:8px';
            f.addEventListener('click', ev => { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); });
            if (P.focus === c.k && prog > 0) {
              const barre = creer('div', null, 'barre', e);
              barre.style.cssText = `height:6px;margin-top:8px;border-radius:3px;background:linear-gradient(to right,#ece5d0 ${Math.round(prog * 100)}%,rgba(236,229,208,0.2) ${Math.round(prog * 100)}%)`;
            }
            if (P.focus === c.k && carteResultat) { const r = creer('div', null, 'resultat', e); r.textContent = insecable(carteResultat); r.style.marginTop = '8px'; }
          }
          return e;
        }));
      }
      // (décision 92 d) la carte ouverte en grand
      const G = P.grande ?? null;
      montrer(grande, !!G);
      if (G) {
        const C = G.carte;
        ouvrir(cleGrande);
        poser(cleGrande, G.k); poser(cleGrande, G.place.x); poser(cleGrande, G.place.y); poser(cleGrande, G.place.l); poser(cleGrande, G.place.h); poser(cleGrande, G.cote);
        poser(cleGrande, C.nom); poser(cleGrande, C.revers); poser(cleGrande, C.apercu); poser(cleGrande, P.planche); poser(cleGrande, P.fermer);
        if (C.chiffres) for (const l of C.chiffres.lignes) for (const v of l) poser(cleGrande, v);
        if (fermer(cleGrande)) remplirGrande(G, C, P);
      }
      prendre.disabled = !P.prendre.actif;
      montrer(passer, !!P.passer);
      montrer(piocheAttente, !!P.attente); texte(piocheAttente, P.attente);
    }
    if (vue && camera) dessiner(vue, camera, etat, solidite, besoins, traces, premiere, trait, mot);
  }

  // (décision 92 d) Remplit la carte en grand `G` (piocheModele : place, cote, carte) : nom, revers, aperçu, la table des
  // chiffres d'arène, la planche A/B (les deux corps côte à côte, la montrée cerclée ; la toucher bascule), [Fermer]
  function remplirGrande(G, C, P) {
    placer(grande, G.place);
    const n = creer('div'); n.textContent = insecable(C.nom); n.style.cssText = 'font-size:16px;font-weight:600;margin-bottom:8px';
    const r = creer('div'); r.textContent = insecable(C.revers); r.style.marginBottom = '6px';
    const a = creer('div'); a.textContent = insecable(C.apercu); a.style.cssText = 'margin-bottom:6px;color:#e8c890';
    const t = creer('table', null, 'chiffres'); t.style.cssText = 'border-collapse:collapse;margin-bottom:8px;font-size:14px;line-height:18px';
    if (C.chiffres) {
      for (const l of [C.chiffres.entetes, ...C.chiffres.lignes]) {
        const tr = creer('tr', null, null, t);
        l.forEach((v, j) => { const c = creer(j === 0 || l === C.chiffres.entetes ? 'th' : 'td', null, null, tr); c.textContent = insecable(v); c.style.cssText = `padding:0 10px 0 0;text-align:${j === 0 ? 'left' : 'right'};font-weight:${l === C.chiffres.entetes ? 600 : 400}`; });
      }
    }
    const planche = creer('div', null, 'planche-grande');
    planche.style.cssText = 'display:flex;gap:8px;justify-content:center;cursor:pointer';
    planche.addEventListener('click', () => controle.bouton('planche'));
    if (C.planche !== null) for (const [j, src] of [[0, C.planche.a], [1, C.planche.b]]) {   // (décision 230 g) sans planche livrée, ni image ni légende
      const f = creer('div', null, null, planche), i = creer('img', null, null, f), montree = (j === 1) === (P.planche === 'B');
      i.setAttribute('src', src); i.setAttribute('alt', C.planche.legendes[j]); i.setAttribute('aria-pressed', String(montree));
      i.style.cssText = `display:block;border-radius:6px;image-rendering:pixelated;box-sizing:border-box;border:2px solid ${montree ? '#ece5d0' : 'transparent'};opacity:${montree ? 1 : 0.55}`;
      i.style.width = px(G.cote); i.style.height = px(G.cote);
      const leg = creer('div', null, null, f); leg.textContent = insecable(C.planche.legendes[j]); leg.style.cssText = `text-align:center;font-weight:${montree ? 600 : 400}`;
    }
    const f = bouton('action', 'fermer', null, P.fermer, () => controle.bouton('fermer'));
    f.setAttribute('data-role', 'fermer-grande'); f.style.cssText = 'display:block;margin:8px auto 0;min-width:120px;min-height:48px';
    grande.replaceChildren(n, r, a, t, ...(C.planche !== null ? [planche] : []), f);
  }

  // ---------------------------------------------------------------- les cartes pleines
  function remplir(carte, elements) { carte.replaceChildren(...elements); }
  const titreDe = (tag, t) => { const e = creer(tag); e.textContent = insecable(t); return e; };
  // (lot P1, 122 c) la pioche aussi : une carte pleine qui s'ouvre la cache aussitôt ; à la fermeture, l'image suivante
  // la rend si le contrôle l'a encore (montree null)
  function cacher() { for (const e of [titre, fin, acte, aide, pageCarnet, pioche, refusLigne]) montrer(e, false); montree = null; }
  /**
   * (Lot L2-5, décision 119 c) À chaque image (principal.js) : le rang du lieu et la page du carnet (carnet.page()). Le
   * bouton se montre au lieu qui a sa page ; « page neuve » tant que la page ouverte n'est pas lue. Aucune carte, aucun
   * bouton du contrôle : le jeu continue. Une page qui redevient null (une autre partie) efface la lecture.
   * (Décision 245 b, lot T3-3) La page que la carte de titre a montrée n'est pas neuve, à aucune partie du lieu : forme d'avant, elle se marquait au premier cul-de-sac, et on rouvrait le même texte.
   */
  function carnetImage({ rang, page = null }) {
    if (page === null || rang !== etatCarnet.rang) etatCarnet.lue = false;
    etatCarnet.rang = rang; etatCarnet.page = page;
    // (sans allocation : la règle des redessins, J1-21) la logique de boutonCarnetModele, sans son objet
    const montre = carnetMontre(rang), marque = marqueCarnet(montre, page, etatCarnet.lue || etatCarnet.donnee === rang);
    // (vu au conteneur) une carte pleine montrée (titre, aide, fin, page) cache le bouton
    montrer(carnetPage, montre && montree === null);
    const cle = marque ?? '';
    if (cle !== etatCarnet.cle) {
      etatCarnet.cle = cle;
      if (marque) carnetPage.setAttribute('data-marque', marque); else carnetPage.removeAttribute('data-marque');
      texte(carnetPage, marque ? TEXTE_CARNET_MARQUE : CARNET_ACTE_II.bouton);
    }
  }
  /** La page du lieu sur sa carte pleine ; [Fermer] appelle `retour`. La page est lue. */
  function ouvrirPage(retour) {
    const p = pageDuLieu(etatCarnet.rang), boutons = creer('div', 'boutons');
    bouton(null, 'fermer', boutons, texteBouton('fermer'), () => retour());
    remplir(pageCarnet, [titreDe('h2', p.titre), titreDe('p', p.texte), boutons]);
    etatCarnet.lue = true;
    cacher(); montrer(pageCarnet, true); montree = 'page';
  }
  function fermerPage() { cacher(); carnetImage({ rang: etatCarnet.rang, page: etatCarnet.page }); }
  /** La carte de titre du lieu (`t` : seance.carteTitre()) ; [Continuer] s'il y a une sauvegarde ; [Gestes] ouvre l'aide. */
  function montrerTitre(t, { sauvegarde = false } = {}) {
    const boutons = creer('div', 'boutons');
    if (sauvegarde) bouton(null, 'continuer', boutons, ETIQUETTES.continuer, () => A.reprendre());
    bouton(null, 'commencer', boutons, ETIQUETTES.commencer, () => A.commencer());
    bouton(null, 'gestes', boutons, texteBouton('gestes'), () => montrerAide(() => { cacher(); montrer(titre, true); montree = 'titre'; }, t.notions, t.pioche === true));
    const q = titreDe('p', t.question); q.style.fontStyle = 'normal';
    remplir(titre, [titreDe('h1', ETIQUETTES.jeu), titreDe('h2', t.titre), q, titreDe('h3', t.page.titre), titreDe('p', t.page.texte), boutons]);
    cacher(); montrer(titre, true); montree = 'titre'; pageDonnee(t.rang);
  }
  /** (245 b) La carte de titre du lieu `rang` a donné sa page à lire ; [Rejouer] et une reprise la passent : elle l'avait donnée avant. */
  function pageDonnee(rang) { etatCarnet.donnee = rang; }
  /** (Décision 159 a) La carte de titre pendant que la nouvelle version du site se charge : une ligne à la place des boutons. */
  function montrerMiseAJour() {
    const boutons = titre.querySelector('.boutons'), l = titreDe('p', ETIQUETTES.nouvelleVersion);
    l.setAttribute('data-role', 'nouvelle-version');
    if (boutons) boutons.replaceChildren(l);
  }
  /** (T3-3) Une ligne d'une carte de fin ne commence ni par une ponctuation, ni par un point médian : « · Alliance 55 % ». */
  const pointColle = t => t.replaceAll(' ·', '\u00a0·');
  /** La carte de fin d'un lieu (`carte` : seance.issue()). */
  function montrerFin(carte) {
    const boutons = creer('div', 'boutons'), lignes = creer('div', 'lignes'), mo = carteFinLieuModele(carte);
    // (décision 159 b) la cause juste sous le titre, sur des lignes courtes. (Décision 250 b) chacune à son rang : la première ligne, la plus grande ; les causes, blanches ; le geste, jaune ; le lieu, la durée et le
    // pic sur une seule ligne grise (hud.js, STYLE). Forme d'avant : toutes pareilles, et l'en-tête sur trois lignes
    const ligne = (genre, dit, dans = lignes) => { const l = creer('div', null, null, dans); l.textContent = insecable(pointColle(dit)); if (genre) l.setAttribute('data-genre', genre); return l; };
    for (const b of mo.blocs) ligne(b.genre, b.texte);
    ligne('entete', mo.lignes.slice(0, ENTETE_FIN).join(' · '));
    // (250 c) les axes et le Profil d'une victoire, pliés sous un mot à toucher
    if (mo.profil.length > 0) {
      const plie = creer('div', null, 'profil-lignes'), mot = bouton(null, 'profil', lignes, TON_PROFIL, () => { plie.hidden = !plie.hidden; mot.setAttribute('aria-expanded', String(!plie.hidden)); });
      mot.setAttribute('aria-expanded', 'false'); plie.hidden = true; lignes.appendChild(plie); for (const l of mo.profil) ligne(null, l, plie);
    }
    if (carte.boutons.includes('continuer')) bouton(null, 'continuer', boutons, ETIQUETTES.continuer, () => A.continuer());
    bouton(null, 'rejouer', boutons, ETIQUETTES.rejouer, () => A.rejouer());
    // (lot L2-5, 119 c) la page du carnet reste lisible après la fin : [Carnet], quand elle s'est ouverte ; [Fermer] rend
    // cette carte de fin
    // (T3-3) et sur toute carte de fin du lieu qui a sa page : gagné sans cul-de-sac, le dédale ne la montrait pas, alors que sa carte de titre la donne à lire
    if (carnetMontre(carte.rang)) bouton(null, 'carnet', boutons, CARNET_ACTE_II.bouton, () => ouvrirPage(() => { cacher(); montrer(fin, true); montree = 'fin'; }));
    remplir(fin, [titreDe('h2', mo.titre), lignes, boutons]);
    cacher(); montrer(fin, true); montree = 'fin';
  }
  /**
   * La carte « Fin de l'acte I » (`carte` : seance.issue() de genre 'acte'). (Lot L3, tâche 4 ; décision 144 d) [Continuer]
   * vers Carmin, avant [Rejouer l'acte], quand la séance l'offre (Carmin livré à l'écran).
   */
  function montrerFinActe(carte) {
    const mo = carteFinActeModele({ sort: carte.sort, profil: carte.profil, locus: carte.locus, allele: carte.allele });
    const boutons = creer('div', 'boutons'), lignes = creer('div', 'lignes');
    for (const l of mo.lignes) creer('div', null, null, lignes).textContent = insecable(pointColle(l));
    if (Array.isArray(carte.boutons) && carte.boutons.includes('continuer')) bouton(null, 'continuer', boutons, ETIQUETTES.continuer, () => A.continuer());
    bouton(null, mo.bouton.nom, boutons, mo.bouton.texte, () => A.rejouerActe());
    remplir(acte, [titreDe('h2', mo.titre), lignes, boutons]);
    cacher(); montrer(acte, true); montree = 'acte';
  }
  /**
   * (Décision 93 a du J2) L'aide des gestes : « Les gestes », une ligne par geste de AIDE_GESTES (dans son ordre), et
   * [Fermer], qui appelle `retour` (la carte de titre qui l'a ouverte ; sans elle, l'aide se cache). (Lot I5-dédale)
   * `notions` : celles du lieu (carteTitre().notions) ; un geste de l'acte II s'ajoute quand sa notion est ouverte (aideGestes).
   * (Lot U1d, U1-14) Les gestes de l'acte I aussi suivent les notions ; `pioche` (carteTitre().pioche) ajoute la pioche.
   * (Décision 190 g) Le titre et [Fermer] sont dans une tête qui ne défile pas ; les ordres de la barre viennent d'abord, le choix
   * des raccourcis à la fin ; la page rouverte repart du haut.
   */
  function montrerAide(retour = cacher, notions = [], pioche = false) {
    const h = titreDe('h2', AIDE_TITRE); h.setAttribute('data-role', 'aide-titre');
    const lignes = creer('div', 'lignes');
    for (const [cle, t] of aideGestes(notions, { pioche })) {
      const l = creer('div', null, 'geste', lignes); l.setAttribute('data-geste', cle); l.textContent = insecable(t);
      l.style.cssText = 'max-width:32em;margin:0 auto 12px;text-align:left';
    }
    const tete = creer('div', 'tete', 'aide-tete'); tete.appendChild(h);
    bouton(null, 'fermer', tete, texteBouton('fermer'), () => retour());
    // (S1-2c2, décision 164 h ; WCAG 2.1.4) couper les raccourcis d'une lettre : l'état se lit sur le bouton, ce qu'il change dessous
    const R = actions.raccourcis, pied = [];
    if (R) {
      const choix = creer('div', null, 'raccourcis'), dit = creer('div', null, 'raccourcis-dit');
      const b = bouton(null, 'raccourcis', choix, '', () => { R.changer(!R.actifs()); ecrireChoix(); if (typeof b.focus === 'function') b.focus(); });
      const ecrireChoix = () => { const [etat, change] = R.actifs() ? RACCOURCIS.actifs : RACCOURCIS.coupes; texte(b, etat); texte(dit, change); };
      dit.setAttribute('role', 'status'); dit.style.cssText = 'margin-top:6px;color:#c9c1ab'; choix.appendChild(dit);
      choix.style.cssText = 'max-width:32em;margin:16px auto 0;text-align:left'; b.style.cssText = 'min-height:44px;padding:8px 14px';
      ecrireChoix(); pied.push(choix);
    }
    remplir(aide, [tete, lignes, ...pageDesSignes(creer, notions), ...pied]);   // (T2b-4, 206 b 5) « Les signes », sous les gestes
    cacher(); montrer(aide, true); montree = 'aide'; aide.scrollTop = 0;
  }
  return { disposer, placerRefus, image, carnet: carnetImage, pageDonnee, titre: montrerTitre, miseAJour: montrerMiseAJour, fin: montrerFin, finActe: montrerFinActe, aide: montrerAide, cacher, mots: () => mots.liste, noter: mots.noter, contexte: () => ctx, carteMontree: () => montree, disposition: () => d };
}
