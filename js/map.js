// The city: one painting in the dark, the same painting lit, and soft masks between them.
import { ORDER } from './sim.js';
export const W = 1774, HH = 887;
const SHAPES = {
  plant:    [[0, 205], [150, 205], [180, 120], [260, 165], [400, 250], [395, 330], [330, 410], [0, 400]],
  radio:    [[215, 0], [440, 0], [440, 150], [470, 200], [240, 215], [40, 235], [60, 190], [220, 140]],
  hospital: [[480, 100], [920, 80], [1070, 200], [1075, 300], [1000, 320], [700, 345], [500, 280]],
  alder:    [[385, 300], [520, 275], [720, 340], [1000, 305], [1160, 350], [1120, 410], [900, 445], [600, 500], [430, 530], [330, 505], [390, 420]],
  eastgate: [[1385, 150], [1774, 150], [1774, 480], [1690, 500], [1560, 425], [1400, 385], [1215, 330], [1330, 300]],
  water:    [[1050, 140], [1290, 120], [1440, 180], [1420, 260], [1240, 335], [1060, 320], [1010, 190]],
  school:   [[1140, 440], [1380, 395], [1560, 425], [1774, 500], [1774, 650], [1400, 640], [1150, 580]],
  oldtown:  [[540, 480], [900, 445], [1130, 420], [1080, 500], [1140, 590], [1160, 690], [1560, 650], [1560, 790], [1150, 800], [960, 887], [690, 887], [740, 760], [620, 640]],
  harbor:   [[0, 500], [330, 455], [560, 500], [640, 640], [760, 770], [720, 887], [0, 887]],
  tie:      [[1290, 40], [1774, 40], [1774, 190], [1290, 130]],
};
export const AT = { plant: [225, 320], radio: [325, 110], hospital: [745, 200], alder: [760, 385], eastgate: [1585, 310], water: [1230, 225], school: [1450, 500], oldtown: [830, 610], harbor: [300, 690], tie: [1580, 110] };
const LABEL = { plant: [205, 395], radio: [325, 206], hospital: [745, 296], alder: [700, 478], eastgate: [1500, 372], water: [1235, 292], school: [1450, 608], oldtown: [800, 735], harbor: [285, 805], tie: [1530, 178] };
// feeder lines, from the plant outward
const LINES = {
  harbor: [[260, 345], [285, 470], [330, 560], [390, 640]], radio: [[280, 280], [300, 215], [345, 150]],
  hospital: [[330, 300], [440, 262], [560, 232], [640, 225]], alder: [[330, 320], [410, 372], [520, 402], [700, 398]],
  oldtown: [[340, 335], [430, 440], [600, 490], [770, 520]], water: [[640, 225], [830, 262], [1010, 262], [1130, 236]],
  eastgate: [[1130, 236], [1290, 290], [1400, 300], [1480, 300]], school: [[770, 520], [980, 520], [1140, 500], [1290, 480]],
};
const ROUTE_TAG = [[330, 320], [410, 372], [520, 402], [700, 398], [760, 330], [745, 240]];
const ROUTE_RING = [[340, 335], [430, 440], [600, 490], [770, 520], [980, 520], [1140, 500], [1290, 480], [1430, 420], [1400, 300], [1290, 290], [1130, 236], [1010, 262], [900, 235]];

const FIRE = [905, 575];
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export class CityMap {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.cam = { x: W / 2, y: HH / 2, z: 1 }; this.to = { ...this.cam }; this.k = 1; this.flash = 0; this.dawn = 0; this.dawnTo = 0; this.stormy = .4; this.hot = null; this.t = 0; this.bump = {}; this.snow = Array.from({ length: 240 }, () => ({ x: Math.random(), y: Math.random(), v: .5 + Math.random(), s: Math.random() })); }
  async load() {
    [this.dark, this.lit, this.day] = await Promise.all(['dark', 'lit', 'dawn'].map(n => img(`a/img/city-${n}.webp`).catch(() => null)));
    this.day ||= this.lit; this.patch = {};
    for (const [id, pts] of Object.entries(SHAPES)) {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 40, x0 = Math.max(0, Math.min(...xs) - pad), y0 = Math.max(0, Math.min(...ys) - pad), x1 = Math.min(W, Math.max(...xs) + pad), y1 = Math.min(HH, Math.max(...ys) + pad);
      const small = document.createElement('canvas'); small.width = (x1 - x0) / 12 | 0; small.height = (y1 - y0) / 12 | 0; const s = small.getContext('2d'); s.scale(small.width / (x1 - x0), small.height / (y1 - y0)); s.translate(-x0, -y0); s.fillStyle = '#fff'; s.beginPath(); s.filter = 'blur(1.6px)'; pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.fill();
      const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(small, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.drawImage(this.lit, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
      this.patch[id] = { c, x: x0, y: y0 };
      if (id === 'plant' || id === 'tie') continue;
      const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; const m = n.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(small, 0, 0, n.width, n.height); m.globalCompositeOperation = 'source-in'; m.drawImage(this.dark, x0, y0, n.width, n.height, 0, 0, n.width, n.height); this.patch[id].off = n;
    }
  }
  size() { const r = this.c.getBoundingClientRect(), d = Math.min(this.dmax || 2, devicePixelRatio || 1); this.w = r.width; this.h = r.height; if (this.c.width !== Math.round(r.width * d)) this.c.width = Math.round(r.width * d); if (this.c.height !== Math.round(r.height * d)) this.c.height = Math.round(r.height * d); this.d = d; this.base = Math.max(this.w / W, this.h / HH); }
  pulse(id) { if ((this.bump[id] || 0) < .35) this.bump[id] = 1; }      // never fast enough to flicker
  look(id, z = 1, secs = 3) { const p = id ? AT[id] : [W / 2, HH / 2]; const narrow = this.w && this.w / this.h < 1.5; this.to = { x: p[0], y: p[1], z: narrow ? 1 + (z - 1) * .6 : z }; this.ease = 2.6 / secs; }
  clampCam(c) { const s = this.base * c.z, hw = this.w / 2 / s, hh = this.h / 2 / s; return { x: Math.max(hw, Math.min(W - hw, c.x)), y: Math.max(hh, Math.min(HH - hh, c.y)), z: c.z }; }
  screen(x, y) { const s = this.base * this.cam.z; return [(x - this.cam.x) * s + this.w / 2, (y - this.cam.y) * s + this.h / 2, s]; }
  pick(px, py) { const s = this.base * this.cam.z, x = (px - this.w / 2) / s + this.cam.x, y = (py - this.h / 2) / s + this.cam.y; for (const id of ['hospital', 'alder', 'radio', 'eastgate', 'water', 'school', 'oldtown', 'harbor']) { const p = SHAPES[id]; let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; if (inside) return id; } return null; }
  drag(dx) { const s = this.base * this.cam.z; this.to.x = this.cam.x = this.clampCam({ ...this.cam, x: this.cam.x - dx / s }).x; }
  draw(sim, dt, ui) {
    if (!this.dark) return; this.size(); this.t += dt; const g = this.x, k = 1 - Math.exp(-dt * (this.ease || 1)), to = this.clampCam(this.to);
    for (const a of ['x', 'y', 'z']) this.cam[a] += (to[a] - this.cam[a]) * k; this.cam = this.clampCam(this.cam);
    const s = this.base * this.cam.z * this.d; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.setTransform(s, 0, 0, s, this.w * this.d / 2 - this.cam.x * s, this.h * this.d / 2 - this.cam.y * s);
    g.drawImage(this.dark, 0, 0, W, HH);
    const f = sim.f, brown = sim.running ? Math.max(.35, Math.min(1, 1 - (59.6 - f) * .5)) : 1; let all = 0;
    for (const id of ORDER) { const b = sim.b[id]; let a = b.bright * brown; all += b.bright; if (f < 59.3 && b.bright > .5) a *= .93 + .07 * Math.sin(this.t * 9 + id.length); if (a > .01) { const p = this.patch[id]; g.globalAlpha = Math.min(1, a); g.drawImage(p.c, p.x, p.y); } }
    const pb = sim.running ? Math.min(1, sim.gen / 6 + .35) : Math.min(.5, sim.f / 120); if (pb > .02) { const p = this.patch.plant; g.globalAlpha = pb * brown; g.drawImage(p.c, p.x, p.y); }
    // each street brightens a little when its own instrument plays
    g.globalCompositeOperation = 'lighter'; for (const id of ORDER) { const v = this.bump[id]; if (!v) continue; const b = sim.b[id].bright; if (b > .5) { const p = this.patch[id]; g.globalAlpha = v * .3; g.drawImage(p.c, p.x, p.y); } this.bump[id] = v < .03 ? 0 : v * Math.exp(-dt * 3.2); } g.globalCompositeOperation = 'source-over';
    if (ui.tieOn) { const p = this.patch.tie; g.globalAlpha = 1; g.drawImage(p.c, p.x, p.y); }
    const full = Math.max(0, all - 7); if (full > 0) { g.globalAlpha = full; g.drawImage(this.lit, 0, 0, W, HH); }
    this.dawn += (this.dawnTo - this.dawn) * Math.min(1, dt * .22); if (this.dawn > .01) { g.globalAlpha = this.dawn; g.drawImage(this.day, 0, 0, W, HH); g.globalAlpha = 1; for (const id of ORDER) { const p = this.patch[id], a = this.dawn * (1 - sim.b[id].bright) * .9; if (a > .01) { g.globalAlpha = a; g.drawImage(p.off, p.x, p.y); } } }
    g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
    if (this.dawn < .5 && !ui.cinema) for (const id of ORDER) { const b = sim.b[id]; if (!b.shown) continue; const L = LINES[id]; if (id === 'hospital' && (ui.route === 'ring' || ui.route === 'kept')) { this.path(L, 'rgba(208,72,60,.75)', 2, [4, 9]); if (ui.route === 'kept' && b.bright > .3) { this.path(ROUTE_RING, 'rgba(255,214,150,.6)', 1.4); this.path(ROUTE_RING, 'rgba(255,236,200,.8)', 2.4, [3, 46], -this.t * 40 * f / 60); } continue; } if (b.line === 'down') { this.path(L, 'rgba(208,72,60,.75)', 2, [4, 9]); continue; } if (b.bright > .3) { this.path(L, `rgba(255,186,92,${.2 * b.bright})`, 5); this.path(L, `rgba(255,214,150,${.75 * b.bright * brown})`, 1.4); this.path(L, `rgba(255,236,200,${.9 * b.bright})`, 2.4, [3, 46], -this.t * 40 * f / 60); } else this.path(L, 'rgba(150,175,205,.24)', 1.2, [2, 7]); }
    if (this.fire) { const [x, y] = FIRE, r = 74 + 9 * Math.sin(this.t * 11) + 6 * Math.sin(this.t * 17), h = g.createRadialGradient(x, y, 2, x, y, r); h.addColorStop(0, 'rgba(255,206,120,.95)'); h.addColorStop(.18, 'rgba(255,128,44,.7)'); h.addColorStop(1, 'rgba(200,50,16,0)'); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); }
    if (ui.route && ui.route !== 'kept') { const pulse = .55 + .35 * Math.sin(this.t * 3); if (ui.route === true) { this.path(ROUTE_TAG, `rgba(214,58,48,${pulse})`, 4, [10, 9]); this.path(ROUTE_RING, 'rgba(190,210,235,.6)', 2.5, [6, 9]); this.tagAt(760, 350); } else { this.path(ROUTE_RING, 'rgba(255,214,150,.9)', 3); this.path(ROUTE_RING, '#fff3da', 3, [4, 40], -this.t * 60); this.tagAt(760, 350); } }
    else if (sim.b.alder.line === 'tag') this.tagAt(720, 392);
    g.setTransform(this.d, 0, 0, this.d, 0, 0);
    // sleet
    const n = this.stormy * (this.w < 700 ? 120 : 240) | 0; g.strokeStyle = 'rgba(205,222,245,.34)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < n; i++) { const p = this.snow[i]; p.y += dt * p.v * (.45 + .5 * this.stormy); p.x -= dt * p.v * (.1 + .3 * this.stormy); if (p.y > 1) { p.y = -.03; p.x = Math.random() * 1.3; } if (p.x < -.05) p.x += 1.2; const X = p.x * this.w, Y = p.y * this.h, l = 5 + p.s * 11; g.moveTo(X, Y); g.lineTo(X - l * .4 * (.4 + this.stormy), Y + l); } g.stroke();
    const v = g.createLinearGradient(0, 0, 0, this.h); v.addColorStop(0, 'rgba(4,8,15,.8)'); v.addColorStop(.24, 'rgba(4,8,15,0)'); v.addColorStop(.7, 'rgba(4,8,15,0)'); v.addColorStop(1, 'rgba(4,8,15,.7)'); g.fillStyle = v; g.fillRect(0, 0, this.w, this.h);
    if (this.flash > 0) { g.fillStyle = `rgba(196,220,255,${this.flash * .5})`; g.fillRect(0, 0, this.w, this.h); this.flash = Math.max(0, this.flash - dt * 2.4); }
    if (!ui.cinema) this.labels(sim, g, ui);
  }
  path(p, color, w, dash, off = 0) { const g = this.x; g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []); g.lineDashOffset = off; g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i]; if (i < p.length - 1) g.quadraticCurveTo(c, d, (c + p[i + 1][0]) / 2, (d + p[i + 1][1]) / 2); else g.lineTo(c, d); } g.stroke(); g.setLineDash([]); }
  tagAt(x, y) { const g = this.x, a = Math.sin(this.t * 2.2) * .18; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#cfd8e4'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 0); g.stroke(); g.fillStyle = '#d23a30'; g.beginPath(); g.moveTo(-8, 5); g.lineTo(0, -1); g.lineTo(8, 5); g.lineTo(8, 27); g.lineTo(-8, 27); g.fill(); g.restore(); }
  labels(sim, g, ui) {
    g.textAlign = 'center'; const small = this.w < 700; g.font = `600 ${small ? 11 : 13}px "Barlow Condensed", sans-serif`; try { g.letterSpacing = '0.6px'; } catch {}
    for (const id of ORDER) { const b = sim.b[id]; if (!b.shown) continue; const [x, y] = this.screen(...LABEL[id]); if (x < 20 || x > this.w - 20) continue; const text = b.name + (b.empty && id === 'eastgate' ? ' (empty)' : ''); const w = g.measureText(text).width + 14; g.fillStyle = 'rgba(5,10,18,.66)'; g.beginPath(); g.roundRect(x - w / 2, y - 10, w, 19, 3); g.fill(); g.fillStyle = b.line === 'tag' || b.line === 'down' ? '#ef8a80' : b.on ? '#ffc66e' : '#b9c7d8'; g.fillText(text, x, y + 4); if (this.hot === id) { g.strokeStyle = '#dfe8f3'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2 - 2, y - 12, w + 4, 23, 4); g.stroke(); } }
  }
}
