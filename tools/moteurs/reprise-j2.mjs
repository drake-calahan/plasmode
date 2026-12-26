// PLASMODE v2 — la page neuve de J2-45 sous Node : un fil neuf (worker_threads), avec ses propres modules, relit les
// sauvegardes que tools/moteurs/node.mjs --j2 a écrites (reprendreJ2 du harnais) et rend les reprises au fil principal.
import { parentPort, workerData } from 'node:worker_threads';
import { reprendreJ2 } from './harnais-j2.js';

const { lieux, fichiers, sauvegardes, tics } = workerData;
parentPort.postMessage(reprendreJ2(lieux, fichiers, sauvegardes, { tics: tics === null ? Infinity : tics }));
