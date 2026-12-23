// The line art in the project cards: same hand and same engine as the About cards (places.js), moving while a card is
// hovered. At rest each drawing matches its still picture (assets/work/art/*.svg).
import { animate, lift, line, stroke } from "/assets/js/places.js?v=4";
const W = 400, H = 380, { sin, cos, exp, hypot, PI, min, max, abs, round } = Math;
const bump = (x, c, w) => exp(-(((x - c) / w) ** 2));
const noise = n => { const v = sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };

// Things are drawn from front to back. The skyline remembers how high each column is already covered, so lines behind
// something nearer stay hidden without painting over anything.
function skyline() {
  const top = new Float32Array(W + 1).fill(1e9), at = x => top[max(0, min(W, round(x)))];
  const draw = (path, pts) => { // only the parts of a line that nothing covers
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1], [c, d] = pts[i];
      if (abs(a - c) < .02) { const y1 = min(b, d), y2 = min(max(b, d), at(a)); if (y2 > y1) { path.moveTo(a, y1); path.lineTo(c, y2); } continue; }
      const n = Math.ceil(hypot(c - a, d - b) / 1.5);
      let on = false, x = a, y = b;
      for (let k = 0; k <= n; k++) {
        const X = a + (c - a) * k / n, Y = b + (d - b) * k / n, seen = Y <= at(X) + .4;
        if (seen && !on) path.moveTo(X, Y); else if (on && (!seen || k === n)) path.lineTo(seen ? X : x, seen ? Y : y);
        on = seen; x = X; y = Y;
      }
    }
  };
  const cover = pts => { // everything below this line is now behind something
    for (let i = 1; i < pts.length; i++) {
      let [a, b] = pts[i - 1], [c, d] = pts[i];
      if (a > c) [a, b, c, d] = [c, d, a, b];
      for (let x = max(0, Math.ceil(a)); x <= min(W, c); x++) top[x] = min(top[x], c - a < .01 ? min(b, d) : b + (d - b) * (x - a) / (c - a));
    }
  };
  return { draw, cover };
}
const ring = (x, y, r, ry = r, from = 0, to = 2 * PI, n = 40) => Array.from({ length: n + 1 }, (_, i) => [x + r * cos(from + (to - from) * i / n), y + ry * sin(from + (to - from) * i / n)]);
const dot = (path, x, y) => { path.moveTo(x, y); path.lineTo(x + .01, y); };

// Articus Finance, a London mortgage broker: a terrace of town houses on the Thames, with the London Eye and Big Ben
function london() {
  const BANK = 268, HOUSES = [[-14, 66, 62], [52, 60, 74], [112, 62, 62], [174, 60, 70], [234, 54, 60], [328, 60, 68], [388, 60, 58]];
  return (c, s) => {
    const t = s.t, sky = skyline(), main = new Path2D(), soft = new Path2D(), river = new Path2D(), glint = new Path2D();
    line(main, [[0, BANK], [W, BANK]]); line(soft, [[0, BANK + 7], [W, BANK + 7]]);
    // The Thames: long slow lines, wider apart towards the front
    for (let k = 0; k < 9; k++) {
      const y0 = BANK + 20 + k * 8.2 + k * k * .45, deep = .25 + k / 9;
      const pts = Array.from({ length: 101 }, (_, i) => { const x = i * 4; return [x, y0 + deep * (4 * sin(x * .021 + k * .8 + t * .8) + 2 * sin(x * .047 - k * .6 - t * .6)) - (t ? lift(s, x, y0, 1.4) * deep * .7 : 0)]; });
      line(k % 3 === 1 ? glint : river, pts);
    }
    for (const [x, w, h] of HOUSES) {
      const T = BANK - h, r = x + w, roof = T - 15;
      const top = [[x, BANK], [x, T], [x + 8, roof], [r - 8, roof], [r, T], [r, BANK]];
      const pot = x + w * .66, chimney = [[pot, roof], [pot, roof - 12], [pot + 11, roof - 12], [pot + 11, roof]];
      sky.draw(main, top); sky.draw(main, chimney); sky.draw(main, [[x, T], [r, T]]);
      for (const u of [.22, .5, .78]) for (const v of [10, 31]) {
        const a = x + w * u - 4, b = T + v;
        if (h - v < 36) continue;
        sky.draw(soft, [[a, b], [a + 8, b], [a + 8, b + 13], [a, b + 13], [a, b]]); sky.draw(soft, [[a, b + 6.5], [a + 8, b + 6.5]]);
      }
      const d = x + w * .22 - 5; // door with an arched top
      sky.draw(main, [[d, BANK], [d, BANK - 15], ...ring(d + 5, BANK - 15, 5, 5, PI, 2 * PI, 8), [d + 10, BANK]]);
      for (const u of [.5, .78]) sky.draw(soft, [[x + w * u - 4, BANK - 5], [x + w * u - 4, BANK - 18], [x + w * u + 4, BANK - 18], [x + w * u + 4, BANK - 5]]);
      sky.cover(top); sky.cover(chimney);
    }
    // Big Ben; its hands turn
    const X = 306, w = 17, T = 92, F = T + 21;
    const spire = [[X - w, BANK], [X - w, T], [X - w - 3, T], [X - w - 3, T - 5], [X - 12, T - 22], [X - 9, T - 22], [X - 9, T - 34], [X, T - 66], [X + 9, T - 34], [X + 9, T - 22], [X + 12, T - 22], [X + w + 3, T - 5], [X + w + 3, T], [X + w, T], [X + w, BANK]];
    sky.draw(main, spire); sky.draw(main, [[X - w - 3, T], [X + w + 3, T]]); sky.draw(soft, [[X - 9, T - 34], [X + 9, T - 34]]); sky.draw(soft, [[X - 12, T - 22], [X + 12, T - 22]]);
    sky.draw(main, ring(X, F, 12)); sky.draw(main, [[X - w, F + 18], [X + w, F + 18]]);
    for (const [a, r] of [[-2.2 + t * .12, 6], [-.6 + t * 1.4, 9.5]]) sky.draw(main, [[X, F], [X + r * cos(a), F + r * sin(a)]]);
    for (const u of [-9, -3, 3, 9]) sky.draw(soft, [[X + u, F + 25], [X + u, BANK]]);
    sky.cover(spire);
    // The London Eye turns slowly
    const cx = 116, cy = 118, R = 88, turn = t * .16;
    sky.draw(main, ring(cx, cy, R, R, 0, 2 * PI, 90)); sky.draw(soft, ring(cx, cy, R - 7, R - 7, 0, 2 * PI, 90)); sky.draw(main, ring(cx, cy, 6, 6, 0, 2 * PI, 16));
    for (let i = 0; i < 24; i++) {
      const a = turn + i * PI / 12, p = cos(a), q = sin(a);
      sky.draw(soft, [[cx + 6 * p, cy + 6 * q], [cx + (R - 7) * p, cy + (R - 7) * q]]);
      sky.draw(main, ring(cx + (R + 6) * p, cy + (R + 6) * q, 4.2, 3.4, 0, 2 * PI, 10));
    }
    sky.draw(main, [[cx - 40, BANK], [cx, cy], [cx + 40, BANK]]);
    stroke(c, main, 1.7); stroke(c, soft, 1, .6); stroke(c, river, 1.4); stroke(c, glint, 2.2, .7, [.1, 7]);
  };
}

// Quantifeed, wealth management: rows of market lines that build into a rising landscape
function market() {
  const ROWS = 19;
  const grow = (x, k, t) => {
    const u = x / W, d = k / (ROWS - 1);
    const climb = (18 + 122 * d) * u ** 1.7;
    const peaks = (10 + 20 * d) * (bump(x, 92 + 26 * sin(k * .5), 30) + 1.25 * bump(x, 212 + 20 * sin(k * .37 + 1), 34) + 1.1 * bump(x, 322 + 16 * sin(k * .6 + 2), 24));
    return climb + peaks * (1 + .12 * sin(t * .8 + k * .4)) + 2.4 * sin(x * .11 + k * 1.7 + t * .9) + 1.5 * sin(x * .23 - k * 2.1 - t * .7);
  };
  return (c, s) => {
    const t = s.t, sky = skyline(), rows = new Path2D(), dots = new Path2D(), bars = new Path2D(), best = new Path2D(), nodes = new Path2D(), glow = new Path2D();
    for (let k = 0; k < ROWS; k++) {
      const y0 = H - 4 - k * 11.4 + k * k * .06;
      const pts = Array.from({ length: 101 }, (_, i) => { const x = i * 4; return [x, y0 - grow(x, k, t) - (t ? lift(s, x, y0, 1.3) : 0)]; });
      const last = k === ROWS - 1;
      if (last) for (let i = 4; i < 100; i += 3) sky.draw(bars, [[pts[i][0], pts[i][1] + 5], [pts[i][0], H]]);
      sky.draw(last ? best : k % 3 === 2 ? dots : rows, pts);
      if (last) {
        for (const i of [10, 24, 38, 53, 67, 81, 93]) dot(nodes, ...pts[i]);
        const p = ((t * .16) % 1) * 93, i = Math.floor(p), f = p - i; // a light runs up the line
        if (t) dot(glow, pts[i][0] + 4 * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f);
      }
      sky.cover(pts);
    }
    stroke(c, bars, 1, .5); stroke(c, rows, 1.4); stroke(c, dots, 2.2, .75, [.1, 6]); stroke(c, best, 2.8); stroke(c, nodes, 9); stroke(c, glow, 15, .35 * min(1, t)); 
  };
}

// Good City Foundation, emerging cities: blocks of a city that breathe up and down, with trees between them
function city() {
  const N = 7, A = 27.5, B = 14.5, X0 = 200, Y0 = 168;
  const cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const d = hypot(i - 2.3, j - 2.3), n = noise(i * 7 + j * 3.1);
    cells.push({ i, j, n, park: n < .2 && d > 1.4, h: 12 + 118 * exp(-d * d / 6) * (.55 + .6 * n) + 20 * n });
  }
  cells.sort((a, b) => b.i + b.j - a.i - a.j);
  return (c, s) => {
    const t = s.t, sky = skyline(), main = new Path2D(), soft = new Path2D(), ground = new Path2D();
    const P = (x, y, z = 0) => [X0 + (x - y) * A, Y0 + (x + y) * B - z];
    for (const { i, j, h, n, park } of cells) {
      const [mx, my] = P(i + .5, j + .5), up = t ? lift(s, mx, my, 1.4) : 0;
      if (park) {
        for (const [u, v] of [[.72, .5], [.3, .35]]) {
          const [x, y] = P(i + u, j + v), sway = t ? sin(t * 1.3 + n * 9 + u * 5) * 1.2 : 0;
          sky.draw(main, [[x, y], [x + sway * .5, y - 9]]); sky.draw(main, ring(x + sway, y - 17, 8, 8.5, 0, 2 * PI, 18)); sky.cover(ring(x + sway, y - 17, 8, 8.5, PI, 2 * PI, 12));
        }
        continue;
      }
      const z = max(6, h + up * 1.5 + (t ? 3.5 * (sin(t * .9 + i * .8 + j * .5) - sin(i * .8 + j * .5)) * (h / 90) : 0)), a = .1, b = .9;
      const F = P(i + b, j + b), L = P(i + a, j + b), R = P(i + b, j + a), K = P(i + a, j + a), hi = ([x, y]) => [x, y - z];
      sky.draw(main, [L, hi(L), hi(F), hi(R), R, F, L]); sky.draw(main, [F, hi(F)]); sky.draw(main, [hi(L), hi(K), hi(R)]);
      // Left wall: floors. Right wall: columns of windows
      for (let y = 8; y < z - 3; y += 7) sky.draw(soft, [[L[0] + 2.5, L[1] - y + 1.3], [F[0] - 2.5, F[1] - y - 1.3]]);
      if (n > .45) for (const u of [.25, .5, .75]) { const x = F[0] + (R[0] - F[0]) * u, y = F[1] + (R[1] - F[1]) * u; sky.draw(soft, [[x, y - 4], [x, y - z + 5]]); }
      sky.cover([hi(L), hi(K), hi(R)]);
    }
    for (let k = 0; k <= N; k++) { sky.draw(ground, [P(k, 0), P(k, N)]); sky.draw(ground, [P(0, k), P(N, k)]); }
    stroke(c, main, 1.6); stroke(c, soft, 1, .6); stroke(c, ground, 1.4, .5, [.1, 5]);
  };
}

const SCENES = { "articus-finance": [london, -20, 330], quantifeed: [market, 0, 360], "good-city-foundation": [city, 200, 370] };
export default cards => cards.forEach(card => SCENES[card.dataset.art] && animate([card], [SCENES[card.dataset.art]]));
export { SCENES };
