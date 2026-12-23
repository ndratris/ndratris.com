// The line art in the About cards, drawn live so it can move while a card is hovered.
// site.js loads this file when the cards come near the screen. At t = 0 each drawing matches its still
// picture (assets/about/*.svg), so the switch from picture to canvas can't be seen.
const W = 400, H = 380, { sin, cos, exp, hypot, PI, min, max } = Math, rad = d => d * PI / 180;
const bump = (x, c, w) => exp(-(((x - c) / w) ** 2));
const line = (path, pts) => pts.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
const stroke = (c, path, width, alpha = 1, dash = []) => { c.lineWidth = width; c.globalAlpha = alpha; c.setLineDash(dash); c.stroke(path); };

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
  return (c, t) => {
    const near = new Float32Array(K).fill(1e9), land = new Path2D(), sea = new Path2D(), edge = new Path2D(), seen = new Uint8Array(coast.length);
    rows.forEach(({ y0, h, coast: at }, i) => {
      for (const n of at) seen[n] = coast[n][1] < near[Math.round(coast[n][0] / 2)] + 1.5 ? 1 : 0;
      let kind = 0;
      for (let k = 0; k < K; k++) {
        const x = k * 2, isLand = h[k] >= 0;
        const y = y0 - (isLand ? h[k] * (1 + .06 * sin(x * .23 + i * 1.3 + t * 1.1)) + .7 * sin(x * .16 + i * .8 + t * 1.2) : (.5 + min(1, t) * .7) * sin(x * .05 + i * .9 + t * 1.4));
        const now = y < near[k] - .3 ? (isLand ? 1 : 2) : 0;
        if (y < near[k]) near[k] = y;
        if (now) {
          const path = now === 1 ? land : sea;
          now === kind ? path.lineTo(x, y) : path.moveTo(x, y);
        }
        kind = now;
      }
    });
    coast.forEach((p, i) => { const j = (i + 1) % coast.length; if (seen[i] && seen[j]) { edge.moveTo(...p); edge.lineTo(...coast[j]); } });
    for (const [x, y, r] of gilis) { edge.moveTo(x + r + 1.5, y); edge.ellipse(x, y, r + 1.5, (r + 1.5) / 1.5, 0, 0, 2 * PI); }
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
  return (c, t) => {
    const Y = Array.from({ length: K }, (_, k) => {
      const d = k / (K - 1), a = (1 - d) * 20 + 7, y0 = H - 6 - 262 * (1 - (1 - d) ** 1.5) * .98;
      return xs.map(x => y0 + a * sin(x * .0125 + .5 + k * .27 + t * .35) + a * .45 * sin(x * .031 + k * .5 + t * .5));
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
      const sway = (sin(t * 1.3 + n) - sin(n)) * h * .035, y = Y[K - 1][x >> 2], X = x + lean + sway, T = y - h;
      palms.moveTo(x, y); palms.quadraticCurveTo(x + lean * .1, y - h * .6, X, T);
      FRONDS.forEach(([a, b], f) => {
        const lift = (sin(t * 1.9 + n + f) - sin(n + f)) * r * .05;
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

// Remote: a dotted globe that turns gently, with small dots travelling out of Lombok along the routes
const LAND = [[[-10,36],[-9,43],[-2,44],[-4,48],[3,51],[8,54],[10,57],[5,59],[6,62],[15,68],[26,71],[40,67],[60,69],[75,73],[105,77],[140,73],[170,69],[180,68],[178,63],[163,60],[156,51],[155,59],[140,59],[136,54],[141,48],[130,42],[127,35],[125,39],[118,39],[122,31],[117,23],[108,21],[109,12],[105,9],[100,13],[103,2],[98,9],[97,17],[90,22],[80,15],[78,8],[73,17],[70,22],[60,25],[56,27],[49,30],[56,25],[59,22],[52,16],[44,13],[39,21],[34,28],[36,36],[27,37],[23,37],[19,42],[13,45],[18,40],[12,42],[8,44],[0,40],[-5,36]],[[-6,35],[10,37],[11,33],[20,31],[32,31],[37,21],[43,12],[51,12],[40,-3],[40,-15],[35,-20],[32,-28],[26,-34],[18,-34],[12,-17],[9,-1],[9,4],[-8,5],[-17,14],[-16,24]],[[114,-22],[122,-18],[130,-12],[136,-12],[136,-16],[141,-17],[142,-11],[146,-19],[153,-26],[150,-37],[140,-38],[131,-32],[118,-35],[114,-30]],[[95,5],[104,-2],[106,-6],[101,-3]],[[105,-6],[114,-7],[119,-9],[108,-8]],[[109,1],[117,7],[118,1],[115,-4],[110,-3]],[[119,1],[125,1],[121,-1],[123,-5],[120,-5]],[[131,-1],[141,-3],[150,-10],[141,-9],[136,-4]],[[120,18],[122,18],[126,7],[122,8]],[[130,31],[136,34],[141,36],[142,43],[139,38],[131,34]],[[141,42],[145,44],[142,45]],[[-5,50],[1,51],[0,53],[-3,58],[-5,56],[-3,54]],[[80,10],[82,7],[80,6]],[[44,-16],[50,-15],[47,-25],[44,-22]],[[173,-35],[178,-38],[167,-46],[172,-42]]];
function globe() {
  const R = 176, CX = 200, CY = 196, B = rad(12), HOME = [116.3, -8.6];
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
  return (c, t, accent) => {
    const L = rad(88 + 20 * sin(t * .45)), cl = cos(L), sl = sin(L), cb = cos(B), sb = sin(B);
    const view = ([x, y, z]) => { const f = x * cl + y * sl; return [CX + R * (y * cl - x * sl), CY - R * (cb * z - sb * f), sb * z + cb * f]; };
    const hidden = ([x, y, z]) => z < 0 && hypot(x - CX, y - CY) < R;
    const dots = list => { const p = new Path2D(); for (const v of list) { const [x, y, z] = view(v); if (z >= .03) { p.moveTo(x, y); p.lineTo(x + .01, y); } } return p; };
    const disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); };
    const rim = new Path2D(); rim.arc(CX, CY, R, 0, 2 * PI);
    stroke(c, rim, .8, .35); stroke(c, dots(sea), 1.3, .28); stroke(c, dots(land), 2.7, .8);
    const arcs = new Path2D(), ends = [];
    routes.forEach(({ w, at }, n) => {
      const pts = [];
      for (let i = 0; i < 49; i++) { const p = view(at(i / 48)); if (hidden(p)) break; pts.push(p); }
      line(arcs, pts);
      if (pts.length === 49) ends.push(pts[48]);
      const u = (t * .28 / max(.5, w) + n * .37) % 1, p = view(at(u));
      if (!hidden(p)) ends.push([...p, 2.6, min(1, t) * min(1, u * 8, (1 - u) * 8)]);
    });
    stroke(c, arcs, 1.3);
    for (const [x, y, , r = 3.6, a = 1] of ends) { c.globalAlpha = a; disc(x, y, r); }
    const [x, y] = view(A), k = W / c.canvas.clientWidth;
    c.fillStyle = accent; c.globalAlpha = .28; disc(x, y, (13 + 2.5 * sin(t * 2)) * k); c.globalAlpha = 1; disc(x, y, 7 * k);
  };
}

export default function start(cards) {
  cards.forEach((card, i) => {
    const art = card.querySelector(".place-art"), canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    if (!c) return;
    let draw, t = 0, speed = 0, goal = 0, last = 0, frame = 0;
    const paint = () => {
      const w = Math.round(art.clientWidth * min(2, devicePixelRatio || 1)), h = Math.round(w * H / W);
      if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
      c.setTransform(w / W, 0, 0, w / W, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
      c.lineCap = "round"; c.strokeStyle = c.fillStyle = getComputedStyle(card).color;
      draw(c, t, "#FF5A47");
    };
    // The speed eases up on hover and back down after, so the drawing slows to a stop where it is
    const tick = now => {
      const dt = min(.05, (now - last) / 1000); last = now;
      speed += (goal - speed) * (1 - exp(-dt * 4)); t += dt * speed; paint();
      frame = goal || speed > .01 ? requestAnimationFrame(tick) : 0;
    };
    const run = on => {
      goal = on ? 1 : 0;
      if (!on || frame) return;
      if (!draw) { draw = [lombok, bali, globe][i % 3](); art.append(canvas); paint(); art.classList.add("is-live"); }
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
