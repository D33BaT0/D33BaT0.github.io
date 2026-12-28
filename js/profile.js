/* Home and About share the same portrait and highlights. */
(() => {
  "use strict";

  const hero = document.getElementById("hero");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = matchMedia("(hover: hover)");
  const portrait = hero.querySelector("[data-voronoi-xray]");
  const reel = hero.querySelector(".kl-prestige-reel");
  const track = reel.querySelector(".kl-reel-track");
  let playing = !motion.matches;
  let portraitVisible = true, reelVisible = true;

  // Static contour lines extend the horizon of the photo into the margin.
  const lines = hero.querySelector(".profile-waves");
  for (let i = 0; i < 42; i++) {
    const curve = document.createElementNS(lines.namespaceURI, "path");
    const t = i / 41;
    curve.setAttribute("d", `M0 ${242+100*t} C190 ${350-190*t},220 ${60+340*t},410 ${190+112*t}
      S665 ${396-440*t},860 ${128+158*t} Q920 ${121+193*t},960 ${135+174*t}`);
    curve.setAttribute("fill", "none");
    curve.setAttribute("stroke", i === 32 ? "var(--kl-gold)" : "currentColor");
    curve.setAttribute("stroke-width", i === 32 ? 1.3 : .85);
    curve.setAttribute("opacity", i === 32 ? .6 : .28);
    lines.appendChild(curve);
  }

  // One accessible set of links. The visual copy closes the loop at the seam.
  const viewport = reel.querySelector(".kl-reel-viewport");
  const lane = document.createElement("div");
  lane.className = "kl-reel-lane";
  viewport.appendChild(lane);
  lane.appendChild(track);
  function mirrorLabels() {
    const copy = track.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("a").forEach(a => a.tabIndex = -1);
    copy.querySelectorAll("[data-i18n]").forEach(el => el.removeAttribute("data-i18n"));
    lane.replaceChildren(track, copy);
  }
  mirrorLabels();
  window.addEventListener("kl-lang-change", mirrorLabels);

  // Animate the transform on the compositor; remeasure after fonts or language change.
  const speed = 32; // CSS pixels per second
  let slide, span = 0, swipe, resumeTimer;
  function position() {
    return slide ? (slide.currentTime * speed / 1000) % span : 0;
  }
  function seek(offset) {
    if (slide) slide.currentTime = ((offset % span + span) % span) * 1000 / speed;
  }
  function syncReel() {
    if (!slide) return;
    const hover = canHover.matches && viewport.matches(":hover");
    const keyboardFocus = viewport.querySelector(":focus-visible");
    if (playing && reelVisible && !document.hidden && !swipe && !resumeTimer && !hover && !keyboardFocus) {
      slide.play();
    } else slide.pause();
  }
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (!width || width === span) return;
    const progress = span ? position() / span : 0;
    if (slide) slide.cancel();
    span = width;
    slide = lane.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }],
      { duration: 1000 * span / speed, iterations: Infinity }
    );
    seek(progress * span);
    syncReel();
  }).observe(track);

  function holdReel() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { resumeTimer = null; syncReel(); }, 1400);
    syncReel();
  }
  // Let the leading result be read in full before it begins to move.
  if (playing) holdReel();
  reel.querySelector("[data-auto]").addEventListener("click", () => setPlayback(!playing));
  viewport.addEventListener("pointerenter", syncReel);
  viewport.addEventListener("pointerleave", syncReel);
  viewport.addEventListener("focusout", () => queueMicrotask(syncReel));
  viewport.addEventListener("focusin", event => {
    if (!event.target.matches(":focus-visible")) return;
    syncReel();
    const box = event.target.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    if (box.left < bounds.left || box.right > bounds.right) seek(event.target.offsetLeft);
  });
  viewport.addEventListener("dragstart", event => event.preventDefault());
  viewport.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    swipe = { id: event.pointerId, x: event.clientX, start: position(), moved: false };
    syncReel();
  });
  viewport.addEventListener("pointermove", event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = swipe.x - event.clientX;
    if (!swipe.moved && Math.abs(dx) < 5) return;
    if (!swipe.moved) viewport.setPointerCapture(swipe.id);
    swipe.moved = true;
    seek(swipe.start + dx);
  });
  function endSwipe(event) {
    if (!swipe || event.pointerId !== swipe.id) return;
    const moved = swipe.moved;
    swipe = null;
    if (moved) holdReel();
    else syncReel();
  }
  window.addEventListener("pointerup", endSwipe);
  window.addEventListener("pointercancel", endSwipe);
  viewport.addEventListener("wheel", event => {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    seek(position() + event.deltaX);
    holdReel();
  }, { passive: false });

  // Construct a truncated octahedron from the permutations of (0, ±1, ±2).
  // Each face is selected by its supporting plane and ordered in that plane.
  const vertices = [], faces = [], edges = [];
  const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const signs = [-1, 1];
  for (const a of signs) for (const b of signs) {
    for (let i = 0; i < 3; i++) {
      const v = [0,0,0];
      v[i] = a;
      v[(i+1)%3] = 2*b;
      vertices.push(v.slice());
      v[(i+1)%3] = 0;
      v[(i+2)%3] = 2*b;
      vertices.push(v);
    }
  }
  function face(normal, distance) {
    const ids = [...vertices.keys()].filter(i => dot(normal, vertices[i]) === distance);
    const u = cross(normal, vertices[ids[0]]);
    const v = cross(normal, u).map(x => x/Math.hypot(...normal));
    const angle = i => Math.atan2(dot(v,vertices[i]), dot(u,vertices[i]));
    ids.sort((i,j) => angle(i) - angle(j));
    faces.push({ ids, normal: normal.map(x => x/Math.hypot(...normal)) });
    ids.forEach((a,i) => {
      const b = ids[(i+1) % ids.length];
      if (a < b) edges.push([a,b]);
    });
  }
  for (const s of signs) {
    face([s,0,0], 2);
    face([0,s,0], 2);
    face([0,0,s], 2);
    for (const y of signs) for (const z of signs) face([s,y,z], 3);
  }

  const canvas = document.getElementById("hero-crystal");
  const ctx = canvas.getContext("2d");
  let yaw = .49, pitch = -.29, leanX = 0, leanY = 0;
  let turn = 0, lift = 0, velocity = 0;
  let dragging, moved = false, focused = false, blend = 0;
  let previous = 0, frame = 0, clock = 0;

  let ink, gold;
  function readPalette() {
    const theme = getComputedStyle(document.body);
    ink = theme.getPropertyValue("--kl-accent").trim();
    gold = theme.getPropertyValue("--kl-gold").trim();
    requestDraw();
  }
  readPalette();
  function draw() {
    if (!ctx) return;
    const scale = canvas.width / 420;
    ctx.setTransform(scale,0,0,scale,210*scale,210*scale);
    ctx.clearRect(-210,-210,420,420);
    const cx = Math.cos(pitch + leanY), sx = Math.sin(pitch + leanY);
    const cy = Math.cos(yaw + leanX), sy = Math.sin(yaw + leanX);
    function rotate([x,y,z]) {
      const a = x*cy + z*sy, b = z*cy - x*sy;
      return [a, y*cx - b*sx, y*sx + b*cx];
    }
    const points = vertices.map(v => {
      const [x,y,z] = rotate(v);
      const s = (82 + 3*blend) / (1 - z*.047);
      return [x*s, y*s, z];
    });
    function line(x,y,X,Y,color,alpha,width) {
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(X,Y);
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function circle(x,y,r,color,alpha,fill) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,2*Math.PI);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.lineWidth = .95;
      if (fill) ctx.fill(); else ctx.stroke();
    }

    circle(0,0,192,ink,.32);
    ctx.setLineDash([2,5]);
    circle(0,0,161,ink,.42);
    ctx.setLineDash([]);
    for (let i=0; i<120; i++) {
      const a = i*Math.PI/60, x = Math.cos(a), y = Math.sin(a);
      const major = i%10 === 0;
      const r = major ? 201 : 196;
      line(192*x,192*y,r*x,r*y,major ? gold : ink,major ? .82 : .38, major ? 1.25 : .7);
    }
    // Back facets are seen through the front ones. The ink stays off the photo.
    const facets = faces.map(f => ({ids:f.ids, normal:rotate(f.normal)}));
    facets.sort((a,b) => a.normal[2] - b.normal[2]);
    for (const {ids,normal} of facets) {
      const [nx,ny,nz] = normal;
      ctx.beginPath();
      for (const i of ids) ctx.lineTo(points[i][0],points[i][1]);
      ctx.closePath();
      const light = (1 + dot(normal,[-.48,-.72,.5])) / 2;
      const tone = Math.round(26 + light*48);
      const facet = ctx.createLinearGradient(-160*nx,-160*ny,160*nx,160*ny);
      facet.addColorStop(0, `hsl(${232-14*light} 60% ${tone-16}%)`);
      facet.addColorStop(.72, `hsl(${217-16*light} 53% ${tone+11}%)`);
      facet.addColorStop(1, `hsl(${194-15*light} 57% ${tone+27}%)`);
      ctx.globalAlpha = (.095 + .13*Math.abs(ny)) + blend * (.22 + .33*Math.max(nz,0));
      ctx.fillStyle = facet;
      ctx.fill();
      if (nz > .15 && ids.length === 4) {
        ctx.save();
        ctx.clip();
        for (let j = -240; j <= 240; j += 5) {
          line(-190,j-128,190,j+128,ink,.16*nz,1);
        }
        ctx.restore();
      }
    }
    for (const [i,j] of edges) {
      const a = points[i], b = points[j];
      const depth = (a[2]+b[2])*.11 + .5;
      line(a[0],a[1],b[0],b[1],ink,.2+depth*.74,.65+depth*.75);
    }
    points.forEach(([x,y,z],i) => {
      const highlighted = i%5 === 0;
      const depth = (z + 2.24) / 4.48;
      circle(x,y,1.5 + depth*1.6,highlighted ? gold : ink,.45+.55*depth,true);
      if (highlighted) circle(x,y,5.4,gold,.56);
    });
    const pos = clock*.155 - .83;
    circle(192*Math.cos(pos),192*Math.sin(pos),4.4,gold,1,true);
    circle(-192*Math.cos(pos),-192*Math.sin(pos),3.5,ink,1,true);
    ctx.globalAlpha = 1;
  }

  function requestDraw() {
    if (!frame && portraitVisible && !document.hidden) frame = requestAnimationFrame(animate);
  }
  function animate(now) {
    frame = 0;
    // Keep input at display rate. Idle rotation needs at most 30 frames per second.
    const settling = Math.abs(velocity)+Math.abs(turn-leanX)+Math.abs(lift-leanY)+Math.abs(Number(focused)-blend);
    if (playing && !dragging && settling < .001 && now - previous < 32) {
      requestDraw();
      return;
    }
    const dt = previous ? Math.min(.05,(now - previous)/1000) : 1/60;
    previous = now;
    const ease = motion.matches ? 1 : 1 - Math.exp(-10*dt);
    const auto = playing && !dragging;
    if (auto) {
      clock += dt;
      yaw += dt * (.084 + .11*blend);
    }
    if (!dragging) {
      yaw += velocity * dt;
      velocity *= Math.exp(-5*dt);
    }
    leanX += (turn-leanX)*ease;
    leanY += (lift-leanY)*ease;
    blend += (Number(focused)-blend)*ease;
    draw();
    if (auto || settling > .001) requestDraw();
    else previous = 0;
  }

  function setPlayback(on) {
    playing = on;
    if (!playing) {
      clearTimeout(resumeTimer);
      resumeTimer = null;
    }
    hero.classList.toggle("is-paused", !playing);
    if (!playing) velocity = 0;
    syncReel();
    requestDraw();
  }
  motion.addEventListener("change", () => {
    turn = lift = 0;
    setPlayback(!motion.matches);
  });
  function syncVisibility() {
    previous = 0;
    syncReel();
    if (!portraitVisible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else requestDraw();
  }
  // On a narrow screen the photo may be far above the visible highlights.
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === canvas) portraitVisible = entry.isIntersecting;
      if (entry.target === reel) reelVisible = entry.isIntersecting;
    }
    syncVisibility();
  });
  visibility.observe(canvas);
  visibility.observe(reel);
  document.addEventListener("visibilitychange", syncVisibility);
  new MutationObserver(readPalette).observe(document.body, {attributes:true, attributeFilter:["data-current-color-scheme"]});
  new ResizeObserver(([entry]) => {
    const size = Math.round(entry.contentRect.width * Math.min(devicePixelRatio,2));
    if (size > 0 && canvas.width !== size) canvas.width = canvas.height = size;
    requestDraw();
  }).observe(canvas);
  setPlayback(playing);

  portrait.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    moved = false;
    velocity = 0;
    dragging = {x:e.clientX, y:e.clientY, time:e.timeStamp, id:e.pointerId};
    portrait.setPointerCapture(e.pointerId);
  });
  portrait.addEventListener("pointermove", e => {
    if (!dragging) {
      if (motion.matches || e.pointerType !== "mouse") return;
      const r = portrait.getBoundingClientRect();
      turn = ((e.clientX - r.left)/r.width - .5)*.55;
      lift = ((e.clientY - r.top)/r.height - .5)*.45;
    } else if (dragging.id === e.pointerId) {
      const dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
      if (!moved && Math.hypot(dx,dy) < 5) return;
      moved = true;
      portrait.classList.add("is-dragging");
      const delta = dx * .012;
      yaw += delta;
      pitch = Math.max(-1.35, Math.min(1.35, pitch - dy*.01));
      velocity = motion.matches ? 0 : Math.max(-4, Math.min(4, delta * 1000 / Math.max(8, e.timeStamp-dragging.time)));
      dragging = {x:e.clientX, y:e.clientY, time:e.timeStamp, id:e.pointerId};
    }
    requestDraw();
  });
  portrait.addEventListener("lostpointercapture", e => {
    if (!dragging || e.pointerId !== dragging.id) return;
    if (e.timeStamp - dragging.time > 80) velocity = 0;
    dragging = null;
    portrait.classList.remove("is-dragging");
    requestDraw();
  });
  portrait.addEventListener("pointerleave", () => {
    turn = lift = 0;
    requestDraw();
  });
  portrait.addEventListener("click", e => {
    if (moved && e.detail) return;
    focused = !focused;
    portrait.setAttribute("aria-pressed", String(focused));
    if (!motion.matches) velocity = focused ? 2 : -1.4;
    requestDraw();
  });
  portrait.addEventListener("keydown", e => {
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "ArrowLeft") yaw -= .18;
    if (e.key === "ArrowRight") yaw += .18;
    if (e.key === "ArrowUp") pitch -= .18;
    if (e.key === "ArrowDown") pitch += .18;
    requestDraw();
  });
})();
