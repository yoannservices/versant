import { DISC } from '../core/config.js';
import { data } from '../core/save.js';
import { starts, pois } from '../world/heightmap.js';
import { carte, enPlan } from './topo.js';

// Carte du jeu : même tracé topographique que l'accueil, avec départs, défis et points d'intérêt
export class MapView {
  constructor(player, challenges, onTeleport) {
    this.p = player; this.ch = challenges; this.onTeleport = onTeleport; this.open = false;
    this.el = document.createElement('div'); this.el.id = 'map'; this.el.className = 'hidden';
    this.cv = document.createElement('canvas'); this.el.append(this.cv);
    this.tip = document.createElement('div'); this.tip.className = 'tip'; this.el.append(this.tip);
    document.getElementById('ui').append(this.el);
    this.ctx = this.cv.getContext('2d');
    this.items = [];
    this.cv.onclick = (e) => { const it = this.pick(e); if (it) { this.hide(); this.onTeleport(it); } };
    this.cv.onmousemove = (e) => { const it = this.pick(e); this.tip.textContent = it ? it.name + (it.kind ? ' · ' + it.kind : '') : ''; this.tip.style.cssText = it ? `left:${e.offsetX + 14}px;top:${e.offsetY + 14}px;opacity:1` : 'opacity:0'; };
  }
  show() { this.open = true; this.el.classList.remove('hidden'); document.getElementById('ui').classList.add('carte-ouverte'); this.draw(); }
  hide() { this.open = false; this.el.classList.add('hidden'); document.getElementById('ui').classList.remove('carte-ouverte'); }
  toggle() { this.open ? this.hide() : this.show(); }

  w2s(x, z) { const p = enPlan(x, z), S = this.size; return [(p.u / 100) * S, (p.v / 100) * S]; }
  pick(e) {
    let best = null, bd = 18;
    for (const it of this.items) { const d = Math.hypot(it.sx - e.offsetX, it.sy - e.offsetY); if (d < bd) { bd = d; best = it; } }
    return best;
  }
  draw() {
    const S = (this.size = Math.floor(Math.min(innerWidth, innerHeight) * 0.92)), g = this.ctx;
    this.cv.width = this.cv.height = S;
    g.drawImage(carte(), 0, 0, S, S);
    this.items = [];
    const mark = (x, z, fill, shape, name, kind, tp) => {
      const [sx, sy] = this.w2s(x, z);
      g.fillStyle = fill; g.strokeStyle = '#1d2832'; g.lineWidth = 1.5; g.beginPath();
      if (shape === 'tri') { g.moveTo(sx, sy - 8); g.lineTo(sx + 7, sy + 5); g.lineTo(sx - 7, sy + 5); g.closePath(); }
      else if (shape === 'sq') g.rect(sx - 5, sy - 5, 10, 10); else g.arc(sx, sy, 5, 0, 7);
      g.fill(); g.stroke();
      this.items.push({ sx, sy, name, kind, ...tp });
    };
    for (const s of starts) mark(s.x, s.z, '#ffffff', 'tri', s.name, 'départ', { x: s.x, z: s.z, heading: s.heading });
    for (const d of this.ch.defs) mark(d.start.x, d.start.z, DISC[d.disc].col, 'sq', d.name, DISC[d.disc].label, { x: d.start.x + 6, z: d.start.z + 6, heading: 0, disc: d.disc, def: d });
    for (const o of pois) mark(o.x, o.z, data.pois.includes(o.id) ? '#b3262c' : '#ffffff', 'c', data.pois.includes(o.id) ? o.name : '???', 'point d\'intérêt', { x: o.x, z: o.z, heading: 0 });
    const [px, pz] = this.w2s(this.p.pos.x, this.p.pos.z);
    g.save(); g.translate(px, pz); g.rotate(-this.p.heading + Math.PI); g.fillStyle = '#b3262c'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 3); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(8, S - 40, S - 16, 32);
    g.fillStyle = '#1d2832'; g.font = '14px Archivo, system-ui, sans-serif';
    g.fillText('N ↑   ▲ départs · ■ défis · ● points d\'intérêt   (clic = téléportation)', 16, S - 19);
  }
}
