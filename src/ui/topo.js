import { heightAt } from '../world/heightmap.js';

// Carte topographique du massif : courbes de niveau fines, ombrage gris-bleu, calculé une fois à partir du relief réel.
// Partagé par l'accueil et la carte du jeu.
export const TOPO_R = 3200; // même étendue que la carte du jeu
const N = 200, SZ = 1024, PAS = 80, MAJEURE = 400; // courbes tous les 80 m, une maîtresse sur cinq (400 m)
const PAPIER = [246, 248, 250], ARDOISE = [79, 95, 109];
// Segments de courbe par cas (bits : a haut-gauche 8, b haut-droit 4, c bas-droit 2, d bas-gauche 1)
const SEG = { 1: [['l', 'b']], 2: [['b', 'r']], 3: [['l', 'r']], 4: [['t', 'r']], 5: [['t', 'l'], ['b', 'r']], 6: [['t', 'b']], 7: [['t', 'l']], 8: [['t', 'l']], 9: [['t', 'b']], 10: [['t', 'r'], ['l', 'b']], 11: [['t', 'r']], 12: [['l', 'r']], 13: [['r', 'b']], 14: [['l', 'b']] };
let cache = null, grille = null;

function relief() {
  if (grille) return grille;
  const s = (2 * TOPO_R) / (N - 1), H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = heightAt(-TOPO_R + i * s, -TOPO_R + j * s);
  return (grille = { H, s });
}
// Ombrage : lumière du nord-ouest, les pentes à l'ombre prennent un peu de gris-bleu
function ombrage(g, H, s) {
  const img = g.createImageData(N, N), d = img.data, lx = -0.5, ly = 0.7, lz = -0.5, ln = Math.hypot(lx, ly, lz);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const il = Math.max(0, i - 1), ir = Math.min(N - 1, i + 1), ju = Math.max(0, j - 1), jd = Math.min(N - 1, j + 1);
    const dx = (H[j * N + ir] - H[j * N + il]) / ((ir - il) * s || 1), dz = (H[jd * N + i] - H[ju * N + i]) / ((jd - ju) * s || 1);
    const nx = -dx, ny = 1, nz = -dz, k = Math.max(0, (nx * lx + ny * ly + nz * lz) / (Math.hypot(nx, ny, nz) * ln));
    const t = 0.22 * Math.max(0, 1 - k / 0.7), o = (j * N + i) * 4;
    for (let c = 0; c < 3; c++) d[o + c] = PAPIER[c] * (1 - t) + ARDOISE[c] * t;
    d[o + 3] = 255;
  }
  return img;
}
function seg(g, p, q) {
  g.moveTo((p[0] / (N - 1)) * SZ, (p[1] / (N - 1)) * SZ);
  g.lineTo((q[0] / (N - 1)) * SZ, (q[1] / (N - 1)) * SZ);
}
// Courbe de niveau L : marching squares sur la grille
function niveau(g, H, L) {
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i + 1], d = H[(j + 1) * N + i];
    const k = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
    if (k === 0 || k === 15) continue;
    const E = {
      t: [i + (L - a) / (b - a || 1e-9), j],
      r: [i + 1, j + (L - b) / (c - b || 1e-9)],
      b: [i + (L - d) / (c - d || 1e-9), j + 1],
      l: [i, j + (L - a) / (d - a || 1e-9)],
    };
    for (const [p, q] of SEG[k]) seg(g, E[p], E[q]);
  }
}

// Carte complète, 1024 x 1024 px, dessinée une seule fois
export function carte() {
  if (cache) return cache;
  const { H, s } = relief();
  const c = document.createElement('canvas'); c.width = c.height = SZ;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${PAPIER.join(',')})`; g.fillRect(0, 0, SZ, SZ);
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = N;
  tmp.getContext('2d').putImageData(ombrage(tmp.getContext('2d'), H, s), 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, SZ, SZ);
  let hmin = Infinity, hmax = -Infinity;
  for (const v of H) { if (v < hmin) hmin = v; if (v > hmax) hmax = v; }
  g.lineCap = 'round';
  for (let L = Math.ceil(hmin / PAS) * PAS; L <= hmax; L += PAS) {
    const major = L % MAJEURE === 0;
    g.strokeStyle = major ? `rgba(${ARDOISE.join(',')},0.6)` : `rgba(${ARDOISE.join(',')},0.32)`;
    g.lineWidth = major ? 1 : 0.6;
    g.beginPath(); niveau(g, H, L); g.stroke();
  }
  // bord fondu : le bout des courbes de la plaine s'estompe vers le papier, pas de cercle net
  const fond = g.createRadialGradient(SZ / 2, SZ / 2, SZ * 0.3, SZ / 2, SZ / 2, SZ * 0.52);
  fond.addColorStop(0, `rgba(${PAPIER.join(',')},0)`); fond.addColorStop(1, `rgba(${PAPIER.join(',')},1)`);
  g.fillStyle = fond; g.fillRect(0, 0, SZ, SZ);
  // cadre rectangulaire net
  g.strokeStyle = `rgb(${ARDOISE.join(',')})`; g.lineWidth = 1.5; g.strokeRect(1, 1, SZ - 2, SZ - 2);
  return (cache = c);
}
// Position d'un point du monde sur la carte, en pourcentage (0 à 100)
export function enPlan(x, z) {
  return { u: ((x + TOPO_R) / (2 * TOPO_R)) * 100, v: ((z + TOPO_R) / (2 * TOPO_R)) * 100 };
}
