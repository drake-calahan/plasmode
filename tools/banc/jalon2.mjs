// Banc du jalon 2 (cahier du jalon 2, § 7.10, tâches 3 et 5 ; critère J2-60) : la campagne de l'acte I jouée sur la page
// du jeu par de vrais événements, au conteneur (tools/conteneur.mjs, Chromium sans tête, rendu logiciel) :
//   node tools/conteneur.mjs tools/banc/jalon2.mjs --largeur 823 --hauteur 707 --attente 3000 \
//        --requete "mute&touch&banc&campagne=1&graine=1&vitesse=0&robot=1&doigt&forme=paysage"
//   (portrait : --largeur 369 --hauteur 905 … &forme=portrait ; souris : --largeur 1280 --hauteur 720, sans touch ni doigt,
//    &forme=souris)
// (I7, décision 90 c) Le robot joue l'automate à l'écran : à chaque instant de décision (tic 0, fins de pouls, pioche
// ouverte), il lit ce que l'écran montre, window.__v2.observer() relu en JSON, et décide par la politique à l'écran du lieu
// (robot-ecran.mjs : celle du Scripté réécrite sur observer(), deciderEcran à Éveil) ; il ne lit plus le conseil du
// Scripté que la page calcule (&robot=1).
// Il traduit chaque commande en gestes (glisser du corps pour l'Appel, la Morsure relâchée sur une cellule d'Azur à 2
// cellules au moins de son bord, auCoeurDe sur la carte d'observer(), la question pour remplacer, la feuille d'une épingle
// pour Lever et Poussée ici, la feuille d'une structure pour Rétracter, Pouls puis le cran, Lame armée puis un glisser ou
// le glisser au bouton droit pour la coupe, la feuille Traiter, la carte puis [Prendre]) ; chaque acte à fantôme attend
// que le fantôme soit prêt, puis [Confirmer]. Chaque geste doit journaliser sa commande (window.__v2.journal). Le temps
// passe par window.__v2.jusquaDecision (vitesse 0 : le rendu logiciel du conteneur ne tient pas la cadence ; les images y
// sont fidèles, les durées non). Le bruit des gestes : ± 12 px par axe, tiré du hachage (essai, tic, rang du point).
// Captures désignées (§ 7.10, tâche 5) : docs/v2/j2/captures/c2-<numéro>-<lieu>-<profil>.png, prises au fil de la campagne
// quand leur moment vient (&captures=0 : aucune).
// Rend un rapport JSON : par lieu les essais, l'issue, les commandes conseillées et journalisées, les gestes manqués, les
// erreurs de la console, les captures, et (souris) le glisser droit sans mouvement de vue, le bouton du milieu et les flèches.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { creerRobotEcran, relireObservation, EXPR_OBSERVER } from './robot-ecran.mjs';
import { auCoeurDe } from '../../src/interface/automates/ecran.js';

const attendre = ms => new Promise(r => setTimeout(r, ms));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOSSIER = path.join(racine, 'docs', 'v2', 'j2', 'captures');
// le hachage du bruit (entier 32 bits, comme hash32 de la logique, que l'outil n'importe pas)
function hache(a, b) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return h >>> 0; }

export default async (a) => {
  const ici = new URL(await a.eval('location.href'));
  const doigt = ici.searchParams.has('doigt'), profil = ici.searchParams.get('forme') || (doigt ? 'paysage' : 'souris');
  // (décision 92 d) &captures=d92 : les seules captures du lot d92 (la pioche, une carte ouverte en grand sur sa planche B,
  // la carte « Fin de l'acte I »), aux trois profils, sous docs/v2/j2/captures/d92-<quoi>-<profil>.png
  const d92 = ici.searchParams.get('captures') === 'd92';
  const captures = ici.searchParams.get('captures') !== '0' && !d92, BRUIT = Number(ici.searchParams.get('bruit') ?? 12);
  // une lecture qui ne revient pas en 90 s est une erreur (la page ne répond plus) : le robot le dit au lieu d'attendre
  const lire = async expr => {
    let minuterie;
    const delai = new Promise((_, ko) => { minuterie = setTimeout(() => ko(new Error(`la page ne répond plus (${expr.slice(0, 60)})`)), 90e3); });
    try { return JSON.parse(await Promise.race([a.eval(`JSON.stringify((${expr}) ?? null)`), delai])); }
    catch (e) { if (/ne répond plus/.test(e.message)) await profilBloque(); throw e; }
    finally { clearTimeout(minuterie); }
  };
  // la page bloquée : 5 s de profil V8 disent quelles fonctions tiennent le fil (url:ligne, échantillons)
  async function profilBloque() {
    const borne = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('le profileur ne répond pas : le fil de la page est pris hors de JavaScript')), ms))]);
    try {
      await borne(a.send('Profiler.enable'), 20e3); await borne(a.send('Profiler.start'), 20e3); await attendre(5000);
      const { result: { profile } } = await borne(a.send('Profiler.stop'), 20e3);
      const n = new Map(); for (const s of profile.samples) n.set(s, (n.get(s) || 0) + 1);
      const l = profile.nodes.map(x => [n.get(x.id) || 0, `${x.callFrame.functionName || '(anonyme)'} ${x.callFrame.url.split('/').slice(-2).join('/')}:${x.callFrame.lineNumber + 1}`]).filter(x => x[0] > 0).sort((p, q) => q[0] - p[0]).slice(0, 12);
      for (const [k, f] of l) console.error(`  profil ${k} ${f}`);
    } catch (e) { console.error('  profil impossible : ' + e.message); }
  }
  const VERBEUX = ici.searchParams.has('verbeux');
  // un événement d'entrée qui n'est pas acquitté en 60 s : la page ne répond plus (profil, puis erreur)
  const envoyer = a.send;
  a.send = async (methode, params) => {
    if (!methode.startsWith('Input.')) return envoyer(methode, params);
    let minuterie;
    const delai = new Promise((_, ko) => { minuterie = setTimeout(() => ko(new Error(`la page ne répond plus (${methode})`)), 60e3); });
    try { return await Promise.race([envoyer(methode, params), delai]); }
    catch (e) { if (/ne répond plus/.test(e.message)) await profilBloque(); throw e; }
    finally { clearTimeout(minuterie); }
  };
  const rapport = { profil, lieux: {}, gestes: { joues: 0, journalises: 0, manques: [] }, erreurs: [], captures: [], souris: null, coupeDroite: null, pioche: null, fini: false };
  let essai = 1, nPoint = 0;
  // le fil de l'essai, sur la sortie d'erreur (un passage au conteneur dure des dizaines de minutes)
  const t0 = Date.now(), trace = m => console.error(`${((Date.now() - t0) / 1000).toFixed(0)} s ${profil} ${m}`);
  if (doigt) await a.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });

  async function pret() {
    for (let k = 0; k < 120; k++) { try { if (await a.eval('!!(window.__v2 && window.__v2.campagne)')) break; } catch { /* rechargement */ } await attendre(500); }
    await a.eval(`(() => { if (!window.__consoleEnvoyee) { window.__consoleEnvoyee = 1; const e = console.error.bind(console); console.error = (...x) => { (window.__errs ||= []).push('console : ' + x.map(String).join(' ')); e(...x); }; } })()`);
    await attendre(300);
  }
  async function erreurs() { const e = await lire('window.__errs || []'); for (const x of e) if (!rapport.erreurs.includes(x)) rapport.erreurs.push(x); }
  const bruit = (tic, ampleur = BRUIT) => (ampleur ? ((hache(essai * 7919 + tic, nPoint++) % 2001) / 1000 - 1) * ampleur : 0);
  // le point visé porte tout le bruit ; le départ d'un glisser, sur le bord du corps, n'en porte qu'un quart (le doigt doit
  // se poser sur le corps, à moins de rayonDoigt = 14 px de lui, pour que le glisser soit un Appel et non la vue)
  async function bruite(p, tic, ampleur = BRUIT) { return [p.ex + bruit(tic, ampleur), p.ey + bruit(tic, ampleur)]; }

  // ---------------------------------------------------------------- les gestes (CDP : toucher ou souris)
  const touche = (type, x, y) => a.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] });
  async function toucher(x, y) {
    if (doigt) { await touche('touchStart', x, y); await attendre(60); await touche('touchEnd', x, y); }
    else { await a.move(x, y); await a.mouse('mousePressed', x, y); await attendre(40); await a.mouse('mouseReleased', x, y); }
    await attendre(220);
  }
  async function glisser(x0, y0, x1, y1, bouton = 'left') {
    const n = 12;
    if (doigt) {
      // le premier pas suit l'appui sans attendre et passe le jeu du doigt (10 px) : au rendu logiciel, chaque envoi coûte
      // 0,1 à 0,2 s, et un doigt immobile 350 ms devient une lecture (appui long, gestes.js)
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.min(1, 16 / l);
      await touche('touchStart', x0, y0);
      await touche('touchMove', x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
      for (let i = 1; i <= n; i++) { const f = k + (1 - k) * i / n; await touche('touchMove', x0 + (x1 - x0) * f, y0 + (y1 - y0) * f); await attendre(16); }
      await attendre(40); await touche('touchEnd', x1, y1);
    } else {
      const bs = bouton === 'right' ? 2 : bouton === 'middle' ? 4 : 1;
      await a.move(x0, y0); await a.mouse('mousePressed', x0, y0, bouton, bs); await attendre(40);
      for (let i = 1; i <= n; i++) { await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n, button: bouton, buttons: bs }); await attendre(16); }
      await a.mouse('mouseReleased', x1, y1, bouton, bs);
    }
    await attendre(300);
  }
  // le centre d'un élément visible : un bouton par son texte, ou un sélecteur
  async function centre(selecteur, texte = null) {
    return lire(`(() => { const l = [...document.querySelectorAll(${JSON.stringify(selecteur)})].filter(b => b.offsetParent !== null && !b.disabled${texte ? ` && b.textContent.trim() === ${JSON.stringify(texte)}` : ''}); const b = l[0]; if (!b) return null; const c = b.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; })()`);
  }
  async function appuyer(selecteur, texte = null) { const c = await centre(selecteur, texte); if (!c) return false; await toucher(c[0], c[1]); return true; }
  async function echap() { await a.key('keyDown', 'Escape', 'Escape', 27); await a.key('keyUp', 'Escape', 'Escape', 27); await attendre(150); }
  const ecran = (x, y) => lire(`(() => { const p = window.__v2.versEcran(${x} + 0.5, ${y} + 0.5); return { ex: p.x, ey: p.y }; })()`);
  const controle = () => lire('window.__v2.controle()');

  async function capture(numero, lieu, quoi) {
    if (!captures) return;
    mkdirSync(DOSSIER, { recursive: true });
    await attendre(500);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const nom = `c2-${numero}-${lieu}-${profil}.png`;
    writeFileSync(path.join(DOSSIER, nom), Buffer.from(r.result.data, 'base64'));
    rapport.captures.push({ nom, quoi, tic: (await lire('window.__v2.info().tic')) });
  }
  async function captureD92(quoi, texte) {
    if (!d92) return;
    mkdirSync(DOSSIER, { recursive: true });
    await attendre(800);
    const r = await a.send('Page.captureScreenshot', { format: 'png' });
    const nom = `d92-${quoi}-${profil}.png`;
    writeFileSync(path.join(DOSSIER, nom), Buffer.from(r.result.data, 'base64'));
    rapport.captures.push({ nom, quoi: texte, tic: (await lire('window.__v2.info().tic')) });
  }
  const pris = new Set();
  const veut = (n, profils) => captures && !pris.has(n) && profils.includes(profil);

  // le fantôme lancé par un geste : attendre qu'il soit prêt (la page le calcule pendant la pause), puis [Confirmer]
  async function confirmer(numero = null, lieu = '', quoi = '') {
    // (I7) aucun fantôme trois lectures de suite (450 ms) : le geste n'en a pas lancé, rien à attendre
    for (let k = 0, aucun = 0; k < 200; k++) {
      const f = await lire('window.__v2.fantome()');
      if (!f || f.statut === 'pret') break;
      if (f.statut === 'aucun' && ++aucun >= 3) break;
      await attendre(150);
    }
    if (numero !== null && veut(numero, ['paysage', 'portrait', 'souris'])) { await capture(numero, lieu, quoi); pris.add(numero); }
    return appuyer('button[data-nom=confirmer]');
  }

  // le geste a-t-il inscrit une commande de ce type au journal depuis la longueur `avant` ?
  async function inscrit(type, avant) { return (await lire('window.__v2.journal()')).slice(avant).some(x => x.commande.type === type); }
  // une feuille ouverte d'un toucher au point d'écran (ex, ey), qui doit satisfaire `voulue(feuille)` ; si la loupe s'ouvre
  // (deux candidats sous le doigt, § 6.4), un second toucher sur l'image du point dans la loupe ; une feuille ouverte sur
  // une autre cible passe par ses puces (button[data-puce]) ; 3 essais, Échap entre deux
  async function ouvrirFeuille(ex, ey, tic, voulue) {
    for (let k = 0; k < 3; k++) {
      await toucher(...(await bruite({ ex, ey }, tic)));
      let e = await controle();
      const l = e && e.loupe;
      if (l) { await toucher(...(await bruite({ ex: l.cx + (ex - l.x) * l.facteur, ey: l.cy + (ey - l.y) * l.facteur }, tic))); e = await controle(); }
      if (e && e.feuille && voulue(e.feuille)) return true;
      const n = e && e.feuille && e.feuille.puces ? e.feuille.puces.length : 0;
      for (let p = 0; p < n; p++) {
        if (!(await appuyer(`button[data-puce="${p}"]`))) continue;
        e = await controle();
        if (e && e.feuille && voulue(e.feuille)) return true;
      }
      if (e && (e.feuille || e.loupe || e.question)) await echap();
    }
    return false;
  }

  // ---------------------------------------------------------------- une commande de l'automate à l'écran, en gestes
  async function jouer(c, tic, lieu, o = null) {
    if (VERBEUX) trace(`${lieu} tic ${tic} geste ${JSON.stringify(c)}`);
    const avant = (await lire('window.__v2.journal().length'));
    let ok = true, diag = '';
    switch (c.type) {
      case 'appeler': case 'mordre': {
        // un Appel sur une cellule de son propre corps (un gisement qu'il couvre) se fait d'un toucher (décision 90 a) ; s'il
        // n'inscrit rien (une feuille s'ouvre), le glisser depuis le corps
        const d0 = c.type === 'appeler' ? await lire(`window.__v2.corpsProche(${c.x}, ${c.y})`) : null;
        if (d0 && d0.x === c.x && d0.y === c.y) {
          await toucher(...(await bruite(d0, tic, BRUIT / 4))); diag = 'toucher sur le corps';
          if (await inscrit(c.type, avant)) break;
          const e = await controle(); if (e && (e.feuille || e.question || e.loupe)) await echap();
        }
        // décision 90 (c) : la Morsure vise une cellule d'Azur à 2 cellules au moins de son bord (sur la carte d'observer())
        const vise = c.type === 'mordre' && o && o.carte ? auCoeurDe(o.carte, c.cible, c.x, c.y) : { x: c.x, y: c.y };
        // la Morsure : d'abord la feuille de la rivale touchée là, puis [Morsure] (un glisser relâché à côté d'Azur serait un
        // Appel) ; le glisser seulement si la feuille ne s'ouvre pas
        if (c.type === 'mordre') {
          const v = await ecran(vise.x, vise.y);
          if (await ouvrirFeuille(v.ex, v.ey, tic, f => f.genre === 'rivale' && f.org === c.cible)) {
            if ((await appuyer('button[data-nom=morsure]')) && (await confirmer())) { diag = 'feuille de la rivale, [Morsure]'; break; }
            const e = await controle(); if (e && (e.feuille || e.loupe)) await echap();
          }
          diag = 'feuille de la rivale non ouverte, glisser ;';
        }
        for (let k = 0; k < 2; k++) {
          const d = await lire(`window.__v2.corpsProche(${vise.x}, ${vise.y}, 5)`);
          if (!d) { ok = false; break; }
          const v = await ecran(vise.x, vise.y), p0 = await bruite(d, tic, BRUIT / 4), p1 = await bruite(v, tic);
          const k0 = await lire('window.__v2.camera()');
          await glisser(p0[0], p0[1], p1[0], p1[1]);
          const k1 = await lire('window.__v2.camera()');
          if (k0.cx === k1.cx && k0.cy === k1.cy) {
            diag += ` départ ${p0.map(Math.round)} cellule ${d.x},${d.y} → ${p1.map(Math.round)}`;
            if (c.type === 'mordre') await confirmer();
            break;
          }
          // le doigt n'était pas sur le corps : la vue a bougé ; la vue revient (le glisser en sens inverse, depuis le point
          // d'arrivée, qui n'est pas au corps), puis le geste est refait
          await glisser(p1[0], p1[1], p0[0], p0[1]);
          const k2 = await lire('window.__v2.camera()');
          diag += ` vue bougée (départ ${p0.map(Math.round)} hors du corps ?), la vue revient ${Math.abs(k2.cx - k0.cx) < 0.5 && Math.abs(k2.cy - k0.cy) < 0.5 ? 'oui' : 'non'} ;`;
        }
        break;
      }
      case 'remplacer': {
        const d = await lire(`window.__v2.corpsProche(${c.x}, ${c.y}, 5)`);
        if (!d) { ok = false; break; }
        const v = await ecran(c.x, c.y), p0 = await bruite(d, tic, BRUIT / 4), p1 = await bruite(v, tic);
        await glisser(p0[0], p0[1], p1[0], p1[1]);
        ok = await appuyer(`button[data-epingle="${c.epingle}"]`);
        break;
      }
      case 'rappeler': case 'pousser': {
        const e = (await lire('window.__v2.epingles()')).find(p => p.numero === c.epingle);
        if (!e || !(await ouvrirFeuille(e.ex, e.ey, tic, f => f.genre === 'epingle' && f.numero === c.epingle))) { ok = false; diag = 'feuille de l\'épingle non ouverte'; break; }
        if (c.type === 'rappeler') ok = (await appuyer('button[data-nom=lever]')) || (await appuyer('button', 'Lever'));
        else { ok = await appuyer('button[data-nom=poussee]'); if (ok) ok = await confirmer(3, lieu, 'fantôme de la Poussée en pause, addition affichée'); }
        break;
      }
      case 'rendre': {
        const s = await lire(`window.__v2.structure(${c.structure})`);
        if (!s || !(await ouvrirFeuille(s.ex, s.ey, tic, f => f.genre === 'structure' && f.numero === c.structure))) { ok = false; diag = 'feuille de la structure non ouverte'; break; }
        ok = await appuyer('button[data-nom=retracter]');
        if (ok) ok = await confirmer();
        break;
      }
      case 'regler': {
        if (!(await appuyer('[data-role=pouls]'))) { ok = false; break; }
        if (lieu === 'lampe' && veut(7, ['portrait'])) { await capture(7, lieu, 'bouton Pouls ouvert, trois rangées et leurs aperçus'); pris.add(7); }
        ok = await appuyer(`button[data-parametre="${c.parametre}"][data-valeur="${c.valeur}"]`);
        await appuyer('[data-role=pouls]');
        break;
      }
      case 'couper': {
        const p0 = await ecran(c.x0, c.y0), p1 = await ecran(c.x1, c.y1);
        const cam0 = await lire('window.__v2.camera()');
        if (doigt) { if (!(await appuyer('[data-role=lame]'))) { ok = false; break; } await glisser(p0.ex, p0.ey, p1.ex, p1.ey); }
        else await glisser(p0.ex, p0.ey, p1.ex, p1.ey, 'right');
        const cam1 = await lire('window.__v2.camera()');
        if (!doigt) (rapport.coupesDroites ||= []).push({ tic, vueImmobile: cam0.cx === cam1.cx && cam0.cy === cam1.cy && cam0.echelle === cam1.echelle });
        // (I8) la capture 12 attend un réseau formé : la coupe à moins de 2 cellules d'un Tronc d'au moins 8 cellules
        const formee = profil !== 'souris' || (await lire(`(() => { const o = window.__v2.observer(); const s = ${JSON.stringify([c.x0, c.y0, c.x1, c.y1])}; return !!o && o.structures.some(t => t.type === 'tronc' && t.longueur >= 8 && Math.hypot(t.x - (s[0] + s[2]) / 2, t.y - (s[1] + s[3]) / 2) <= 6); })()`));
        const n = profil === 'souris' ? (formee ? 12 : null) : profil === 'portrait' ? 5 : null;
        ok = await confirmer(n, lieu, profil === 'souris' ? 'glisser au bouton droit en travers d\'une veine : fantôme de la coupe, vue immobile' : 'Lame armée en travers du pont d\'Azur, fantôme de la coupe');
        break;
      }
      case 'traiter': {
        let e = await controle();
        if (!e.feuille || e.feuille.genre !== 'traiter') { await appuyer('button[data-nom=traiter]'); e = await controle(); }
        // (I7) sans bouton Traiter à portée : la feuille de la rivale, touchée au cœur d'Azur (carte d'observer()), puis [Traiter]
        if ((!e.feuille || e.feuille.genre !== 'traiter') && o && o.carte) {
          const i = o.carte.proprio.indexOf(c.cible);
          const q = i < 0 ? null : auCoeurDe(o.carte, c.cible, i % o.carte.W, Math.floor(i / o.carte.W), true), v = q ? await ecran(q.x, q.y) : null;
          if (v && (await ouvrirFeuille(v.ex, v.ey, tic, f => f.genre === 'rivale' && f.org === c.cible))) { await appuyer('button[data-nom=traiter]'); e = await controle(); }
        }
        if (veut(6, ['paysage', 'souris']) && e && e.feuille && e.feuille.genre === 'traiter') { await capture(6, lieu, 'feuille Traiter en pause (Azur à merci)'); pris.add(6); }
        ok = await appuyer(`button[data-nom=${c.acte}]`);
        if (ok) ok = await confirmer();
        break;
      }
      case 'pioche': {
        if (veut(profil === 'portrait' ? 10 : 9, ['paysage', 'portrait'])) { const n = profil === 'portrait' ? 10 : 9; await capture(n, lieu, 'écran de la pioche'); pris.add(n); }
        await captureD92('pioche', 'écran de la pioche, cartes fermées (planche A)');
        ok = await appuyer(`button.cartePioche[data-k="${c.carte}"]`);
        // (décision 92 d) la carte touchée s'ouvre en grand ; la capture du lot d92 la montre sur sa planche B
        if (ok && d92) { await appuyer('[data-role=planche-grande]'); await captureD92('carte-b', `carte ${c.carte} ouverte en grand, planche B`); }
        if (ok) rapport.pioche = { carte: c.carte, grande: !!(await controle())?.pioche?.grande };
        if (ok) ok = await appuyer('button[data-nom=prendre]');
        break;
      }
      default: ok = false;
    }
    // un état resté ouvert par un geste mal produit est fermé
    const e = await controle();
    const ouvert = e ? ['feuille', 'question', 'loupe', 'lecture'].filter(k => e[k]).join(',') : '';
    if (e && (e.feuille || e.question || e.loupe) && c.type !== 'pioche') await echap();
    const journal = await lire('window.__v2.journal()');
    const nouveaux = journal.slice(avant).map(x => x.commande.type);
    const attendu = c.type;
    rapport.gestes.joues++;
    if (nouveaux.includes(attendu)) rapport.gestes.journalises++;
    else { rapport.gestes.manques.push({ lieu, tic, attendu, obtenu: nouveaux, ok }); trace(`${lieu} tic ${tic} geste manqué : ${attendu} → [${nouveaux.join(',')}] ${ok ? '' : '(geste non produit)'} ${ouvert ? 'ouvert : ' + ouvert : ''} ${JSON.stringify(c)} ${diag}`); }
    (rapport.lieux[lieu].commandes ||= []).push(attendu);
  }

  // ---------------------------------------------------------------- la campagne
  async function moments(lieu) {
    // capture 2 : Le détour à l'Anneau (puce, aparté, conseil) ; 8 : l'annonce de lampe (portrait) ; 4 : le contact noué
    // (I8) la 2 attend le conseil du cadran (« Au Franc, tes deux chemins tiennent … Bouton Pouls. ») : l'aparté de
    // l'Anneau et ce conseil sortent l'un après l'autre (une ligne à la fois, carnet.js) ; la puce y est notée si elle reste
    if (lieu === 'detour' && veut(2, ['paysage'])) {
      const anneau = await lire(`[...document.querySelectorAll('.emergences .puce')].some(b => b.offsetParent !== null && /Anneau/.test(b.textContent))`);
      const conseil = await lire(`(() => { const c = document.querySelector('[data-role=carnet]'); return !!c && !c.hidden && /Au Franc/.test(c.textContent); })()`);
      if (conseil) { await capture(2, lieu, `Le détour à l'Anneau : conseil du cadran${anneau ? ', puce « Anneau »' : ' (puce « Anneau » éteinte)'}`); pris.add(2); }
    }
    if (lieu === 'lampe' && veut(8, ['portrait'])) {
      const m = await lire(`(() => { const c = document.querySelector('[data-role=menace]'); return !!c && !c.hidden && /Lampe/.test(c.textContent); })()`);
      if (m) { await capture(8, lieu, 'annonce de lampe : marqueur de menace et secteurs en tirets'); pris.add(8); }
    }
    if (lieu === 'contact' && veut(4, ['paysage'])) {
      const o = await lire('(() => { const o = window.__v2.observer(); return o && o.contact ? o.contact.cellules.length : 0; })()');
      if (o > 0) {
        // la lentille Solidité (la troisième) : deux touchers sur Lentille, puis retour à aucune
        await appuyer('[data-role=lentille]'); await appuyer('[data-role=lentille]');
        await capture(4, lieu, 'contact noué, Solidité complète (territoires, « tombe dans N pouls »)'); pris.add(4);
        await appuyer('[data-role=lentille]');
        // capture 6 : la feuille Traiter, ouverte par son bouton quand le contact est noué (le Scripté ne la joue pas toujours)
        if (veut(6, ['paysage']) && (await appuyer('button[data-nom=traiter]'))) {
          const e = await controle();
          if (e && e.feuille && e.feuille.genre === 'traiter') { await capture(6, lieu, 'feuille Traiter en pause (ouverte par le robot au contact noué)'); pris.add(6); }
          await echap();
        }
      }
    }
  }

  // souris : la vue au bouton du milieu et aux flèches (au premier pas de jeu, palier × 1 : on zoome d'abord d'un cran)
  async function vueSouris() {
    await appuyer('[data-role=plus]'); await attendre(600);
    const c0 = await lire('window.__v2.camera()');
    await glisser(640, 360, 560, 320, 'middle');
    const c1 = await lire('window.__v2.camera()');
    await a.key('keyDown', 'ArrowRight', 'ArrowRight', 39); await attendre(400); await a.key('keyUp', 'ArrowRight', 'ArrowRight', 39); await attendre(300);
    const c2 = await lire('window.__v2.camera()');
    await appuyer('[data-role=moins]'); await attendre(600);
    return { milieuBouge: c0.cx !== c1.cx || c0.cy !== c1.cy, flechesBougent: c1.cx !== c2.cx || c1.cy !== c2.cy, cameras: [c0, c1, c2].map(c => [+c.cx.toFixed(2), +c.cy.toFixed(2)]) };
  }

  // souris : un glisser au bouton droit en travers d'une veine du corps (Premier contact, où la coupe est ouverte) : il doit
  // donner Trancher (fantôme de la coupe, puis « couper » au journal après [Confirmer]) sans bouger la vue
  async function coupeDroite(lieu) {
    await lire('window.__v2.jusquaDecision(120)');
    const k = await lire('window.__v2.camera()');
    const d = await lire(`window.__v2.corpsProche(${Math.round(k.cx)}, ${Math.round(k.cy)})`);
    if (!d) return { fait: false, raison: 'aucun corps' };
    const avant = await lire('window.__v2.journal().length');
    const c0 = await lire('window.__v2.camera()');
    await glisser(d.ex - 30, d.ey - 30, d.ex + 30, d.ey + 30, 'right');
    const c1 = await lire('window.__v2.camera()');
    const f = await lire('window.__v2.fantome()');
    const ok = await confirmer(veut(12, ['souris']) ? 12 : null, lieu, 'glisser au bouton droit en travers d\'une veine : fantôme de la coupe, vue immobile');
    const nouveaux = (await lire('window.__v2.journal()')).slice(avant).map(x => x.commande.type);
    return { fait: true, cellule: [d.x, d.y], fantome: f, confirme: ok, journal: nouveaux, vueImmobile: c0.cx === c1.cx && c0.cy === c1.cy && c0.echelle === c1.echelle };
  }

  await pret();
  const robot = creerRobotEcran();
  const debut = Date.now();
  const DUREE = Number(ici.searchParams.get('duree') || 4 * 3600) * 1e3;   // &duree=<s> : le robot s'arrête et rend son rapport
  for (let pas = 0; pas < 100000 && Date.now() - debut < DUREE; pas++) {
    const C = await lire('window.__v2.campagne()');
    if (!C) { await pret(); continue; }
    const lieu = C.lieu ?? 'fin';
    // (les essais de la campagne se comptent sur toute la campagne : ceux d'un lieu, depuis son entrée)
    if (lieu !== 'fin') rapport.lieux[lieu] ||= { base: C.essais, essais: 1, issue: null, commandes: [] };
    if (C.carte !== null && C.carte !== undefined) trace(`${lieu} carte ${C.carte} (essais ${C.essais})`);
    if (C.carte === 'titre') {
      if (lieu === 'detour' && veut(1, ['paysage'])) { await capture(1, lieu, 'carte de titre « Acte I · Jour 2 · Le détour »'); pris.add(1); }
      await appuyer('button[data-nom=commencer]'); await attendre(500); continue;
    }
    if (C.carte === 'fin') {
      const victoire = !!(await centre('button[data-nom=continuer]'));
      rapport.lieux[lieu].issue = victoire ? 'gagne' : 'perdu';
      await erreurs();
      if (victoire) await appuyer('button[data-nom=continuer]');
      else {
        const L = rapport.lieux[lieu];
        if (L.essais >= 3) { L.abandon = true; break; }
        essai++; L.essais++; await appuyer('button[data-nom=rejouer]');
      }
      await attendre(2500); await pret(); continue;
    }
    if (C.carte === 'acte') {
      rapport.lieux.lampe.issue = 'gagne';
      if (veut(11, ['paysage'])) { await capture(11, 'lampe', 'carte « Fin de l\'acte I »'); pris.add(11); }
      await captureD92('fin', 'carte « Fin de l\'acte I »');
      rapport.fini = true; break;
    }
    if (profil === 'souris' && rapport.souris === null) rapport.souris = await vueSouris();
    // (contre-épreuve du lot C2) la coupe au bouton droit se fait sur un réseau formé, en travers d'une veine : après la
    // première minute et demie de Premier contact, non au premier pouls sur un corps encore petit
    if (profil === 'souris' && lieu === 'contact' && !rapport.coupeDroite && (await lire('window.__v2.info().tic')) >= 900) rapport.coupeDroite = await coupeDroite(lieu);
    // l'instant de décision présent, s'il n'est pas encore décidé (le tic 0, la pioche ouverte), sinon le suivant ; au tic 0
    // d'un lieu, la page refait d'abord son image (jusquaDecision(0) : aucun tic) pour que la vue se pose
    if ((await lire('window.__v2.info().tic')) === 0) { await lire('window.__v2.jusquaDecision(0)'); await attendre(300); }
    let o = relireObservation(await lire(EXPR_OBSERVER));
    let commandes = robot.decider(o, lieu, `${C.essais}`);
    let r = { tic: o ? o.tic : -1, pause: null };
    if (commandes === null) {
      r = await lire('window.__v2.jusquaDecision(600)');
      if (r.decision || r.pause === 'pioche') { o = relireObservation(await lire(EXPR_OBSERVER)); commandes = robot.decider(o, lieu, `${C.essais}`); }
      // la pioche toujours ouverte après son choix (le geste a manqué) : elle se décide de nouveau
      if (commandes === null && r.pause === 'pioche') robot.oublierPioche();
    }
    if ((commandes && commandes.length) || r.pause) trace(`${lieu} tic ${o ? o.tic : r.tic} ${commandes ? commandes.map(c => c.type).join(',') : ''} ${r.pause || ''}`);
    await moments(lieu);
    if (commandes) for (const c of commandes) await jouer(c, o.tic, lieu, o);
    else if (r.pause === 'fantome') await confirmer();
  }
  await erreurs();

  rapport.duree = Math.round((Date.now() - debut) / 1000);
  return rapport;
};
