import { ALCOR, DIPPER, STARS } from './stars.js?1.0.0';

// ---- The sky -------------------------------------------------------------------
// A long photo of the northern sky, as it is now for people in this time zone. The stars
// turn around the pole once a day, so each one leaves a trail.

const canvas = document.querySelector('#stars'), c = canvas.getContext('2d');
const HOUR = Math.PI / 12;
const EXPOSED = 2.6; // hours
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Which part of the sky is at its highest now. The clock of the PC knows about where it is.
function starTime(now = new Date()) {
  const year = now.getFullYear();
  const away = -Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset()) / 60;
  const days = now / 864e5 + 2440587.5 - 2451545;
  return (18.697374558 + 24.06570982441908 * days + away) % 24;
}
const asked = new URLSearchParams(location.search).get('hour'); // to take the same picture again
const NOW = asked === null ? starTime() : Number(asked);

// Hot stars are blue, cool ones orange.
const COLORS = [[-3, [168, 193, 255]], [0, [205, 219, 255]], [4, [250, 248, 255]], [8, [255, 236, 205]], [12, [255, 214, 160]], [20, [255, 186, 124]]];
function colorOf(bv) {
  const at = Math.max(1, COLORS.findIndex(([b]) => b >= bv)), [b0, from] = COLORS[at - 1], [b1, to] = COLORS[at];
  const t = Math.min(1, Math.max(0, (bv - b0) / (b1 - b0)));
  return from.map((v, i) => Math.round(v + (to[i] - v) * t)).join(' ');
}
const unpack = (list) => Array.from({ length: list.length / 4 }, (_, i) => ({ ra: list[i * 4] / 1000, away: 90 - list[i * 4 + 1] / 100, mag: list[i * 4 + 2] / 10, color: colorOf(list[i * 4 + 3]) }));
const stars = unpack(STARS), dipper = unpack(DIPPER), [alcor] = unpack(ALCOR);

function draw(grown) {
  const { width: w, height: h } = canvas.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) Object.assign(canvas, { width: Math.round(w * sharp), height: Math.round(h * sharp) });
  c.setTransform(sharp, 0, 0, sharp, 0, 0);
  c.clearRect(0, 0, w, h);
  const narrow = w <= 860;
  const pole = narrow ? { x: w * .56, y: 222 } : { x: Math.min(w * .73, w / 2 + 420), y: 356 };
  const scale = narrow ? 4.3 : Math.min(8.3, w * .0058); // pixels for one degree
  const time = NOW - EXPOSED * (1 - grown);
  const angle = (star, at) => -(at - star.ra) * HOUR - Math.PI / 2;
  const place = (star, by = 0) => { const a = angle(star, time), r = star.away * scale + by; return [pole.x + Math.cos(a) * r, pole.y + Math.sin(a) * r]; };
  const trail = (star, line, paint, by = 0) => {
    c.beginPath();
    c.arc(pole.x, pole.y, star.away * scale + by, angle(star, NOW - EXPOSED), angle(star, time), true);
    c.lineWidth = line;
    c.strokeStyle = paint;
    c.stroke();
  };
  c.lineCap = 'round';
  for (const star of stars) {
    const far = 1 - Math.max(0, Math.min(1, (star.away - 46) / 32));
    trail(star, Math.max(.6, 2.3 - star.mag * .34), `rgb(${star.color} / ${Math.max(.1, .86 - star.mag * .135) * far})`);
  }
  for (const star of dipper) trail(star, 2.1, `rgb(${star.color} / .9)`);

  // The Big Dipper, as people draw it, once the photo is there.
  const lines = Math.max(0, (grown - .8) / .2);
  const [dubhe, merak, phecda, megrez, alioth, mizar, alkaid] = dipper;
  c.beginPath();
  for (const [i, star] of [alkaid, mizar, alioth, megrez, dubhe, merak, phecda, megrez].entries()) c[i ? 'lineTo' : 'moveTo'](...place(star));
  c.lineWidth = 1;
  c.strokeStyle = `rgb(255 255 255 / ${lines * .42})`;
  c.stroke();
  for (const star of dipper) { c.beginPath(); c.arc(...place(star), 2.6, 0, 7); c.fillStyle = '#fff'; c.fill(); }

  // Alcor. It is closer to Mizar than this shows, so close that they look like one star.
  trail(alcor, 1.6, 'rgb(255 212 105 / .95)', 5);
  const [x, y] = place(alcor, 5);
  c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fillStyle = '#ffd469'; c.fill();
  if (!lines) return;
  const a = angle(alcor, time), side = Math.cos(a) < 0 && x > (narrow ? 90 : w / 2 + 110) ? -1 : 1;
  c.globalAlpha = lines;
  c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.lineWidth = 1.2; c.strokeStyle = 'rgb(255 212 105 / .9)'; c.stroke();
  c.font = '500 19px Jost, "Century Gothic", sans-serif';
  c.textAlign = side < 0 ? 'right' : 'left';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 7;
  c.strokeStyle = 'rgb(20 38 106 / .8)'; // the sky, so that no trail runs through the name
  c.strokeText('Alcor', x + side * 17, y + Math.sin(a) * 6);
  c.fillText('Alcor', x + side * 17, y + Math.sin(a) * 6);
  c.globalAlpha = 1;
}

let grown = still || asked !== null ? 1 : 0, began = null;
function grow(at) {
  began ??= at;
  const t = Math.min(1, (at - began) / 3200);
  grown = 1 - (1 - t) ** 3;
  draw(grown);
  if (t < 1) requestAnimationFrame(grow);
}
if (grown) draw(1); else requestAnimationFrame(grow);
new ResizeObserver(() => draw(grown)).observe(canvas);
document.fonts.load('500 19px Jost').then(() => draw(grown));

// ---- The mark of Alcor -----------------------------------------------------------
// It has one ring for each version of its own code, like in the app (ui/dom.js).

const STAR = -.85;
for (const el of document.querySelectorAll('[data-rings]')) {
  const versions = Number(el.dataset.rings), count = Math.min(versions + 2, 14), outer = Math.min(46, 28 + count * 3), gap = (outer - 3) / count;
  const at = (r, a) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  let inside = '<circle r="3" class="heart"/>';
  for (let i = 1; i <= count; i++) {
    const r = 3 + gap * i, end = i === count ? STAR : STAR + (count - i) * 2.4, long = i === count ? 3.6 : 3.1 + Math.sin(i * 2.1) * .9;
    inside += `<path d="M${at(r, end - long)}A${r.toFixed(2)} ${r.toFixed(2)} 0 ${long > Math.PI ? 1 : 0} 1 ${at(r, end)}" stroke-width="${Math.min(5, Math.max(1.6, gap * .42)).toFixed(2)}" opacity="${(1 - (count - i) / count * .5).toFixed(2)}"/>`;
  }
  const [cx, cy] = at(outer, STAR).split(' ');
  el.setAttribute('viewBox', '-50 -50 100 100');
  el.style.setProperty('--n', versions);
  el.innerHTML = `${inside}<circle cx="${cx}" cy="${cy}" r="${Math.min(6.5, Math.max(4, gap * .75)).toFixed(2)}" class="star"/>`;
}

// ---- What can be switched ----------------------------------------------------------

const tabs = [...document.querySelectorAll('[role=tab]')];
function show(tab, focus) {
  for (const one of tabs) {
    one.setAttribute('aria-selected', String(one === tab));
    one.tabIndex = one === tab ? 0 : -1;
    document.getElementById(one.getAttribute('aria-controls')).hidden = one !== tab;
  }
  if (focus) tab.focus();
}
for (const [i, tab] of tabs.entries()) {
  tab.addEventListener('click', () => show(tab));
  tab.addEventListener('keydown', (e) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    show(tabs.at(to % tabs.length), true);
  });
}
const looks = document.querySelector('#looks');
for (const input of looks.querySelectorAll('input')) {
  if (input.checked) looks.dataset.look = input.value; // the browser may still know the last choice
  input.addEventListener('change', () => { looks.dataset.look = input.value; });
}
