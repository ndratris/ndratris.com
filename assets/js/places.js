// The line art in the About cards (and the engine for the project cards), drawn live so it moves while a card is hovered.
// site.js loads this file when the cards come near the screen. At rest each drawing matches its still picture
// (assets/about/*.svg), so the switch from picture to canvas can't be seen.
// A drawing gets the state s: t = time, rings = waves that start by themselves every few seconds and spread.
const W = 400, H = 380, { sin, cos, exp, hypot, PI, min, max } = Math, rad = d => d * PI / 180;
const bump = (x, c, w) => exp(-(((x - c) / w) ** 2));
// How far the drawing is lifted at a point: one slow wave that flows through all the lines together, plus the
// wide, soft rings. 0 at t = 0, and it grows in gently
export const lift = (s, x, y, squash) => {
  const grow = 1 - exp(-s.t * .7);
  let up = grow * (2.6 * sin(x * .026 + y * .03 - s.t * 1.05) + 1.4 * sin(x * .045 - y * .02 - s.t * .7));
  for (const { x: a, y: b, age } of s.rings) {
    const d = (hypot(x - a, (y - b) * squash) - age * 85) / 52;
    if (d > -2.6 && d < 2.6) up += 7 * exp(-d * d - age * .3) * min(1, age * .8);
  }
  return up;
};
export const line = (path, pts) => pts.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
export const stroke = (c, path, width, alpha = 1, dash = []) => { c.lineWidth = width; c.globalAlpha = alpha; c.setLineDash(dash); c.stroke(path); };

// Lombok: the island's own outline seen from the south, with Rinjani and its crater in the north and the
// three Gilis off the north-west coast. Rows run west to east; nearer rows hide the ones behind them.
const COAST = [[116.04,-8.5],[116.03,-8.43],[116.06,-8.37],[116.1,-8.34],[116.16,-8.34],[116.24,-8.28],[116.31,-8.24],[116.4,-8.21],[116.5,-8.24],[116.58,-8.28],[116.67,-8.32],[116.72,-8.36],[116.71,-8.43],[116.67,-8.49],[116.64,-8.56],[116.6,-8.62],[116.57,-8.69],[116.52,-8.75],[116.5,-8.8],[116.53,-8.84],[116.59,-8.86],[116.53,-8.89],[116.47,-8.87],[116.44,-8.81],[116.41,-8.86],[116.4,-8.92],[116.32,-8.91],[116.27,-8.9],[116.2,-8.91],[116.14,-8.89],[116.05,-8.87],[115.97,-8.85],[115.9,-8.82],[115.84,-8.8],[115.83,-8.75],[115.9,-8.73],[115.97,-8.72],[116.03,-8.735],[116.07,-8.74],[116.065,-8.68],[116.075,-8.62],[116.07,-8.57]];
const GILIS = [[116.0,-8.335,5.5],[116.034,-8.318,4],[116.066,-8.306,4.5]]; // drawn larger than life so they can be seen
const inside = (x, y, p) => p.reduce((hit, [a, b], i) => { const [e, f] = p.at(i - 1); return (b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a ? !hit : hit; }, false);
function lombok() {
  const K = W / 2 + 1, STEP = 3.6, sx = lo => 22 + (lo - 115.82) * 392, sy = la => 100 - (la + 8.2) * 325;
  // Round the coast's corners, then keep a point every 2px or so
  let coast = COAST.map(([a, b]) => [sx(a), sy(b)]), rough; // rough: fewer points, for the many inside() tests
  for (let n = 0; n < 4; n++) { if (n === 2) rough = coast; coast = coast.flatMap((p, i) => { const q = coast[(i + 1) % coast.length]; return [[p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]]; }); }
  const gilis = GILIS.map(([a, b, r]) => [sx(a), sy(b), r]), rows = [];
  for (let y0 = H - 4; y0 > 78; y0 -= STEP) {
    const h = new Float32Array(K).fill(-1);
    for (let k = 0; k < K; k++) {
      const x = k * 2, g = gilis.find(([a, b, r]) => hypot(x - a, (y0 - b) * 1.5) < r + 1);
      if (g) h[k] = 3;
      else if (inside(x, y0, rough)) h[k] = 1.5 + max(0, bump(x, 268, 50) * bump(y0, 163, 27) * 98 - max(0, 1 - hypot((x - 258) / 21, (y0 - 163) / 11)) * 34)
        + bump(x, 318, 34) * bump(y0, 158, 22) * 24 + bump(x, 190, 40) * bump(y0, 168, 22) * 22 + bump(y0, 300, 22) * 6 * (1 + sin(x * .11));
    }
    rows.push({ y0, h, coast: coast.map((p, i) => i).filter(i => coast[i][1] <= y0 + STEP / 2 && coast[i][1] > y0 - STEP / 2) });
  }
  return (c, s) => {
    const t = s.t, alive = t > 0;
    const near = new Float32Array(K).fill(1e9), land = new Path2D(), sea = new Path2D(), edge = new Path2D(), seen = new Uint8Array(coast.length), up = new Float32Array(coast.length);
    rows.forEach(({ y0, h, coast: at }, i) => {
      for (const n of at) { up[n] = alive ? lift(s, ...coast[n], 1.5) : 0; seen[n] = coast[n][1] - up[n] < near[Math.round(coast[n][0] / 2)] + 1.5 ? 1 : 0; }
      let kind = 0;
      for (let k = 0; k < K; k++) {
        const x = k * 2, isLand = h[k] >= 0;
        const y = y0 - (alive ? lift(s, x, y0, 1.5) : 0) - (isLand ? h[k] * (1 + .06 * sin(x * .23 + i * 1.3 + t * .45)) + .7 * sin(x * .16 + i * .8 + t * .5) : .5 * sin(x * .05 + i * .9 + t * .6));
        const now = y < near[k] - .3 ? (isLand ? 1 : 2) : 0;
        if (y < near[k]) near[k] = y;
        if (now) {
          const path = now === 1 ? land : sea;
          now === kind ? path.lineTo(x, y) : path.moveTo(x, y);
        }
        kind = now;
      }
    });
    coast.forEach((p, i) => { const j = (i + 1) % coast.length; if (seen[i] && seen[j]) { edge.moveTo(p[0], p[1] - up[i]); edge.lineTo(coast[j][0], coast[j][1] - up[j]); } });
    for (const [x, b, r] of gilis) { const y = b - (alive ? lift(s, x, b, 1.5) : 0); edge.moveTo(x + r + 1.5, y); edge.ellipse(x, y, r + 1.5, (r + 1.5) / 1.5, 0, 0, 2 * PI); }
    stroke(c, sea, 1.1, .5, [.1, 5]);
    stroke(c, land, 1);
    stroke(c, edge, 1.7);
  };
}

// Bali: rice terraces (a rim, a short wall, rows of rice) with palms on the top one
function bali() {
  const K = 15, xs = Array.from({ length: W / 4 + 1 }, (_, j) => j * 4);
  const PALMS = [[58, 74, 9, 25], [92, 50, -7, 18], [318, 62, -10, 22], [352, 88, 8, 27], [214, 34, 5, 13]];
  const FRONDS = [-172, -148, -118, -90, -62, -32, -8, 14, 166].map(a => [cos(rad(a)), sin(rad(a))]);
  return (c, s) => {
    const t = s.t, alive = t > 0;
    const Y = Array.from({ length: K }, (_, k) => {
      const d = k / (K - 1), a = (1 - d) * 20 + 7, y0 = H - 6 - 262 * (1 - (1 - d) ** 1.5) * .98;
      return xs.map(x => { const y = y0 + a * sin(x * .0125 + .5 + k * .27 + t * .35) + a * .45 * sin(x * .031 + k * .5 + t * .5); return alive ? y - lift(s, x, y, 1) : y; });
    });
    const rim = new Path2D(), wall = new Path2D(), rice = new Path2D(), palms = new Path2D();
    Y.forEach((y, k) => {
      const h = 9 * (1 - k / (K - 1)) + 2.5;
      line(rim, xs.map((x, j) => [x, y[j]]));
      xs.forEach((x, j) => { wall.moveTo(x, y[j] + 1.5); wall.lineTo(x, y[j] + 1.5 + min(h, max(1, (k ? Y[k - 1][j] : H + 20) - y[j] - 2))); });
      if (k) for (let r = 1; r < 4; r++) {
        let open = false;
        xs.forEach((x, j) => {
          const gap = Y[k - 1][j] - y[j] - h, ry = y[j] + h + gap * r / 4;
          if (gap <= 7) open = false; else if (open) rice.lineTo(x, ry); else { rice.moveTo(x, ry); open = true; }
        });
      }
    });
    PALMS.forEach(([x, h, lean, r], n) => {
      const y = Y[K - 1][x >> 2];
      // Each wave brings a gust that bends the palms as it passes
      const gust = s.rings.reduce((g, { x: a, age }) => g + bump(x - a, age * 85, 110) * exp(-age * .25) * min(1, age * .8), 0);
      const sway = (sin(t * .9 + n) - sin(n)) * h * .035 + gust * h * .16, X = x + lean + sway, T = y - h;
      palms.moveTo(x, y); palms.quadraticCurveTo(x + lean * .1, y - h * .6, X, T);
      FRONDS.forEach(([a, b], f) => {
        const lift = (sin(t * 1.2 + n + f) - sin(n + f)) * r * .05;
        const ex = X + r * a + sway * .5, ey = T + r * b * .55 + r * .42 + lift, mx = X + r * .62 * a, my = T + r * .75 * b - r * .12;
        palms.moveTo(X, T); palms.quadraticCurveTo(mx, my, ex, ey);
        for (const u of [.35, .55, .75, .92]) {
          const qx = (1 - u) ** 2 * X + 2 * u * (1 - u) * mx + u * u * ex, qy = (1 - u) ** 2 * T + 2 * u * (1 - u) * my + u * u * ey;
          palms.moveTo(qx, qy); palms.lineTo(qx + a * 1.5, qy + r * .17);
        }
      });
    });
    stroke(c, palms, 1.1);
    stroke(c, rim, 1.2);
    stroke(c, wall, .7, .5);
    stroke(c, rice, 1.5, .5, [.1, 5]);
  };
}

// Remote: a dotted globe that turns gently, with dots travelling out of Lombok along the routes.
const LAND = [[[-168,66],[-156,71],[-125,70],[-95,72],[-82,68],[-94,59],[-82,53],[-79,62],[-65,59],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-83,30],[-90,29],[-97,27],[-97,21],[-91,18],[-87,21],[-88,16],[-83,15],[-82,9],[-78,8],[-85,11],[-95,16],[-105,20],[-112,29],[-110,23],[-117,33],[-124,41],[-124,48],[-135,58],[-150,60],[-160,56],[-157,59],[-165,62]],[[-78,8],[-72,12],[-62,10],[-51,4],[-44,-2],[-35,-6],[-39,-15],[-48,-26],[-57,-37],[-65,-42],[-69,-52],[-74,-52],[-72,-30],[-70,-18],[-76,-14],[-81,-5],[-78,2]],[[-55,82],[-20,81],[-22,70],[-43,60],[-52,66],[-58,76]],[[-10,36],[-9,43],[-2,44],[-4,48],[3,51],[8,54],[10,57],[5,59],[6,62],[15,68],[26,71],[40,67],[60,69],[75,73],[105,77],[140,73],[170,69],[180,68],[178,63],[163,60],[156,51],[155,59],[140,59],[136,54],[141,48],[130,42],[127,35],[125,39],[118,39],[122,31],[117,23],[108,21],[109,12],[105,9],[100,13],[103,2],[98,9],[97,17],[90,22],[80,15],[78,8],[73,17],[70,22],[60,25],[56,27],[49,30],[56,25],[59,22],[52,16],[44,13],[39,21],[34,28],[36,36],[27,37],[23,37],[19,42],[13,45],[18,40],[12,42],[8,44],[0,40],[-5,36]],[[-6,35],[10,37],[11,33],[20,31],[32,31],[37,21],[43,12],[51,12],[40,-3],[40,-15],[35,-20],[32,-28],[26,-34],[18,-34],[12,-17],[9,-1],[9,4],[-8,5],[-17,14],[-16,24]],[[114,-22],[122,-18],[130,-12],[136,-12],[136,-16],[141,-17],[142,-11],[146,-19],[153,-26],[150,-37],[140,-38],[131,-32],[118,-35],[114,-30]],[[95,5],[104,-2],[106,-6],[101,-3]],[[105,-6],[114,-7],[119,-9],[108,-8]],[[109,1],[117,7],[118,1],[115,-4],[110,-3]],[[119,1],[125,1],[121,-1],[123,-5],[120,-5]],[[131,-1],[141,-3],[150,-10],[141,-9],[136,-4]],[[120,18],[122,18],[126,7],[122,8]],[[130,31],[136,34],[141,36],[142,43],[139,38],[131,34]],[[141,42],[145,44],[142,45]],[[-5,50],[1,51],[0,53],[-3,58],[-5,56],[-3,54]],[[80,10],[82,7],[80,6]],[[44,-16],[50,-15],[47,-25],[44,-22]],[[173,-35],[178,-38],[167,-46],[172,-42]]];
function globe() {
  const R = 176, CX = 200, CY = 196, HOME = [116.3, -8.6];
  const vec = (lo, la) => [cos(rad(la)) * cos(rad(lo)), cos(rad(la)) * sin(rad(lo)), sin(rad(la))];
  const land = [], sea = [];
  for (let la = -88; la <= 88; la += 3) {
    const n = max(6, Math.trunc(360 * cos(rad(la)) / 3));
    for (let i = 0; i < n; i++) {
      let lo = i * 360 / n; if (lo > 180) lo -= 360;
      if (LAND.some(p => inside(lo, la, p))) land.push(vec(lo, la)); else if (la % 8 === 0) sea.push(vec(lo, la));
    }
  }
  const A = vec(...HOME), routes = [[-.1, 51.5], [114.2, 22.3], [103.8, 1.35], [151.2, -33.9], [-122, 37.8], [139.7, 35.7]].map(to => {
    const Z = vec(...to), w = Math.acos(A[0] * Z[0] + A[1] * Z[1] + A[2] * Z[2]);
    return { w, at: u => { const h = (1 + .17 * min(1, w) * sin(PI * u)) / sin(w), p = sin((1 - u) * w) * h, q = sin(u * w) * h; return A.map((a, i) => a * p + Z[i] * q); } };
  });
  return (c, s, accent) => {
    const t = s.t, L = rad(88 + 20 * sin(t * .45)), B = rad(12);
    const cl = cos(L), sl = sin(L), cb = cos(B), sb = sin(B);
    const view = ([x, y, z]) => { const f = x * cl + y * sl; return [CX + R * (y * cl - x * sl), CY - R * (cb * z - sb * f), sb * z + cb * f]; };
    const hidden = ([x, y, z]) => z < 0 && hypot(x - CX, y - CY) < R;
    const disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); };
    const rim = new Path2D(), far = new Path2D(), dots = new Path2D(), arcs = new Path2D();
    const dot = (path, x, y) => { path.moveTo(x, y); path.lineTo(x + .01, y); };
    rim.arc(CX, CY, R, 0, 2 * PI);
    for (const v of sea) { const [x, y, z] = view(v); if (z >= .03) dot(far, x, y); }
    for (const v of land) { const [x, y, z] = view(v); if (z >= .03) dot(dots, x, y); }
    stroke(c, rim, .8, .35); stroke(c, far, 1.3, .28); stroke(c, dots, 2.7, .8);
    const marks = [];
    routes.forEach(({ w, at }, n) => {
      let on = false, p;
      for (let i = 0; i < 49; i++) {
        p = view(at(i / 48));
        if (hidden(p)) on = false; else { on ? arcs.lineTo(p[0], p[1]) : arcs.moveTo(p[0], p[1]); on = true; }
      }
      if (on) marks.push([p[0], p[1], 3.6, 1]);
      const send = (u, r, a) => { const q = view(at(u)); if (!hidden(q)) marks.push([q[0], q[1], r, a * min(1, u * 8, (1 - u) * 8)]); };
      send((t * .28 / max(.5, w) + n * .37) % 1, 2.6, min(1, t));
    });
    // Soft light flowing out along the routes; the lines dim a little so it shows
    const flow = 1 - exp(-t * .7);
    stroke(c, arcs, 1.3, 1 - .55 * flow);
    if (flow > .01) for (const [size, alpha] of [[46, .3], [28, .45], [12, .8]]) { c.lineDashOffset = (46 - size) / 2 * -1 - t * 34; stroke(c, arcs, 1.7, alpha * flow, [size, 104 - size]); }
    c.lineDashOffset = 0;
    for (const [x, y, r, a] of marks) { c.globalAlpha = a; disc(x, y, r); }
    const home = view(A), k = W / (c.canvas?.clientWidth || W);
    if (hidden(home)) return;
    c.fillStyle = c.strokeStyle = accent;
    for (const { age } of s.rings) { const ring = new Path2D(); ring.arc(home[0], home[1], 8 + age * 13, 0, 2 * PI); stroke(c, ring, 1.3, .7 * min(1, age * 2) * max(0, 1 - age / 3.2)); }
    c.globalAlpha = .28; disc(home[0], home[1], (13 + 2.5 * sin(t * 2)) * k); c.globalAlpha = 1; disc(home[0], home[1], 7 * k);
  };
}

// Where each drawing's waves start: at the Gilis, from the left edge, and (globe) from Lombok itself
const EVERY = 4.5;
export default cards => animate(cards, [[lombok, 106, 142], [bali, -20, 210], [globe, 0, 0]]);

// Shared with the project cards (projects.js). scenes: [drawing, x, y of where its waves start], used in turn
export function animate(cards, scenes) {
  cards.forEach((card, i) => {
    const [make, x, y] = scenes[i % scenes.length];
    const art = card.querySelector(".place-art"), canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    if (!c) return;
    const s = { t: 0, rings: [] };
    let draw, speed = 0, goal = 0, last = 0, frame = 0, wait = 0;
    const paint = () => {
      const w = Math.round(art.clientWidth * min(2, devicePixelRatio || 1)), h = Math.round(w * H / W);
      if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
      c.setTransform(w / W, 0, 0, w / W, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
      c.lineCap = "round"; c.strokeStyle = c.fillStyle = getComputedStyle(art).color;
      draw(c, s, "#FF5A47");
    };
    // The speed eases up on hover and back down after, so the drawing slows to a stop where it is
    const tick = now => {
      const dt = max(0, min(.05, (now - last) / 1000)); // a first frame can be stamped before the hover
      last = now;
      speed += (goal - speed) * (1 - exp(-dt * 2.5)); s.t += dt * speed;
      if (goal && (wait -= dt) <= 0) { s.rings.push({ x, y, age: 0 }); wait = EVERY; }
      s.rings = s.rings.filter(ring => (ring.age += dt * speed) < 8);
      paint();
      frame = goal || speed > .01 ? requestAnimationFrame(tick) : 0;
    };
    const run = on => {
      goal = on ? 1 : 0;
      if (!on || frame) return;
      if (!draw) { draw = make(); art.append(canvas); paint(); art.classList.add("is-live"); }
      last = performance.now(); frame = requestAnimationFrame(tick);
    };
    card.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") run(true); });
    card.addEventListener("pointerleave", () => run(false));
    if (card.matches(":hover")) run(true);
    const again = () => { if (draw && !frame) paint(); };
    new ResizeObserver(again).observe(art);
    new MutationObserver(again).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  });
}
