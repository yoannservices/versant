import { DISC } from '../core/config.js';
import { data } from '../core/save.js';
import { carte, enPlan } from './topo.js';

// Accueil : carte topographique du massif plein cadre, départs numérotés, liste des défis à droite.
const MEDAL = ['Aucune', 'Bronze', 'Argent', 'Or'];
const DESC = {
  chrono: 'Descente chronométrée : le temps le plus court gagne.',
  free: 'Descendre 250 m de dénivelé le plus vite possible.',
  tricks: 'Le meilleur score de figures pendant 60 s.',
  jump: 'Le plus long saut dans le temps imparti.',
  prox: 'Frôler le relief en wingsuit pour cumuler des points.',
  dist: 'La plus longue distance parcourue en vol.',
};
const unite = (d) => (d.type === 'chrono' || d.type === 'free' ? ' s' : d.type === 'tricks' || d.type === 'prox' ? ' pts' : ' m');
const chrono = (d) => d.type === 'chrono' || d.type === 'free';

export class Home {
  constructor(defs, { play, go, settings }) {
    this.defs = defs; this.hooks = { play, go, settings }; this.open = false; this.sel = defs[0]?.id;
    this.el = document.createElement('div'); this.el.id = 'accueil'; this.el.hidden = true;
    const pts = defs.map((d, i) => {
      const p = enPlan(d.start.x, d.start.z);
      return `<button type="button" class="pt" data-id="${d.id}" aria-label="${i + 1} ${d.name}" style="left:${p.u.toFixed(2)}%;top:${p.v.toFixed(2)}%">${i + 1}</button>`;
    }).join('');
    const liste = defs.map((d, i) => `<li><button type="button" class="ac-ligne" data-id="${d.id}"><span class="n">${i + 1}</span><span class="t">${d.name}</span><span class="g">${DISC[d.disc].label}</span></button></li>`).join('');
    this.el.innerHTML = `
      <section class="ac-gauche">
        <p class="ac-k">Carte du massif</p>
        <h1><small class="genre" style="display:block;font-size:max(14px,.32em);letter-spacing:.04em;line-height:1.6">Ski et snowboard</small>Versant</h1>
        <p class="ac-texte">Descentes chronométrées, figures et vols. Choisissez un départ sur la carte ou dans la liste.</p>
        <div class="ac-btns"><button type="button" class="ac-go" data-act="jouer">Jouer</button><button type="button" class="ac-sec" data-act="reglages">Réglages</button></div>
      </section>
      <section class="ac-carte">
        <canvas class="ac-topo" width="1024" height="1024" aria-hidden="true"></canvas>
        ${pts}
      </section>
      <aside class="ac-liste">
        <h2>Défis</h2>
        <ol>${liste}</ol>
        <div class="ac-fiche" aria-live="polite"></div>
      </aside>`;
    this.el.querySelector('.ac-topo').getContext('2d').drawImage(carte(), 0, 0);
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act],[data-id]');
      if (!b) return;
      if (b.dataset.act === 'jouer') this.hooks.play();
      else if (b.dataset.act === 'reglages') this.hooks.settings();
      else if (b.dataset.act === 'aller') this.hooks.go(this.sel);
      else this.select(b.dataset.id);
    });
    document.getElementById('ui').append(this.el);
  }
  select(id) {
    const d = this.defs.find((x) => x.id === id);
    if (!d) return;
    this.sel = id;
    const n = this.defs.indexOf(d) + 1;
    this.el.querySelectorAll('.pt, .ac-ligne').forEach((b) => { const on = b.dataset.id === id; b.classList.toggle('on', on); if (b.classList.contains('pt')) b.setAttribute('aria-pressed', on); });
    const u = unite(d), fmt = (v) => (chrono(d) ? v.toFixed(1).replace('.', ',') : Math.round(v).toLocaleString('fr-FR')) + u, op = chrono(d) ? '≤ ' : '≥ ';
    const seuils = [0, 1, 2].map((i) => `<div><dt>${MEDAL[i + 1]}</dt><dd>${op}${fmt(d.medals[i])}</dd></div>`).join('');
    const b = data.challenges[id];
    const meilleur = b ? `Meilleur : ${MEDAL[b.medal]}, ${chrono(d) ? b.best.toFixed(1) + ' s' : Math.round(b.best) + u}` : 'Pas encore réussi';
    this.el.querySelector('.ac-fiche').innerHTML = `<p class="ac-k">Départ ${String(n).padStart(2, '0')} · ${DISC[d.disc].label}</p>
      <h3>${d.name}</h3><p class="note">${DESC[d.type]}</p>
      <dl class="ac-seuils">${seuils}</dl><p class="note">${meilleur}</p>
      <button type="button" class="ac-noir" data-act="aller">Y aller</button>`;
  }
  show() {
    this.open = true; this.el.hidden = false; document.body.classList.add('home');
    this.select(this.sel);
    this.el.querySelector('.ac-go')?.focus({ preventScroll: true });
  }
  hide() { this.open = false; this.el.hidden = true; document.body.classList.remove('home'); }
}
