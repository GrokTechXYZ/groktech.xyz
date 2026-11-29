(() => {
  'use strict';
  const canvas = document.getElementById('experience-canvas');
  const ctx = canvas?.getContext?.('2d', { alpha: true });
  if (!ctx) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const names = ['arrival', 'perception', 'practice', 'work', 'contact'];
  const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const colors = [[164, 118, 52], [96, 132, 148], [40, 96, 168]];
  const emitSound = kind => window.dispatchEvent(new CustomEvent('grok:sound', { detail: { kind } }));
  // The three planes are the layers of the practice: hardware, network, software. In the working stack they say so.
  const layerTags = [...document.querySelectorAll('.layer-labels span')];
  const poses = [
    { x:.785, y:.48, size:.375, rx:.11, ry:-.67, rz:.07, depth:.85, opening:.13, spread:0, opacity:1, warmth:0 },
    { x:.735, y:.51, size:.26, rx:0, ry:0, rz:0, depth:0, opening:1, spread:0, opacity:1, warmth:0 },
    { x:.25, y:.56, size:.32, rx:1.06, ry:-.42, rz:.17, depth:.95, opening:.58, spread:1, opacity:.78, warmth:.06 },
    { x:.80, y:.23, size:.28, rx:.14, ry:.10, rz:0, depth:.1, opening:1, spread:0, opacity:.08, warmth:0 },
    { x:.77, y:.52, size:.345, rx:.08, ry:-.34, rz:-.05, depth:.62, opening:1.15, spread:0, opacity:.92, warmth:.58 }
  ];
  const lensPoses = {
    detail: { rx:.14, ry:-.62, rz:.06, depth:.92, opening:.24, spread:.32, warmth:0 },
    relationship: { rx:.28, ry:-.28, rz:.04, depth:.46, opening:.72, spread:.12, warmth:.14 },
    whole: { rx:0, ry:0, rz:0, depth:0, opening:1, spread:0, warmth:.18 }
  };
  const phone = [
    [.90,.355,.255,.52], [.5,.698,.143,.95], [.78,.28,.26,.16], [.87,.24,.26,.04], [.86,.36,.28,.40]
  ];
  poses.forEach(pose => { pose.aspectX = 1; pose.aspectY = 1; });
  const projectWindows = [...document.querySelectorAll('.project-preview')];
  let width = innerWidth, height = innerHeight, mobile = width < 760;
  let anchors = [], current = { ...poses[0] }, target = { ...poses[0] };
  let frame = 0, last = 0, introStart = null, painted = false;
  let intro = !reduced.matches && !root.classList.contains('motion-paused') && scrollY < 50 && !location.hash ? 0 : 1;
  const pointer = { x:0, y:0, tx:0, ty:0 };
  const emphasis = [0, 0, 0];
  let selectedLayers = [], whole = false, labelLimit = Infinity, labelsFit = false, tagWidths = [0, 0, 0], perceptionRoom = null;
  let activeSceneIndex = 0, activeLens = null;
  let pulse = 0, pulseActive = false, alignHalo = 0, introPulsed = intro === 1;

  // Precomputed superellipse unit tables eliminate thousands of Math.pow/trig calls per frame.
  let fullLut = [];
  let thirdLuts = [[], [], []];
  const buildEntry = angle => {
    const c = Math.cos(angle), s = Math.sin(angle);
    const sx = Math.sign(c) * Math.pow(Math.abs(c), .24);
    const sy = Math.sign(s) * Math.pow(Math.abs(s), .24);
    return {
      angle, sx, sy,
      rip0: Math.sin(angle * 2), rip1: Math.sin(angle * 2 + .46), rip2: Math.sin(angle * 2 + .92),
      lift0: Math.sin(angle), lift1: Math.sin(angle + .55), lift2: Math.sin(angle + 1.10)
    };
  };
  function buildLuts() {
    const fullCount = mobile ? 96 : 144;
    fullLut = Array.from({ length: fullCount + 1 }, (_, i) => buildEntry((i / fullCount) * Math.PI * 2));
    const segCount = mobile ? 34 : 52;
    thirdLuts = [0, 1, 2].map(layer => {
      const start = -Math.PI * .5 + layer * (Math.PI * 2 / 3);
      const span = Math.PI * 2 / 3;
      return Array.from({ length: segCount + 1 }, (_, i) => buildEntry(start + (i / segCount) * span));
    });
  }

  const canMove = () => !document.hidden && !reduced.matches && !root.classList.contains('motion-paused');
  const rgba = (color, alpha) => `rgba(${color[0]},${color[1]},${color[2]},${alpha.toFixed(4)})`;
  const tint = i => colors[i].map((value, channel) => Math.round(mix(value, colors[0][channel], current.warmth)));

  function triggerPulse(withHalo = false) {
    if (!canMove()) return;
    pulse = 0;
    pulseActive = true;
    if (withHalo) alignHalo = 1;
    request();
  }

  function poseAt(index) {
    const pose = { ...poses[index] };
    if (mobile) [pose.x, pose.y, pose.size, pose.opacity] = phone[index];
    if (index === 1 && activeLens && lensPoses[activeLens]) {
      Object.assign(pose, lensPoses[activeLens]);
    }
    if (index === 1 && mobile && perceptionRoom) {
      // On phones the aligned frame takes the space between the definition and the closing line.
      const [top, bottom] = perceptionRoom;
      pose.y = (top + bottom) / 2 / height;
      pose.size = Math.min(pose.size, Math.max(0, bottom - top - 24) / 2.06 / height);
    }
    if (index === 3 && projectWindows.length) {
      const boxes = projectWindows.map(el => el.getBoundingClientRect());
      const box = boxes.reduce((best, rect) => Math.abs(rect.top + rect.height * .5 - height * .55) < Math.abs(best.top + best.height * .5 - height * .55) ? rect : best);
      const scale = Math.min(height * pose.size, width * (mobile ? .78 : .33));
      const margin = mobile ? 9 : 17;
      pose.x = (box.left + box.width * .5) / width;
      pose.y = (box.top + box.height * .5) / height;
      pose.aspectX = (box.width * .5 + margin) / (scale * .90);
      pose.aspectY = (box.height * .5 + margin) / (scale * 1.03);
      pose.rx = pose.ry = pose.rz = pose.depth = 0;
      pose.opening = 3.05;
      pose.opacity = mobile ? .58 : .90;
    }
    return pose;
  }

  const playgroundEl = document.querySelector('.ai-playground');
  function measure() {
    anchors = names.map(name => {
      const el = document.querySelector(`section[data-scene="${name}"]`);
      return Math.max(0, el.getBoundingClientRect().top + scrollY);
    });
    const list = document.querySelector('.practice-right');
    labelLimit = list ? list.getBoundingClientRect().left : Infinity;
    tagWidths = layerTags.map(tag => tag.offsetWidth);
    const stage = document.querySelector('.perception-stage');
    const lensWrap = document.querySelector('.perception-lens-wrap');
    const entry = document.querySelector('.grok-entry');
    const line = document.querySelector('.perception-line');
    if (stage && entry && line) {
      const top = stage.getBoundingClientRect().top;
      const topBound = (mobile && lensWrap ? lensWrap.getBoundingClientRect().bottom : entry.getBoundingClientRect().bottom) - top;
      perceptionRoom = [topBound, line.getBoundingClientRect().top - top];
    }
  }

  const lensButtons = [...document.querySelectorAll('[data-lens]')];
  const syncLensUI = () => {
    const shown = activeLens || (activeSceneIndex === 1 && current.depth < .05 ? 'whole' : null);
    lensButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.lens === shown)));
  };

  function readTarget() {
    let index = 0;
    while (index < names.length - 1 && scrollY >= anchors[index + 1] - height * .66) index++;
    if (index !== 1 && activeLens) {
      activeLens = null;
      syncLensUI();
    }
    activeSceneIndex = index;
    if (!index) { target = poseAt(0); return; }
    const start = anchors[index] - height * .66;
    const end = anchors[index] + Math.min(height * .10, 70);
    const t = ease(clamp((scrollY - start) / (end - start)));
    const a = poseAt(index - 1), b = poseAt(index);
    Object.keys(a).forEach(key => target[key] = mix(a[key], b[key], t));
  }

  // Per-frame cached projection trig constants.
  let cRy = 1, sRy = 0, cRx = 1, sRx = 0, cRz = 1, sRz = 0, projSize = 200, projCx = 0, projCy = 0;
  function prepareProjection(pose = current) {
    const ry = pose.ry + pointer.x * .068 + (1 - intro) * -.10;
    const rx = pose.rx + pointer.y * .048;
    cRy = Math.cos(ry); sRy = Math.sin(ry);
    cRx = Math.cos(rx); sRx = Math.sin(rx);
    cRz = Math.cos(pose.rz); sRz = Math.sin(pose.rz);
    projSize = Math.min(height * pose.size, width * (mobile ? .78 : .33));
    projCx = width * pose.x;
    projCy = height * pose.y;
  }

  function project(x, y, z) {
    const x1 = x * cRy + z * sRy;
    const z1 = z * cRy - x * sRy;
    const y2 = y * cRx - z1 * sRx;
    const z2 = z1 * cRx + y * sRx;
    const x3 = x1 * cRz - y2 * sRz;
    const y3 = y2 * cRz + x1 * sRz;
    const perspective = 5 / (5 - z2);
    return { x: projCx + x3 * projSize * perspective, y: projCy + y3 * projSize * perspective, z: z2 };
  }

  function contourEntry(entry, radius, layer, ridge = 0) {
    const inner = .39 + current.opening * .17;
    const scale = mix(inner, 1, radius);
    const rip = layer === 0 ? entry.rip0 : layer === 1 ? entry.rip1 : entry.rip2;
    const lift = layer === 0 ? entry.lift0 : layer === 1 ? entry.lift1 : entry.lift2;
    const ripple = rip * .022 * Math.sin(radius * Math.PI) * current.depth;
    const off = layer - 1;
    const x = entry.sx * (scale + ripple) * .90 * current.aspectX + off * current.spread * .19;
    const y = entry.sy * (scale + ripple) * 1.03 * current.aspectY + off * current.spread * .15;
    const z = off * current.depth + radius * radius * lift * .055 * current.depth + ridge;
    return project(x, y, z);
  }

  function contourAngle(angle, radius, layer, ridge = 0) {
    return contourEntry(buildEntry(angle), radius, layer, ridge);
  }

  function pathFromLut(lut, radius, layer, ridge = 0) {
    const len = lut.length;
    const pts = new Array(len);
    for (let i = 0; i < len; i++) pts[i] = contourEntry(lut[i], radius, layer, ridge);
    return pts;
  }

  function pathArc(radius, layer, start, end, ridge = 0) {
    const count = mobile ? 30 : 48;
    const pts = new Array(count + 1);
    for (let i = 0; i <= count; i++) pts[i] = contourAngle(mix(start, end, i / count), radius, layer, ridge);
    return pts;
  }

  function trace(points, close = false) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    if (close) ctx.closePath();
  }

  function stroke(points, color, opacity, weight = 1) {
    trace(points);
    ctx.lineWidth = weight;
    ctx.strokeStyle = rgba(color, opacity);
    ctx.stroke();
  }

  function paintPlane(layer) {
    const anySelected = emphasis[0] + emphasis[1] + emphasis[2] > .05;
    const dimOther = anySelected ? mix(1, .56, clamp((emphasis[0] + emphasis[1] + emphasis[2]) - emphasis[layer], 0, 1)) : 1;
    const opacity = current.opacity * (.65 + intro * .35) * (1 + emphasis[layer] * .75) * dimOther;
    const color = tint(layer);
    const outer = pathFromLut(fullLut, 1, layer);
    const inner = pathFromLut(fullLut, 0, layer).reverse();
    // Translucent optical glass body with soft directional sheen.
    trace(outer, true);
    const midIndex = Math.floor(outer.length * .38);
    const skin = ctx.createLinearGradient(outer[0].x, outer[0].y, outer[midIndex].x, outer[midIndex].y);
    skin.addColorStop(0, rgba(color, opacity * .03));
    skin.addColorStop(.52, rgba(color, opacity * .062));
    skin.addColorStop(1, rgba(color, opacity * .115));
    for (let i = 0; i < inner.length; i++) {
      const p = inner[i];
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill('evenodd');

    const count = mobile ? 16 : 24;
    const segLut = thirdLuts[layer];
    for (let line = 0; line <= count; line++) {
      const r = line / count;
      const rim = line === 0 || line === count;
      const paths = pathFromLut(segLut, r, layer);
      stroke(paths, color, opacity * (rim ? .78 : .14 + .24 * Math.pow(Math.sin(r * Math.PI), 2)), rim ? 1.15 : .68);
    }
    stroke(pathFromLut(fullLut, .01, layer), color, opacity * .15, .75);
    stroke(outer, color, opacity * .24, .8);
    // Pointer-reactive specular catchlight glides smoothly along the beveled outer rim.
    const glintShift = pointer.x * .38 - pointer.y * .22;
    stroke(pathArc(.99, layer, Math.PI * .78 + glintShift, Math.PI * 1.72 + glintShift), color, opacity * .18, 4.6);
    stroke(pathArc(.998, layer, Math.PI * 1.04 + glintShift, Math.PI * 1.62 + glintShift, .008), [255, 255, 255], Math.min(1, opacity * .94), 1.8);

    const nodes = [.2, .71, 1.24, 1.78].map(v => contourAngle(v * Math.PI, .58, layer));
    for (const p of nodes) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.85, 0, Math.PI * 2);
      ctx.fillStyle = rgba(color, opacity * .85);
      ctx.fill();
    }
  }

  function paintConnections() {
    const opacity = current.opacity;
    const color = tint(1);
    for (let corner = 0; corner < 4; corner++) {
      const angle = Math.PI * .25 + corner * Math.PI * .5;
      const points = [0, 1, 2].map(layer => contourAngle(angle, .54, layer));
      stroke(points, color, opacity * .20, .8);
      for (const p of [points[0], points[2]]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = rgba([247, 246, 241], opacity);
        ctx.fill();
        ctx.strokeStyle = rgba(color, opacity * .56);
        ctx.lineWidth = .75;
        ctx.stroke();
      }
    }
    // Each slide contains one third of the route. At Whole, endpoints coincide exactly.
    const segments = [];
    const route = t => ({ x: (t - .5) * 1.06, y: Math.cos(t * Math.PI * 2) * .11 });
    for (let layer = 0; layer < 3; layer++) {
      const points = [];
      for (let n = 0; n <= 45; n++) {
        const t = (layer + n / 45) / 3;
        const p = route(t);
        points.push(project(p.x, p.y, (layer - 1) * current.depth));
      }
      const strength = opacity * .90;
      stroke(points, tint(layer), strength * .15, 5.5);
      stroke(points, tint(layer), strength, 1.35);
      for (const p of [points[0], points.at(-1)]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = rgba([247, 246, 241], strength);
        ctx.fill();
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = rgba(tint(layer), strength);
        ctx.stroke();
      }
      segments.push(points);
    }

    if (current.depth > .025) {
      ctx.setLineDash([2, 5]);
      const bridgeBoost = activeLens === 'relationship' ? .55 : .28;
      for (let layer = 0; layer < 2; layer++) {
        stroke([segments[layer].at(-1), segments[layer + 1][0]], tint(1), opacity * Math.min(current.depth, .85) * bridgeBoost, activeLens === 'relationship' ? 1.1 : .75);
      }
      ctx.setLineDash([]);
    }

    // Traveling luminous signal photon along the 3-layer route when triggered.
    if (pulseActive && opacity > .12) {
      const t = clamp(pulse, 0, 1);
      const layer = Math.min(2, Math.floor(t * 3));
      const p = route(t);
      const pt = project(p.x, p.y, (layer - 1) * current.depth);
      const fadeEnv = Math.sin(t * Math.PI);
      // Soft trailing tail
      const tailPts = [];
      for (let k = 0; k <= 10; k++) {
        const tk = clamp(t - k * .014, 0, 1);
        const lk = Math.min(2, Math.floor(tk * 3));
        const pk = route(tk);
        tailPts.push(project(pk.x, pk.y, (lk - 1) * current.depth));
      }
      stroke(tailPts, [182, 125, 45], opacity * fadeEnv * .55, 2.6);
      const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 16);
      glow.addColorStop(0, rgba([255, 250, 240], opacity * fadeEnv * .95));
      glow.addColorStop(.35, rgba([182, 125, 45], opacity * fadeEnv * .55));
      glow.addColorStop(1, rgba([40, 96, 168], 0));
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = rgba([255, 255, 255], opacity * fadeEnv);
      ctx.fill();
    }

    // Expanding subtle champagne halo when planes snap into full alignment.
    if (alignHalo > .01 && opacity > .2) {
      const center = project(0, 0, 0);
      const r = projSize * (.45 + (1 - alignHalo) * .95);
      ctx.beginPath();
      ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = rgba([182, 125, 45], alignHalo * .42 * opacity);
      ctx.lineWidth = 1.6 * alignHalo;
      ctx.stroke();
    }
  }

  function paintLabels() {
    const ends = !mobile && current.spread >= .02 ? [0, 1, 2].map(layer => contourAngle(0, 1, layer)) : null;
    let clearOfPlayground = 1;
    if (ends && playgroundEl) {
      const lowestLabelY = Math.max(...ends.map(p => p.y));
      const pgTop = playgroundEl.getBoundingClientRect().top;
      // Smoothly fade the floating stack labels out before the full-width playground card scrolls beneath them.
      clearOfPlayground = clamp((pgTop - lowestLabelY - 24) / 110);
    }
    if (ends && clearOfPlayground > .01) {
      const reach = Math.max(...ends.map((p, layer) => p.x + 16 + tagWidths[layer]));
      labelsFit = reach - labelLimit < (labelsFit ? -2 : -18);
    } else labelsFit = false;
    layerTags.forEach((tag, layer) => {
      const anySelected = emphasis[0] + emphasis[1] + emphasis[2] > .05;
      const base = anySelected ? (.42 + emphasis[layer] * .58) : .78;
      const alpha = labelsFit ? current.spread * base * clearOfPlayground : 0;
      tag.style.opacity = alpha.toFixed(3);
      if (!alpha) return;
      const p = ends[layer];
      tag.style.transform = `translate(${(p.x + 16).toFixed(1)}px,${p.y.toFixed(1)}px) translateY(-50%)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.4 + emphasis[layer] * 1.1, 0, Math.PI * 2);
      ctx.fillStyle = rgba(tint(layer), alpha);
      ctx.fill();
    });
  }

  function paint() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    prepareProjection(current);
    const ordered = [0, 1, 2].sort((a, b) => contourAngle(0, .5, a).z - contourAngle(0, .5, b).z);
    ordered.forEach(paintPlane);
    paintConnections();
    const fade = ctx.createLinearGradient(0, 0, width * (mobile ? .57 : .48), 0);
    const shielding = current.x < .5 ? .18 : 1;
    fade.addColorStop(0, `rgba(0,0,0,${(.98 * shielding).toFixed(3)})`);
    fade.addColorStop(.62, `rgba(0,0,0,${(.68 * shielding).toFixed(3)})`);
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    if (!mobile || current.y < .58) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    }
    paintLabels();
    const headerFade = ctx.createLinearGradient(0, 0, 0, mobile ? 100 : 140);
    headerFade.addColorStop(0, 'rgba(0,0,0,.88)');
    headerFade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = headerFade;
    ctx.fillRect(0, 0, width, mobile ? 100 : 140);
    ctx.globalCompositeOperation = 'source-over';
    if (!painted) { painted = true; root.classList.add('experience-ready'); }
    // The planes coincide only at Perception. The word they make stays once seen.
    if (!whole && current.depth < .03) {
      whole = true;
      root.classList.add('experience-whole');
      alignHalo = 1;
      pulse = 0;
      pulseActive = true;
      emitSound('align');
      syncLensUI();
    }
  }

  function settle() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0; intro = 1;
    pulseActive = false; alignHalo = 0;
    current = { ...target };
    pointer.x = pointer.y = pointer.tx = pointer.ty = 0;
    if (!document.hidden) paint();
  }

  function tick(time) {
    frame = 0;
    if (!canMove()) { settle(); return; }
    const dt = last ? Math.min(50, time - last) : 16;
    last = time;
    const fraction = 1 - Math.exp(-dt / 100);
    let moving = false;
    Object.keys(current).forEach(key => {
      const delta = target[key] - current[key];
      if (Math.abs(delta) > .00018) { current[key] += delta * fraction; moving = true; }
      else current[key] = target[key];
    });
    emphasis.forEach((value, index) => {
      const goal = selectedLayers.includes(index) ? 1 : 0;
      if (Math.abs(goal - value) > .002) { emphasis[index] += (goal - value) * fraction; moving = true; }
      else emphasis[index] = goal;
    });
    ['x', 'y'].forEach(key => {
      const delta = pointer['t' + key] - pointer[key];
      if (Math.abs(delta) > .001) { pointer[key] += delta * fraction; moving = true; }
      else pointer[key] = pointer['t' + key];
    });
    if (intro < 1) {
      if (introStart === null) introStart = time;
      intro = ease(clamp((time - introStart) / 1350));
      moving ||= intro < 1;
      if (intro >= 1 && !introPulsed) {
        introPulsed = true;
        pulse = 0;
        pulseActive = true;
      }
    }
    if (pulseActive) {
      pulse += dt / 1450;
      if (pulse >= 1) { pulse = 1; pulseActive = false; }
      else moving = true;
    }
    if (alignHalo > .01) {
      alignHalo = Math.max(0, alignHalo - dt / 1050);
      if (alignHalo > .01) moving = true;
    }
    paint();
    if (moving) frame = requestAnimationFrame(tick);
    else last = 0;
  }

  function request() { if (canMove() && !frame) frame = requestAnimationFrame(tick); }

  function resize() {
    width = innerWidth; height = innerHeight; mobile = width < 760;
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildLuts();
    measure();
    readTarget();
    current = { ...target };
    paint();
    request();
  }

  addEventListener('scroll', () => { readTarget(); request(); }, { passive: true });
  addEventListener('resize', resize, { passive: true });
  addEventListener('pointermove', event => {
    if (!fine.matches || !canMove() || event.pointerType === 'touch') return;
    pointer.tx = (event.clientX / width - .5) * 2;
    pointer.ty = (event.clientY / height - .5) * 2;
    request();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.tx = pointer.ty = 0; request(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); else { readTarget(); canMove() ? request() : settle(); } });

  function motion() {
    measure(); readTarget();
    if (canMove()) { current = { ...target }; paint(); request(); }
    else settle();
  }
  reduced.addEventListener?.('change', motion);
  new MutationObserver(records => {
    const paused = root.classList.contains('motion-paused');
    if (records.some(record => (' ' + (record.oldValue || '') + ' ').includes(' motion-paused ') !== paused)) motion();
  }).observe(root, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });

  // Interactive Perspective Lenses at Scene 02 (Detail / Relationship / Whole).
  lensButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.lens;
      activeLens = mode;
      syncLensUI();
      readTarget();
      if (mode === 'whole') {
        emitSound('align');
        triggerPulse(true);
      } else {
        emitSound('tick');
        triggerPulse(false);
      }
      request();
    });
  });

  // Clicking the grok wordmark entry gently replays the alignment shimmer & pulse.
  document.querySelector('.grok-entry dfn')?.addEventListener('click', () => {
    activeLens = 'whole';
    syncLensUI();
    readTarget();
    emitSound('align');
    triggerPulse(true);
  });

  const rows = [...document.querySelectorAll('.index-row')];
  const layers = {
    'service-ai': [0, 1, 2],
    'service-infrastructure': [0],
    'service-networking': [1],
    'service-programming': [2],
    'service-automation': [2],
    'service-operations': [0, 1, 2],
    'service-people': [0, 1, 2],
    'service-cloud': [0, 1, 2]
  };
  const selectLayers = list => { if (!canMove()) return; selectedLayers = list || []; request(); };
  rows.forEach(row => {
    row.addEventListener('pointerenter', event => { if (fine.matches && event.pointerType !== 'touch') selectLayers(layers[row.id]); });
    row.addEventListener('pointerleave', () => { if (!row.contains(document.activeElement)) selectLayers([]); });
    row.addEventListener('focusin', () => selectLayers(layers[row.id]));
    row.addEventListener('focusout', event => { if (!row.contains(event.relatedTarget)) selectLayers([]); });
  });

  window.grokExperience = { refresh: resize, pulse: () => triggerPulse(false), highlight: selectLayers };
  resize();
  document.fonts?.ready.then(() => { measure(); readTarget(); canMove() ? request() : settle(); });
})();
