import { DISC } from '../core/config.js';
import { data } from '../core/save.js';
import { CATALOG, prog, progress } from '../gameplay/progression.js';
import { WEATHER } from '../world/weather.js';
import { Q, save as saveQ } from '../../../../assets/quality.js';

const $ = (s, r = document) => r.querySelector(s);
const SNOW = ['Poudreuse', 'Neige damée', 'Glace'];
const MEDAL = ['Aucune', 'Bronze', 'Argent', 'Or'];
const TABS = [['equip', 'Équipement'], ['chal', 'Défis'], ['saison', 'Progression'], ['reglages', 'Réglages'], ['commandes', 'Commandes']];
const REGLAGES = [
  ['mode', 'Qualité d’image', [['auto', 'Auto'], ['haut', 'Haute'], ['moyen', 'Moyenne'], ['bas', 'Basse']]],
  ['shadows', 'Ombres', [['1', 'Oui'], ['0', 'Non']]],
  ['dist', 'Distance de vue', [['court', 'Courte'], ['normal', 'Normale'], ['long', 'Longue']]],
  ['small', 'Petits détails au loin', [['1', 'Oui'], ['0', 'Non']]],
  ['fps30', 'Images par seconde', [['0', '60'], ['1', '30']]],
];
const COMMANDES = [
  ['Z S Q D', 'diriger (flèches aussi)'], ['Espace', 'maintenir puis relâcher : saut'], ['E F G', 'figures en l’air'], ['Maj', 'dérapage'],
  ['1 2 3', 'snowboard, ski, wingsuit'], ['Tab', 'maintenir : roue des disciplines'], ['C', 'changer de caméra'], ['M', 'carte'],
  ['T', 'départ suivant'], ['B', 'changer la météo'], ['N', 'avancer l’heure de 3 h'], ['X', 'déclencher une avalanche'],
  ['V', 'abandonner le défi'], ['R', 'relancer après une chute'], ['P / Échap', 'pause'],
];
const MANETTE = 'Manette : stick gauche diriger, stick droit figures, A saut, Y caméra, X relancer, LB RB discipline, Start pause.';
// Réglages de qualité : Q et save() de assets/quality.js, puis l'événement que lisent les jeux
const setQ = (k, v) => {
  Q[k] = k === 'mode' || k === 'dist' ? v : v === '1';
  saveQ();
  dispatchEvent(new CustomEvent('gamesettings', { detail: { ...Q } }));
};
const unite = (d) => (d.type === 'chrono' || d.type === 'free' ? ' s' : d.type === 'tricks' || d.type === 'prox' ? ' pts' : ' m');

export class HUD {
  constructor() {
    this.root = $('#ui');
    this.root.innerHTML = `
      <div id="tl">
        <button id="pausebtn" type="button" aria-label="Pause (Échap)">Pause</button>
        <div id="brassard"><b id="disc"></b><span id="wx"></span></div>
        <div id="lvl" title="Niveau"><span>Niveau</span> <b></b></div>
      </div>
      <div id="top"><canvas id="compass" width="420" height="34"></canvas></div>
      <div id="toasts"></div>
      <div id="chal" class="card hidden"></div>
      <div id="tr"><div id="alt"></div><div id="info"></div></div>
      <div id="bl"><div id="spd"><b>0</b> km/h</div></div>
      <div id="br"><small>Score</small><div id="score">0</div><div id="combo"></div></div>
      <div id="live"></div><div id="popups"></div>
      <div id="crash" class="hidden"></div>
      <div id="hint">ZQSD diriger · Espace (maintenir) sauter · E F G figures · Tab (maintenir) roue · Échap menu · M carte</div>
      <div id="wheel"><svg></svg><div class="wcenter"></div></div>
      <div id="menu" class="hidden"></div>`;
    this.el = Object.fromEntries(['pausebtn', 'brassard', 'disc', 'wx', 'compass', 'toasts', 'chal', 'spd', 'alt', 'info', 'score', 'combo', 'lvl', 'live', 'popups', 'crash', 'menu', 'hint'].map((k) => [k, $('#' + k)]));
    this.g = this.el.compass.getContext('2d');
    this.tab = 'equip'; this.open = false;
    this.hooks = {};
    this.el.pausebtn.onclick = () => this.toggle();
    this.el.menu.addEventListener('click', (ev) => this.onMenu(ev));
    setTimeout(() => this.el.hint.classList.add('fade'), 9000);
  }

  toast(t) {
    const d = document.createElement('div');
    d.className = 'toast'; d.textContent = t;
    this.el.toasts.append(d);
    while (this.el.toasts.children.length > 4) this.el.toasts.firstChild.remove();
    setTimeout(() => d.remove(), 3800);
  }
  popup(text, score, mult) {
    const d = document.createElement('div');
    d.className = 'popup'; d.innerHTML = `<span>${text}</span><b>+${score}${mult > 1 ? ' ×' + mult.toFixed(1) : ''}</b>`;
    this.el.popups.append(d);
    setTimeout(() => d.remove(), 2600);
  }
  crash(reason) { this.el.crash.innerHTML = `<h2>Chute</h2><p>${reason}</p><small>Espace / R : relancer</small>`; this.el.crash.classList.remove('hidden'); this.root.classList.add('chute'); }
  hideCrash() { this.el.crash.classList.add('hidden'); this.root.classList.remove('chute'); }
  result(d, v, m, unit, better) {
    const t = d.type === 'chrono' || d.type === 'free' ? v.toFixed(1) : Math.round(v);
    const el = document.createElement('div');
    el.className = 'result';
    el.innerHTML = `<small>Défi réussi</small><h2>${d.name}</h2><div class="medal">${MEDAL[m]}</div><p>${t}${unit}${better ? ' · record' : ''}</p>`;
    this.root.append(el); setTimeout(() => el.remove(), 4200);
  }
  ready() { window.GameLoader.ready(); }

  compass(bearing) {
    const g = this.g, W = 420, H = 34, ppd = 3;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.font = '700 14px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const b = ((bearing * 180) / Math.PI + 360) % 360;
    for (let a = -70; a <= 70; a++) {
      const deg = Math.round(b + a), x = W / 2 + (deg - b) * ppd;
      if (deg % 15 === 0) {
        const dd = ((deg % 360) + 360) % 360;
        g.fillStyle = '#5a6772'; g.fillRect(x, dd % 45 === 0 ? 2 : 5, 1, dd % 45 === 0 ? 8 : 5);
        if (dd % 45 === 0) { g.fillStyle = dd === 0 ? '#b3262c' : '#1d2832'; g.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'O' }[dd] || { 45: 'NE', 135: 'SE', 225: 'SO', 315: 'NO' }[dd], x, 23); }
      }
    }
    g.fillStyle = '#1d2832'; g.beginPath(); g.moveTo(W / 2 - 5, 0); g.lineTo(W / 2 + 5, 0); g.lineTo(W / 2, 7); g.fill();
  }

  update(s) {
    const { p, tricks, sky, weather, chal, bearing, risk } = s, e = this.el;
    const D = DISC[p.disc];
    e.disc.textContent = D.label;
    const w = WEATHER[weather.state];
    e.wx.textContent = `${w.label} · ${sky.label}`;
    e.spd.innerHTML = `<b>${Math.round(p.speed * 3.6)}</b> km/h`;
    e.alt.textContent = `${Math.round(p.pos.y)} m`;
    const agl = p.mode === 'wing' ? `sol ${Math.max(0, p.agl).toFixed(0)} m · ` : '';
    const rk = risk < 0.35 ? 'faible' : risk < 0.7 ? 'modéré' : 'élevé';
    e.info.textContent = `${agl}${p.grounded ? SNOW[p.snow] + ' · ' : ''}pente ${Math.round(Math.atan(p.slope) * 57.3)}° · avalanche ${rk}`;
    e.score.textContent = tricks.total.toLocaleString('fr-FR');
    e.combo.innerHTML = tricks.chain > 0 ? `Combo ×${tricks.mult.toFixed(1)} <i style="width:${Math.min(100, tricks.timer / 4.5 * 100)}%"></i>` : '';
    const cur = tricks.cur;
    e.live.textContent = tricks.liveText(p) || (cur.grindPts > 0 && p.mode === 'grind' ? `Grind ${Math.round(cur.grindPts)}` : cur.drift > 40 ? `Drift ${Math.round(cur.drift)}` : cur.prox > 50 ? `Vol rasant ${Math.round(cur.prox)}` : '');
    const pr = progress();
    e.lvl.querySelector('b').textContent = pr.level;
    e.lvl.title = `Niveau ${pr.level} · ${Math.round((pr.into / pr.span) * 100)} % vers le suivant`;
    this.compass(bearing);
    const d = chal.describe();
    if (d) { e.chal.classList.remove('hidden'); e.chal.innerHTML = `<h3>${d.title}</h3><p>${d.line}</p><small>${d.hint}</small>`; } else e.chal.classList.add('hidden');
  }

  // ----- Menu pause -----
  show(tab) { this.open = true; if (tab) this.tab = tab; this.render(); this.el.menu.classList.remove('hidden'); this.root.classList.add('menu-ouvert'); }
  hide() { this.open = false; this.el.menu.classList.add('hidden'); this.root.classList.remove('menu-ouvert'); }
  toggle() { this.open ? this.hide() : this.show(); }

  onMenu(ev) {
    const t = ev.target.closest('[data-tab],[data-act],[data-eq],[data-q],[data-id]');
    if (!t) return;
    let refocus = null;
    if (t.dataset.tab) { this.tab = t.dataset.tab; refocus = `[data-tab="${this.tab}"]`; this.render(); }
    else if (t.dataset.act === 'close') this.hide();
    else if (t.dataset.id) this.hooks.goto?.(t.dataset.id);
    else if (t.dataset.q) { const [k, v] = t.dataset.q.split('|'); setQ(k, v); refocus = `[data-q="${t.dataset.q}"]`; this.render(); }
    else if (t.dataset.eq) { const [k, id] = t.dataset.eq.split(':'); if (prog.equip(k, id)) { this.hooks.equip?.(); refocus = `[data-eq="${t.dataset.eq}"]`; this.render(); } }
    if (refocus) this.el.menu.querySelector(refocus)?.focus({ preventScroll: true });
  }
  render() {
    const nav = TABS.map(([k, n]) => `<button type="button" data-tab="${k}" class="${k === this.tab ? 'on' : ''}"${k === this.tab ? ' aria-current="page"' : ''}>${n}</button>`).join('');
    this.el.menu.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="Menu de pause">
      <header class="entete"><div><span class="fo-k">Niveau ${prog.level}</span><h2>Versant</h2></div><button type="button" class="fo-close" data-act="close">Retour en piste</button></header>
      <nav class="volets" aria-label="Sections">${nav}</nav>
      <section class="page">${this.page()}</section></div>`;
  }
  page() {
    if (this.tab === 'chal') return this.chalHtml();
    if (this.tab === 'saison') return this.saisonHtml();
    if (this.tab === 'reglages') return this.reglagesHtml();
    if (this.tab === 'commandes') return this.commandesHtml();
    return this.equipHtml();
  }
  equipHtml() {
    const st = { snowboard: (i) => `Vitesse ${i.speed} · Grip ${i.grip} · Pop ${i.pop} · Agilité ${i.agi}`, ski: (i) => `Vitesse ${i.speed} · Grip ${i.grip} · Pop ${i.pop} · Agilité ${i.agi}`, wingsuit: (i) => `Portance ${i.lift} · Traînée ${i.drag} · Virage ${i.turn}`, outfit: (i) => `<span class="sw" style="background:${i.jacket}"></span><span class="sw" style="background:${i.pants}"></span><span class="sw" style="background:${i.helmet}"></span> motif ${i.pattern}` };
    const names = { snowboard: 'Planches', ski: 'Skis', wingsuit: 'Combinaisons', outfit: 'Tenues' };
    return Object.entries(CATALOG).map(([k, list]) => `<h3>${names[k]}</h3><div class="grid">${list.map((i) => {
      const lock = i.lvl > prog.level, on = prog.equipped(k).id === i.id;
      return `<button type="button" class="item ${on ? 'on' : ''} ${lock ? 'lock' : ''}" data-eq="${k}:${i.id}" ${lock ? 'disabled' : ''}><b>${i.name}</b><small>${lock ? 'Niveau ' + i.lvl + ' requis' : st[k](i)}</small></button>`;
    }).join('')}</div>`).join('');
  }
  chalHtml() {
    const ch = this.hooks.defs?.() || [];
    const cartes = ch.map((d) => {
      const b = data.challenges[d.id], u = unite(d);
      const best = b ? `${MEDAL[b.medal]} · ${d.type === 'chrono' || d.type === 'free' ? b.best.toFixed(1) : Math.round(b.best)}${u}` : 'non réussi';
      return `<div class="item"><b>${d.name}</b><small>${DISC[d.disc].label} · ${best}</small><button type="button" class="mini" data-id="${d.id}">Y aller</button></div>`;
    }).join('');
    return `<div class="grid">${cartes}</div><h3>Points d’intérêt : ${data.pois.length} / ${this.hooks.poiCount?.() || 0}</h3>`;
  }
  saisonHtml() {
    const pr = progress(), total = Math.max(12, pr.level);
    const lignes = Array.from({ length: total }, (_, i) => `<li class="${i + 1 <= pr.level ? 'on' : ''}"><span>Niveau ${i + 1}</span><small>${i + 1 <= pr.level ? 'atteint' : 'à venir'}</small></li>`).join('');
    const s = data.stats, h = (s.time / 3600).toFixed(1);
    const rows = [['Distance parcourue', (s.dist / 1000).toFixed(1) + ' km'], ['Vitesse max', Math.round(s.topSpeed) + ' km/h'], ['Meilleur trick', s.bestTrick], ['Plus long saut', s.bestJump.toFixed(0) + ' m'], ['Temps en l’air', s.airTime.toFixed(0) + ' s'], ['Chutes', s.crashes], ['Temps de jeu', h + ' h'], ['XP', data.xp]];
    return `<h3>Progression</h3><p class="note">${data.xp} XP. Chaque niveau débloque du matériel.</p><ol class="niveaux">${lignes}</ol><h3>Statistiques</h3><div class="grid">${rows.map(([a, b]) => `<div class="item"><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
  }
  reglagesHtml() {
    const lignes = REGLAGES.map(([k, titre, choix]) => {
      const cur = typeof Q[k] === 'boolean' ? String(+Q[k]) : String(Q[k]);
      return `<fieldset class="ligne"><legend>${titre}</legend><div class="choix">${choix.map(([v, n]) => `<button type="button" data-q="${k}|${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div></fieldset>`;
    }).join('');
    return `<p class="note">Réglages gardés sur cet appareil, appliqués tout de suite.</p>${lignes}`;
  }
  commandesHtml() {
    return `<ul class="touches">${COMMANDES.map(([k, t]) => `<li><kbd>${k}</kbd><span>${t}</span></li>`).join('')}</ul><p class="note">${MANETTE}</p>`;
  }
}
