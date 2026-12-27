(() => {
  'use strict';
  /* One object tells the story of the site.
     Three planes (hardware, network, software) each carry a third of the same frame and a third of the same line.
     Loose sparks and pages are the visitor's own files. As the planes align, the frame closes and holds them.
     Whatever touches the closed frame from inside turns back, and the frame lights where it was touched. */
  const root = document.documentElement;
  const canvas = document.getElementById('experience-canvas') || (() => {
    const el = document.createElement('canvas');
    el.id = 'experience-canvas';
    el.setAttribute('aria-hidden', 'true');
    const backdrop = document.querySelector('.atmosphere');
    backdrop ? backdrop.after(el) : document.body.prepend(el);
    return el;
  })();
  const ctx = canvas.getContext?.('2d', { alpha: true });
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a).toFixed(3)})`;
  const emitSound = kind => window.dispatchEvent(new CustomEvent('grok:sound', { detail: { kind } }));
  const still = () => reduced.matches || root.classList.contains('motion-paused');

  const AMBER = [233, 184, 98], SKY = [176, 210, 250], COBALT = [92, 156, 242], WHITE = [255, 255, 255];
  const layerColors = [AMBER, SKY, COBALT];
  const TAU = Math.PI * 2, CURVE = .24, POWER = 2 / CURVE;

  const opening = document.querySelector('.hero, .service-hero');
  const perception = document.querySelector('.perception');
  const perceptionView = document.querySelector('.perception-view');
  const closing = document.querySelector('.contact, .service-contact');
  const openingCard = opening?.querySelector('.hero-product, .service-motif');
  const closingCard = closing?.querySelector('.conversation-note');
  const layerTags = [...document.querySelectorAll('.layer-labels span')];
  const lensButtons = [...document.querySelectorAll('[data-lens]')];
  const caption = document.querySelector('.boundary-caption');
  const alignedHeading = perception?.querySelector('h2');

  // How the frame looks at each step. Positions are worked out from the page.
  const acts = {
    detail: { rx: .16, ry: -.66, rz: .07, depth: 1.05, spread: .42, gather: 0 },
    relationship: { rx: .24, ry: -.34, rz: .04, depth: .5, spread: .16, gather: .55 },
    whole: { rx: 0, ry: 0, rz: 0, depth: 0, spread: 0, gather: 1 }
  };
  const actStops = { detail: .08, relationship: .46, whole: .88 };
  const shapeKeys = ['rx', 'ry', 'rz', 'depth', 'spread', 'gather', 'warmth', 'opacity', 'solid'];

  let width = 0, height = 0, mobile = false, frame = 0, last = 0, clock = 0;
  let pose = null, target = null, scene = '', chosenAct = null, shownAct = '';
  let intro = still() || scrollY > 50 ? 1 : 0;
  let pulse = 1, halo = 0, nextPulse = 0, wasWhole = false, slow = 0, detailLevel = 1;
  const pointer = { x: 0, y: 0, tilt: [0, 0], goal: [0, 0], seen: -9 };
  let sparks = [], hits = [], thirds = [], ring = [], rim = [];

  const unitPoint = angle => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: Math.sign(c) * Math.abs(c) ** CURVE, y: Math.sign(s) * Math.abs(s) ** CURVE, wave: Math.sin(angle * 2), lift: Math.sin(angle) };
  };
  function buildTables() {
    const n = mobile ? 34 : 52;
    ring = Array.from({ length: n * 3 + 1 }, (_, i) => unitPoint(i / (n * 3) * TAU));
    thirds = [0, 1, 2].map(layer => Array.from({ length: n + 1 }, (_, i) => unitPoint(-Math.PI / 2 + (layer + i / n) * TAU / 3)));
    // Even spacing, so a ripple travels along the frame at one speed.
    const fine = Array.from({ length: 2401 }, (_, i) => unitPoint(i / 2400 * TAU));
    const lengths = [0];
    for (let i = 1; i < fine.length; i++) lengths.push(lengths[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y));
    rim = [];
    const steps = mobile ? 110 : 170;
    for (let i = 0, k = 0; i <= steps; i++) {
      const at = lengths.at(-1) * i / steps;
      while (k < lengths.length - 1 && lengths[k] < at) k++;
      rim.push(fine[k]);
    }
  }
  function buildSparks() {
    const count = mobile ? 190 : 460, pages = mobile ? 12 : 26;
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    sparks = Array.from({ length: count }, (_, i) => ({
      x: (random() - .5) * width * 1.5, y: (random() - .5) * height * 1.3, vx: 0, vy: 0,
      rank: random(), phase: random() * TAU, warm: random() < .34, bright: .35 + random() * .65,
      page: i < pages, turn: (random() - .5) * .7, held: false
    }));
    sparks.forEach(s => { s.home = [s.x, s.y]; });
  }

  /* ---------- Where the frame is ---------- */
  function around(el, margin, shape) {
    const box = el.getBoundingClientRect();
    return { cx: box.left + box.width / 2, cy: box.top + box.height / 2, hx: box.width / 2 + margin, hy: box.height / 2 + margin, band: margin, warmth: 0, opacity: 1, solid: 1, ...shape };
  }
  function progress() {
    const track = mobile && perceptionView ? perceptionView : perception;
    const box = track.getBoundingClientRect();
    return clamp(-box.top / Math.max(1, box.height - height));
  }
  function perceptionPose() {
    const base = { warmth: .1, opacity: 1, solid: 0 };
    let shape;
    if (reduced.matches) shape = acts[chosenAct || 'whole'];
    else {
      const p = progress();
      const toRelation = ease(clamp((p - .16) / .22)), toWhole = ease(clamp((p - .54) / .2));
      shape = {};
      Object.keys(acts.whole).forEach(key => { shape[key] = mix(mix(acts.detail[key], acts.relationship[key], toRelation), acts.whole[key], toWhole); });
    }
    let hx = Math.min(height * .275, width * .2), cx = width * .725, cy = height * .49;
    if (mobile) { hx = Math.min(width * .385, height * .27); cx = width * .5; cy = height * .44; }
    // The frame arrives and leaves with its scene, and holds still in between.
    const track = (mobile && perceptionView ? perceptionView : perception).getBoundingClientRect();
    if (reduced.matches) cy += track.top;
    else cy += (mobile ? Math.max(track.top, 0) : 0) + Math.min(track.bottom - height, 0);
    return { cx, cy, hx, hy: hx * 1.1, band: hx * .44, ...base, ...shape };
  }
  function readPage() {
    const visible = el => { if (!el) return null; const b = el.getBoundingClientRect(); return b.bottom > 0 && b.top < height && b.height ? b : null; };
    const first = visible(opening), middle = visible(perception), end = visible(closing);
    let next = null, name = '';
    if (end && closingCard) {
      name = 'closing';
      next = around(closingCard, mobile ? 17 : 46, { ...acts.whole, warmth: .85 });
    } else if (middle) {
      name = 'story';
      next = perceptionPose();
      if (first && openingCard?.getClientRects().length && !mobile) {
        const a = openingPose(), t = ease(clamp(1 - middle.top / (height * .8)));
        Object.keys(a).forEach(key => { next[key] = mix(a[key], next[key], t); });
      } else if (mobile && first && openingCard?.getClientRects().length) {
        const box = perceptionView?.getBoundingClientRect();
        if (box && box.top > height * .9) next = openingPose();
      }
    } else if (first && openingCard?.getClientRects().length) {
      name = 'story';
      next = openingPose();
    }
    if (next && name !== scene) pose = null;
    scene = name;
    target = next;
    if (pose && target) ['cx', 'cy', 'hx', 'hy', 'band'].forEach(key => { pose[key] = target[key]; });
  }
  function openingPose() {
    const card = openingCard.matches('.hero-product');
    const apart = perception ? 1 : .55;
    const settled = around(openingCard, mobile ? 17 : card ? 50 : 40, {
      rx: (mobile ? .03 : .1) * apart, ry: (mobile ? -.08 : -.36) * apart, rz: .035 * apart,
      depth: (mobile ? .3 : .62) * apart, spread: (mobile ? .12 : .36) * apart, gather: .62, solid: card ? 1 : 0
    });
    if (!mobile || !card) return settled;
    // On phones the planes open beside the headline, then travel down to frame the picture.
    const box = openingCard.getBoundingClientRect(), t = ease(clamp((height * 1.02 - box.top) / (height * .28)));
    const hx = width * .3, start = { ...acts.detail, cx: width * .92, cy: opening.getBoundingClientRect().top + height * .31, hx, hy: hx * 1.1, band: hx * .44, gather: .4, warmth: 0, opacity: .7, solid: 0 };
    Object.keys(start).forEach(key => { settled[key] = mix(start[key], settled[key], t); });
    return settled;
  }

  /* ---------- Projection ---------- */
  let cy1 = 1, sy1 = 0, cx1 = 1, sx1 = 0, cz1 = 1, sz1 = 0, unit = 200;
  function aim() {
    const calm = 1 - pose.gather * .55;
    const ry = pose.ry + pointer.tilt[0] * .09 * calm - (1 - intro) * .35, rx = pose.rx + pointer.tilt[1] * .06 * calm;
    cy1 = Math.cos(ry); sy1 = Math.sin(ry); cx1 = Math.cos(rx); sx1 = Math.sin(rx); cz1 = Math.cos(pose.rz); sz1 = Math.sin(pose.rz);
    unit = Math.min(pose.hx, pose.hy);
  }
  function project(x, y, z) {
    const xa = x * cy1 + z * sy1, za = z * cy1 - x * sy1;
    const yb = y * cx1 - za * sx1, zb = za * cx1 + y * sx1;
    const s = 5 * unit / (5 * unit - zb);
    return { x: pose.cx + (xa * cz1 - yb * sz1) * s, y: pose.cy + (yb * cz1 + xa * sz1) * s, z: zb, s };
  }
  const apart = () => pose.depth + (1 - intro) * .7;
  function onFrame(point, radius, layer) {
    const off = layer - 1, depth = apart(), inset = (1 - radius) * pose.band;
    const ripple = 1 + point.wave * .022 * Math.sin(radius * Math.PI) * depth;
    return project(
      point.x * (pose.hx - inset) * ripple + off * pose.spread * .19 * unit,
      point.y * (pose.hy - inset) * ripple + off * pose.spread * .15 * unit,
      (off * depth + radius * radius * point.lift * .055 * depth) * unit
    );
  }
  function line(points, color, alpha, weight) {
    ctx.beginPath();
    points.forEach((p, i) => { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  /* ---------- Files, held or loose ---------- */
  const reach = (x, y, hx, hy) => (Math.abs(x / hx) ** POWER + Math.abs(y / hy) ** POWER) ** (1 / POWER);
  function wallSize() {
    const inset = pose.band * (1 - pose.solid);
    return [Math.max(20, pose.hx - inset), Math.max(20, pose.hy - inset)];
  }
  function touch(x, y, force) {
    if (hits.length > 13) hits.shift();
    hits.push({ x, y, age: 0, force });
  }
  function moveSparks(dt) {
    const [wx, wy] = wallSize();
    const fx = pose.hx - pose.band, fy = pose.hy - pose.band;
    const px = pointer.x - pose.cx, py = pointer.y - pose.cy;
    const pointerInside = clock - pointer.seen < 1.6 && pose.solid < .5 && reach(px, py, wx, wy) < 1;
    const closed = pose.gather > .9;
    const drag = Math.exp(-dt * 1.5);
    const left = -pose.cx - 50, right = width - pose.cx + 50, top = -pose.cy - 50, bottom = height - pose.cy + 50;
    for (const s of sparks) {
      const wanted = s.rank < pose.gather;
      const wave = clock * .35 + s.phase;
      let ax = Math.sin(s.y * .006 + wave) * 26, ay = Math.cos(s.x * .005 - wave * .8) * 26;
      const r = Math.hypot(s.x, s.y) || 1;
      if (!wanted) { s.held = false; ax -= 7; }
      else if (!s.held) {
        const pull = 190 + Math.min(r, 500) * .55;
        ax += -s.x / r * pull - s.y / r * 70;
        ay += -s.y / r * pull + s.x / r * 70;
        if (reach(s.x, s.y, wx, wy) < .94) s.held = true;
      } else {
        const swirl = pose.solid > .5 ? 74 : 30;
        ax += -s.y / r * swirl; ay += s.x / r * swirl;
        if (pose.solid > .5 && reach(s.x, s.y, fx, fy) < 1.03) { ax += s.x / r * 420; ay += s.y / r * 420; }
      }
      if (pointerInside && s.held) {
        const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy) || 1, range = unit * .62;
        if (d < range) { const push = (1 - d / range) * 2500; ax += dx / d * push; ay += dy / d * push; }
      }
      s.vx = (s.vx + ax * dt) * drag; s.vy = (s.vy + ay * dt) * drag;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.held) {
        const f = reach(s.x, s.y, wx, wy);
        if (f > .97) {
          // The frame has moved past this one: let it travel in instead of jumping.
          if (f > 1.35) s.held = false;
          else {
            let nx = Math.sign(s.x) * Math.abs(s.x / wx) ** (POWER - 1) / wx, ny = Math.sign(s.y) * Math.abs(s.y / wy) ** (POWER - 1) / wy;
            const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
            const speed = s.vx * nx + s.vy * ny;
            s.x *= .97 / f; s.y *= .97 / f;
            if (speed > 0) {
              s.vx -= speed * nx * 1.6; s.vy -= speed * ny * 1.6;
              if (closed && speed > 60) touch(s.x, s.y, clamp(speed / 260, .25, 1));
            }
          }
        }
      } else if (!wanted) {
        if (s.x < left) s.x = right; else if (s.x > right) s.x = left;
        if (s.y < top) s.y = bottom; else if (s.y > bottom) s.y = top;
      }
    }
  }
  // Give the visitor's still picture the same meaning: everything is already inside.
  function placeSparks() {
    const [wx, wy] = wallSize();
    sparks.forEach((s, i) => {
      if (s.rank >= pose.gather) { [s.x, s.y] = s.home; s.vx = s.vy = 0; s.held = false; return; }
      const a = i * 2.39996, q = Math.sqrt(s.rank) * .9;
      const p = pose.solid > .5 ? unitPoint(a) : { x: Math.cos(a) * q, y: Math.sin(a) * q };
      const inset = pose.solid > .5 ? pose.band * (.2 + s.bright * .5) : 0;
      s.x = p.x * (wx - inset); s.y = p.y * (wy - inset); s.vx = s.vy = 0; s.held = true;
    });
  }

  /* ---------- Drawing ---------- */
  function drawPlane(layer) {
    const color = layerColors[layer].map((v, i) => mix(v, AMBER[i], pose.warmth * .75));
    const alpha = pose.opacity * (.35 + intro * .65);
    const outer = ring.map(p => onFrame(p, 1, layer)), inner = ring.map(p => onFrame(p, 0, layer));
    ctx.beginPath();
    outer.forEach((p, i) => { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.closePath();
    inner.forEach((p, i) => { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.closePath();
    const a = outer[0], b = outer[Math.floor(outer.length * .38)];
    const glass = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    glass.addColorStop(0, rgba(color, alpha * .03)); glass.addColorStop(1, rgba(color, alpha * .13));
    ctx.fillStyle = glass;
    ctx.fill('evenodd');
    const count = Math.round(clamp(pose.band / 6, 4, mobile ? 14 : 24) * detailLevel);
    for (let i = 0; i <= count; i++) {
      const r = i / count, edge = i === 0 || i === count;
      line(thirds[layer].map(p => onFrame(p, r, layer)), color, alpha * (edge ? .95 : .2 + .26 * Math.sin(r * Math.PI) ** 2), edge ? 1.5 : .8);
    }
    line(outer, color, alpha * .34, .9);
    line(inner, color, alpha * .3, .9);
  }
  // Each plane holds a third of this line. It is only a line when all three agree.
  const route = t => [(t - .5) * 1.18 * (pose.hx - pose.band), Math.cos(t * TAU) * .12 * unit];
  const routePoint = t => { const [x, y] = route(t); return project(x, y, (Math.min(2, Math.floor(t * 3)) - 1) * apart() * unit); };
  function drawRoute() {
    const alpha = pose.opacity * (1 - pose.solid);
    if (alpha < .05) return;
    const ends = [];
    for (let layer = 0; layer < 3; layer++) {
      const points = Array.from({ length: 25 }, (_, i) => { const [x, y] = route((layer + i / 24) / 3); return project(x, y, (layer - 1) * apart() * unit); });
      line(points, layerColors[layer], alpha * .2, 7);
      line(points, layerColors[layer], alpha * .95, 1.7);
      ends.push([points[0], points.at(-1)]);
    }
    if (apart() > .03) {
      ctx.setLineDash([2, 6]);
      for (let i = 0; i < 2; i++) line([ends[i][1], ends[i + 1][0]], SKY, alpha * .5, 1);
      ctx.setLineDash([]);
    }
    ends.flat().forEach((p, i) => {
      const join = i > 0 && i < 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, join ? 2.6 : 4.2, 0, TAU);
      ctx.fillStyle = rgba(WHITE, alpha * .95); ctx.fill();
    });
    if (pulse < 1) {
      const fade = Math.sin(pulse * Math.PI);
      line(Array.from({ length: 12 }, (_, i) => routePoint(clamp(pulse - i * .016, 0, .999))), AMBER, alpha * fade * .8, 3.4);
      glow(routePoint(clamp(pulse, 0, .999)), 30, AMBER, alpha * fade);
    }
  }
  function glow(p, size, color, alpha) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
    g.addColorStop(0, rgba(WHITE, alpha)); g.addColorStop(.22, rgba(color, alpha * .6)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(p.x - size, p.y - size, size * 2, size * 2);
  }
  function drawSparks() {
    const groups = new Map();
    for (const s of sparks) {
      const p = project(s.x, s.y, 0);
      if (p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20) continue;
      // Loose files stay quiet behind the words. Held ones are allowed to shine.
      const quiet = s.held ? 1 : clamp((p.x - width * .3) / (width * .4), mobile ? .45 : .3, mobile ? .6 : .85);
      const alpha = s.bright * quiet * pose.opacity * intro;
      if (s.page) { drawPage(s, p, alpha); continue; }
      const level = Math.ceil(alpha * 4) / 4;
      const key = (s.warm ? 'a' : 's') + level;
      if (!groups.has(key)) groups.set(key, { color: s.warm ? AMBER : SKY, level, dots: [] });
      groups.get(key).dots.push(p.x, p.y, p.x - s.vx * .035 - .1, p.y - s.vy * .035);
    }
    groups.forEach(({ color, level, dots }) => {
      ctx.beginPath();
      for (let i = 0; i < dots.length; i += 4) { ctx.moveTo(dots[i], dots[i + 1]); ctx.lineTo(dots[i + 2], dots[i + 3]); }
      ctx.strokeStyle = rgba(color, level); ctx.lineWidth = level > .6 ? 2.3 : 1.7; ctx.stroke();
    });
  }
  function drawPage(s, p, alpha) {
    const turn = s.turn + Math.sin(clock * .4 + s.phase) * .16;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(turn);
    ctx.beginPath();
    ctx.moveTo(-6, -8); ctx.lineTo(2, -8); ctx.lineTo(6, -4); ctx.lineTo(6, 8); ctx.lineTo(-6, 8); ctx.closePath();
    ctx.fillStyle = rgba([24, 48, 70], alpha * .9); ctx.fill();
    ctx.moveTo(-3, -1); ctx.lineTo(3, -1); ctx.moveTo(-3, 3); ctx.lineTo(2, 3);
    ctx.strokeStyle = rgba(s.warm ? AMBER : WHITE, alpha); ctx.lineWidth = 1.1; ctx.stroke();
    ctx.restore();
  }
  function drawWall() {
    const closed = clamp((pose.gather - .75) / .25) * (1 - clamp(apart() * 8));
    if (closed < .02) return;
    const [wx, wy] = wallSize();
    const px = pointer.x - pose.cx, py = pointer.y - pose.cy, near = clamp(1.6 - (clock - pointer.seen));
    const resting = .2 + .05 * Math.sin(clock * 1.3);
    let before = null;
    rim.forEach(point => {
      const x = point.x * wx, y = point.y * wy, p = project(x, y, 0);
      let light = resting;
      for (const h of hits) {
        const d = Math.hypot(x - h.x, y - h.y), front = h.age * 330;
        light += h.force * (Math.exp(-(((d - front) / 26) ** 2)) + .8 * Math.exp(-((d / 30) ** 2))) * Math.max(0, 1 - h.age / 1.1);
      }
      if (near) light += near * .85 * Math.exp(-((Math.hypot(x - px, y - py) / (unit * .42)) ** 2));
      light = Math.min(light, 1.2) * closed;
      if (before) {
        const color = [0, 1, 2].map(i => mix(AMBER[i], 255, clamp(light - .5)));
        line([before, p], color, light * .22, 11);
        line([before, p], color, light, 1.4 + light * 1.8);
      }
      before = p;
    });
  }
  function drawLabels() {
    const show = scene === 'story' && target && !target.solid && (!opening || opening.getBoundingClientRect().bottom < height * .5) ? clamp((pose.depth - .12) / .3) * intro * (1 - pose.solid) : 0;
    layerTags.forEach((tag, layer) => {
      tag.style.opacity = show.toFixed(3);
      if (!show) return;
      const p = onFrame(unitPoint(-Math.PI * .5), 1, layer);
      tag.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + (mobile ? -20 : pose.band * .3)).toFixed(1)}px) translate(-50%,-50%)`;
    });
  }
  // The caption rests on the lower edge of the finished frame.
  function drawCaption() {
    if (!caption) return;
    const show = pose && scene === 'story' && !pose.solid ? clamp((pose.gather - .85) / .15) * clamp(1 - apart() * 12) : 0;
    caption.style.opacity = show.toFixed(3);
    if (show) { const p = project(0, mobile ? pose.hy - pose.band + 8 : pose.hy - 4, 0); caption.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,${mobile ? 0 : -100}%)`; }
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!pose) { layerTags.forEach(tag => { tag.style.opacity = 0; }); drawCaption(); return; }
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    aim();
    [0, 1, 2].forEach(drawPlane);
    drawRoute();
    drawSparks();
    drawWall();
    if (halo > .01) {
      const grow = 1 + (1 - halo) * .55;
      line(ring.map(p => project(p.x * pose.hx * grow, p.y * pose.hy * grow, 0)), AMBER, halo * halo * .7, 2.4 * halo);
      glow({ x: pose.cx, y: pose.cy }, unit * 1.5, AMBER, halo * .3);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawLabels();
    drawCaption();
    if (!root.classList.contains('experience-ready')) root.classList.add('experience-ready');
  }

  /* ---------- Time ---------- */
  function showAct() {
    if (!perception || scene !== 'story') return;
    const p = reduced.matches ? 0 : progress();
    const act = reduced.matches ? chosenAct || 'whole' : p > .64 ? 'whole' : p > .28 ? 'relationship' : 'detail';
    if (act !== shownAct) { shownAct = act; lensButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lens === act))); }
    alignedHeading?.style.setProperty('--apart', reduced.matches ? 0 : pose.depth.toFixed(3));
    const whole = !pose.solid && pose.depth < .02 && pose.gather > .97;
    if (whole && !wasWhole) {
      if (!root.classList.contains('experience-whole')) root.classList.add('experience-whole');
      if (!still()) { halo = 1; pulse = 0; nextPulse = clock + 4.5; emitSound('align'); }
    }
    wasWhole = whole;
  }
  function rest() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0; intro = 1; pulse = 1; halo = 0; hits = [];
    pointer.tilt = [0, 0]; pointer.goal = [0, 0]; pointer.seen = -9;
    readPage();
    pose = target ? { ...target } : null;
    if (pose) { placeSparks(); showAct(); }
    draw();
  }
  function tick(time) {
    frame = 0;
    if (document.hidden) { last = 0; return; }
    if (still()) { rest(); return; }
    const dt = last ? Math.min(.05, (time - last) / 1000) : .016;
    // Slower machines keep the idea with fewer lines and sparks.
    if (last) slow = mix(slow, time - last > 30 ? 1 : 0, .03);
    if (slow > .7 && detailLevel === 1) { detailLevel = .5; sparks = sparks.filter((s, i) => s.page || i % 2); }
    last = time; clock += dt;
    readPage();
    if (!target) { pose = null; draw(); last = 0; return; }
    if (!pose) { pose = { ...target }; if (scene === 'closing') placeSparks(); }
    const pace = 1 - Math.exp(-dt * 9);
    shapeKeys.forEach(key => { pose[key] = Math.abs(target[key] - pose[key]) < .0005 ? target[key] : mix(pose[key], target[key], pace); });
    [0, 1].forEach(i => { pointer.tilt[i] = mix(pointer.tilt[i], pointer.goal[i], pace * .6); });
    if (intro < 1) intro = Math.min(1, intro + dt / 1.7 * (1.35 - intro));
    halo = Math.max(0, halo - dt / 1.3);
    if (pulse < 1) pulse = Math.min(1, pulse + dt / 1.5);
    else if (clock > nextPulse) { pulse = 0; nextPulse = clock + 5; }
    hits.forEach(h => { h.age += dt; });
    hits = hits.filter(h => h.age < 1.1);
    aim();
    moveSparks(dt);
    showAct();
    draw();
    request();
  }
  function request() { if (!frame && !document.hidden) frame = requestAnimationFrame(tick); }
  function resize() {
    const wide = innerWidth;
    // Phone address bars change the height while scrolling. Only a new width rebuilds the scene.
    const rebuild = wide !== width;
    width = wide; height = innerHeight; mobile = width < 761;
    const scale = Math.min(devicePixelRatio || 1, mobile ? 2 : 1.5);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (rebuild) { buildTables(); buildSparks(); pose = null; }
    still() ? rest() : request();
  }
  function wake() { still() ? rest() : request(); }

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', resize, { passive: true });
  const follow = event => {
    if (still()) return;
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.seen = clock;
    if (event.pointerType !== 'touch') pointer.goal = [(event.clientX / width - .5) * 2, (event.clientY / height - .5) * 2];
    request();
  };
  addEventListener('pointermove', follow, { passive: true });
  // A press scatters everything inside. The frame catches all of it.
  addEventListener('pointerdown', event => {
    if (still() || !pose || pose.solid > .5 || event.target.closest?.('a,button,summary,input,dfn')) return;
    follow(event); aim();
    const x = event.clientX - pose.cx, y = event.clientY - pose.cy, [wx, wy] = wallSize();
    if (reach(x, y, wx, wy) > 1) return;
    sparks.forEach(s => {
      if (!s.held) return;
      const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy) || 1, kick = 900 * Math.exp(-d / (unit * 1.4));
      s.vx += dx / d * kick; s.vy += dy / d * kick;
    });
    emitSound('tick');
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.goal = [0, 0]; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  reduced.addEventListener?.('change', () => { pose = null; wake(); });
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['class'] });

  const goTo = act => {
    if (reduced.matches) { chosenAct = act; emitSound(act === 'whole' ? 'align' : 'tick'); rest(); return; }
    const track = mobile && perceptionView ? perceptionView : perception;
    const box = track.getBoundingClientRect();
    scrollTo({ top: scrollY + box.top + (box.height - height) * actStops[act], behavior: still() ? 'auto' : 'smooth' });
    if (act === shownAct && act === 'whole' && !still()) { halo = 1; pulse = 0; emitSound('align'); }
  };
  lensButtons.forEach(button => button.addEventListener('click', () => goTo(button.dataset.lens)));
  document.querySelector('.grok-entry dfn')?.addEventListener('click', () => goTo('whole'));

  window.grokExperience = { refresh: resize, pulse: () => { if (!still()) { pulse = 0; request(); } } };
  resize();
  document.fonts?.ready.then(wake);
})();
