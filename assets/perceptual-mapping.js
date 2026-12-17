/* Topic 4 – Perceptual and preference mapping: interactive elements */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$, fmt, pct, signed, chart, el, text, bindRange, bindSeg, presetGroup, initTerms } = MA;
  const D = window.KAFFEBUA_POSITIONING;
  const NP = D.places.length, NA = D.attrs.length;
  const SHORT = D.short;
  const ALAB = { coffee_quality: "Coffee quality", low_price: "Low prices", speed: "Fast service", place_to_work: "Place to sit and work", food: "Food", sustainability: "Sustainability", atmosphere: "Cosy atmosphere", app_ordering: "App ordering" };
  const ASHORT = { coffee_quality: "Quality", low_price: "Low prices", speed: "Speed", place_to_work: "Work space", food: "Food", sustainability: "Sustainab.", atmosphere: "Atmosphere", app_ordering: "App" };
  const SEGS = D.segs;
  const SCOL = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)"];
  const SHARE = [0.29, 0.22, 0.31, 0.18];            // Topic 3 segment sizes of all members (115/87/124/74 of 400)
  const sw = (k) => `<span class="sw s${k + 1}" aria-hidden="true"></span>`;
  const M = D.means;                                   // places x attributes
  const col = (j) => M.map((r) => r[j]);
  const the = (i) => (i === 0 ? "Kaffebua" : "the " + SHORT[i].toLowerCase());
  const cap = (t) => t[0].toUpperCase() + t.slice(1);

  /* ================= PCA on the standardized place means (correlation matrix) ================= */
  const mu = [...Array(NA).keys()].map((j) => col(j).reduce((a, b) => a + b, 0) / NP);
  const sd = [...Array(NA).keys()].map((j) => Math.sqrt(col(j).reduce((a, v) => a + (v - mu[j]) ** 2, 0) / (NP - 1)));
  const Z = M.map((r) => r.map((v, j) => (v - mu[j]) / sd[j]));
  const R = [...Array(NA).keys()].map((a) => [...Array(NA).keys()].map((b) => Z.reduce((t, r) => t + r[a] * r[b], 0) / (NP - 1)));
  function jacobi(A) {                                  // eigen-decomposition of a symmetric matrix
    const n = A.length, a = A.map((r) => r.slice()), V = a.map((_, i) => a.map((_, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
      }
    }
    const ev = a.map((r, i) => r[i]), o = ev.map((_, i) => i).sort((i, j) => ev[j] - ev[i]);
    return { ev: o.map((i) => Math.max(ev[i], 0)), V: V.map((r) => o.map((i) => r[i])) };
  }
  const E = jacobi(R);
  const ev = E.ev, V = E.V, tot = ev.reduce((a, b) => a + b, 0), VAR = ev.map((e) => e / tot);
  // orientation as on the slides: Dim I positive = coffee quality, Dim II positive = fast service
  [[0, D.attrs.indexOf("coffee_quality")], [1, D.attrs.indexOf("speed")]].forEach(([k, a]) => { if (V[a][k] < 0) V.forEach((r) => (r[k] = -r[k])); });
  const LOAD = V.map((r) => r.map((v, k) => v * Math.sqrt(ev[k])));                       // attribute x dimension
  const project = (z) => [0, 1].map((k) => z.reduce((t, v, j) => t + v * V[j][k], 0) / Math.sqrt(ev[k]));
  const S = Z.map(project);                                                               // place scores on Dim I, II
  const alen = (j) => Math.hypot(LOAD[j][0], LOAD[j][1]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const CUM2 = Math.floor((VAR[0] + VAR[1]) * 100) / 100;   // 80.5% → “80%” as on the slides

  /* preference vectors: regress each segment's mean likelihood to visit on the two map coordinates */
  function solve3(A, b) {
    const n = b.length, Mx = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(Mx[r][c]) > Math.abs(Mx[p][c])) p = r;
      [Mx[c], Mx[p]] = [Mx[p], Mx[c]];
      for (let r = c + 1; r < n; r++) { const f = Mx[r][c] / Mx[c][c]; for (let k = c; k <= n; k++) Mx[r][k] -= f * Mx[c][k]; }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = Mx[r][n]; for (let k = r + 1; k < n; k++) s -= Mx[r][k] * x[k]; x[r] = s / Mx[r][r]; }
    return x;
  }
  const X3 = S.map((s) => [1, s[0], s[1]]);
  const XtX = [0, 1, 2].map((a) => [0, 1, 2].map((b) => X3.reduce((t, r) => t + r[a] * r[b], 0)));
  const BV = D.segPref.map((y) => solve3(XtX, [0, 1, 2].map((a) => X3.reduce((t, r, i) => t + r[a] * y[i], 0))));
  const predPref = (s, p) => BV[s][0] + BV[s][1] * p[0] + BV[s][2] * p[1];
  const R2 = D.segPref.map((y, s) => { const m = y.reduce((a, b) => a + b, 0) / NP; return 1 - y.reduce((t, v, i) => t + (v - predPref(s, S[i])) ** 2, 0) / y.reduce((t, v) => t + (v - m) ** 2, 0); });

  /* ================= shared map renderer (equal scales on both axes) ================= */
  function mapChart(box, o) {
    box.innerHTML = "";
    const W = Math.max(300, box.clientWidth || 640), small = W < 520, lec = MA.lecture && MA.lecture.on;
    const fs = (small ? 10.5 : 12.5) * (lec ? 1.25 : 1), fl = fs * 1.06;
    const pad = small ? { l: 50, r: 66, t: 30, b: 34 } : { l: 92, r: 104, t: 26, b: 40 };
    if (lec) { pad.l *= 1.2; pad.r *= 1.25; pad.b *= 1.15; }
    const xr = [-2.25, 2.15], yr = [-2.0, 1.45];
    const unit = (W - pad.l - pad.r) / (xr[1] - xr[0]);
    const H = Math.round(pad.t + pad.b + unit * (yr[1] - yr[0]));
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart pm", role: "img", "aria-label": o.aria }, box);
    svg.style.setProperty("--fs", fs + "px"); svg.style.setProperty("--fl", fl + "px");
    const x = (v) => pad.l + (v - xr[0]) * unit, y = (v) => pad.t + (yr[1] - v) * unit;
    const g = el("g", {}, svg), labels = [];
    el("line", { x1: 0, x2: W, y1: y(0), y2: y(0), class: "pm-axis" }, g);
    el("line", { x1: x(0), x2: x(0), y1: 0, y2: H - pad.b + 8, class: "pm-axis" }, g);
    text(svg, W / 2, H - 6, `Dimension I (${pct(VAR[0], 0)}) · premium →`, { "text-anchor": "middle", class: "label" });
    text(svg, 4, fl, `↑ Dimension II (${pct(VAR[1], 0)}) · take-away`, { "text-anchor": "start", class: "label" });
    const arrow = (x1, y1, x2, y2, stroke, w, extra = {}) => {
      const L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = 7 + w * 1.6, hw = 3.5 + w;
      el("line", Object.assign({ x1, y1, x2: x2 - ux * hl * 0.8, y2: y2 - uy * hl * 0.8, stroke, "stroke-width": w, "stroke-linecap": "round" }, extra), g);
      el("path", { d: `M${x2},${y2}L${x2 - ux * hl - uy * hw},${y2 - uy * hl + ux * hw}L${x2 - ux * hl + uy * hw},${y2 - uy * hl - ux * hw}Z`, fill: stroke, opacity: extra.opacity || 1 }, g);
    };
    const lab = (str, px, py, anchor, cls, prio = 1) => labels.push({ str, px, py, anchor, cls, prio });
    // attribute arrows (2 × loading, as on the slides)
    if (o.attrs) D.attrs.forEach((a, j) => {
      const on = o.proj === j, muted = o.attrMuted || (o.proj != null && !on);
      const tx = 2 * LOAD[j][0], ty = 2 * LOAD[j][1];
      arrow(x(0), y(0), x(tx), y(ty), muted ? "var(--pm-muted)" : "var(--accent)", on ? 2.6 : 1.6);
      const ang = Math.atan2(ty, tx), dx = Math.cos(ang) * 8, dy = -Math.sin(ang) * 8;
      lab(small ? ASHORT[a] : ALAB[a], x(tx) + dx, y(ty) + dy + fs * 0.35, Math.abs(Math.cos(ang)) < 0.35 ? "middle" : tx > 0 ? "start" : "end", on ? "pm-attr on" : muted ? "pm-attr muted" : "pm-attr", on ? 3 : 1);
    });
    // a projection axis (attribute or segment direction) with perpendiculars from every place
    if (o.dir) {
      const d = o.dir, n = Math.hypot(d[0], d[1]), u = [d[0] / n, d[1] / n];
      el("line", { x1: x(-2.3 * u[0]), y1: y(-2.3 * u[1]), x2: x(2.3 * u[0]), y2: y(2.3 * u[1]), stroke: o.dirColor, "stroke-width": 1.2, "stroke-dasharray": "5 4" }, g);
      S.forEach((p) => {
        const t = p[0] * u[0] + p[1] * u[1];
        el("line", { x1: x(p[0]), y1: y(p[1]), x2: x(t * u[0]), y2: y(t * u[1]), stroke: "var(--hl)", "stroke-width": 1.8 }, g);
        el("circle", { cx: x(t * u[0]), cy: y(t * u[1]), r: 3, fill: "var(--hl)" }, g);
      });
    }
    // segment preference vectors, all drawn at the same length
    if (o.segs) BV.forEach((b, s) => {
      const n = Math.hypot(b[1], b[2]), u = [b[1] / n * 2.05, b[2] / n * 2.05], dim = o.seg != null && o.seg !== s;
      arrow(x(0), y(0), x(u[0]), y(u[1]), SCOL[s], dim ? 2 : 3.4, { opacity: dim ? 0.35 : 1 });
      const ang = Math.atan2(u[1], u[0]);
      lab(SEGS[s], x(u[0]) + Math.cos(ang) * 8, y(u[1]) - Math.sin(ang) * 8 + fs * 0.35, Math.abs(Math.cos(ang)) < 0.35 ? "middle" : u[0] > 0 ? "start" : "end", "pm-seg s" + (s + 1) + (dim ? " dim" : ""), dim ? 1 : 3);
    });
    // places
    S.forEach((p, i) => {
      const kb = i === 0, moved = kb && o.kbNew && dist(o.kbNew, S[0]) > 0.03;
      if (kb && o.kbNew && !moved) return;            // unchanged: draw Kaffebua once, below
      el("circle", { cx: x(p[0]), cy: y(p[1]), r: kb ? 7 : 5.5, fill: moved ? "#fff" : kb ? "var(--espresso)" : o.fadePlaces ? "var(--pm-muted)" : "var(--ink)", stroke: moved ? "var(--espresso)" : "#fff", "stroke-width": moved ? 2 : 1.6, "stroke-dasharray": moved ? "3 2" : "" }, g);
      // the chain sits just left of Kaffebua: label above its point; on phones the petrol station label goes below
      const above = i === 2, below = small && i === 4;
      lab(moved ? "Kaffebua today" : SHORT[i], x(p[0]) + (above || below ? 0 : 9), y(p[1]) + (above ? -10 : below ? fs + 6 : fs * 0.35), above || below ? "middle" : "start", kb ? (moved ? "pm-place muted" : "pm-place kb") : "pm-place", kb ? 4 : 2);
    });
    if (o.kbNew) {
      const q = o.kbNew;
      if (dist(q, S[0]) > 0.03) arrow(x(S[0][0]), y(S[0][1]), x(q[0]), y(q[1]), "var(--espresso)", 2.2, { "stroke-dasharray": "5 4" });
      el("circle", { cx: x(q[0]), cy: y(q[1]), r: 8, fill: "var(--espresso)", stroke: "#fff", "stroke-width": 2 }, g);
      lab("Kaffebua", x(q[0]) + 10, y(q[1]) + fs * 0.35, "start", "pm-place kb", 5);
    }
    placeLabels(labels, W, H, fs);
    labels.forEach((l) => text(g, l.px, l.py, l.str, { "text-anchor": l.anchor, class: "pm-lab " + l.cls }));
    return { svg, x, y };
  }
  /** nudges overlapping labels apart (vertically), keeps them inside the chart */
  function placeLabels(L, W, H, fs) {
    const box = (l) => {
      const w = l.str.length * fs * (l.cls.includes("kb") || l.cls.includes("pm-seg") ? 0.6 : 0.55);
      const x0 = l.anchor === "start" ? l.px : l.anchor === "end" ? l.px - w : l.px - w / 2;
      return { x0, x1: x0 + w, y0: l.py - fs * 0.95, y1: l.py + fs * 0.32 };
    };
    for (let it = 0; it < 60; it++) {
      let moved = false;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = box(L[i]), b = box(L[j]);
        if (a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0) continue;
        const ov = Math.min(a.y1 - b.y0, b.y1 - a.y0) + 1, up = L[i].py < L[j].py ? -1 : 1;
        const wi = L[i].prio > L[j].prio ? 0.2 : L[i].prio < L[j].prio ? 0.8 : 0.5;
        L[i].py += up * ov * wi; L[j].py -= up * ov * (1 - wi); moved = true;
      }
      if (!moved) break;
    }
    L.forEach((l) => {
      const b = box(l);
      if (b.x0 < 2) l.px += 2 - b.x0;
      if (b.x1 > W - 2) l.px -= b.x1 - (W - 2);
      l.py = Math.min(Math.max(l.py, fs + 2), H - 4);
    });
  }
  const placesAria = () => "Places on the map (Dimension I, Dimension II): " + SHORT.map((n, i) => `${n} (${fmt(S[i][0], 2)}, ${fmt(S[i][1], 2)})`).join(", ") + ".";
  /** redraws a chart when its container changes width (window resize, lecture view) */
  const onResize = (f, box) => {
    let w = box.clientWidth;
    new ResizeObserver(() => { const nw = box.clientWidth; if (nw && Math.abs(nw - w) > 30) { w = nw; clearTimeout(f.t); f.t = setTimeout(f, 120); } }).observe(box);
  };

  /* ================= perception table ================= */
  $("#percTable").innerHTML = `<thead><tr><th>Attribute (1–7)</th>${SHORT.map((n, i) => `<th class="num${i === 0 ? " kbcol" : ""}">${n}</th>`).join("")}</tr></thead><tbody>` +
    D.attrs.map((a, j) => `<tr><td>${ALAB[a]}</td>${M.map((r, i) => `<td class="num${r[j] >= 5.5 ? " p-hi" : r[j] <= 2.5 ? " p-lo" : ""}${i === 0 ? " kbcol" : ""}">${fmt(r[j], 1)}</td>`).join("")}</tr>`).join("") + "</tbody>";

  /* ================= any two attributes: 2 × 2 map ================= */
  const opts = D.attrs.map((a, j) => `<option value="${j}">${ALAB[a]}</option>`).join("");
  $("#tX").innerHTML = opts; $("#tY").innerHTML = opts;
  $("#tX").value = D.attrs.indexOf("low_price"); $("#tY").value = D.attrs.indexOf("coffee_quality");
  const corr = (a, b) => { const x = col(a), y = col(b); return x.reduce((t, v, i) => t + (v - mu[a]) * (y[i] - mu[b]), 0) / ((NP - 1) * sd[a] * sd[b]); };
  function draw2x2() {
    const a = +$("#tX").value, b = +$("#tY").value;
    const c = chart($("#tChart"), { width: 520, height: 420, x: [1, 7], y: [1, 7], xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: [1, 2, 3, 4, 5, 6, 7],
      xLabel: ALAB[D.attrs[a]] + " (1–7)", yLabel: ALAB[D.attrs[b]] + " (1–7)",
      aria: `Two-attribute map: ${ALAB[D.attrs[a]]} by ${ALAB[D.attrs[b]]}. ` + SHORT.map((n, i) => `${n} ${fmt(M[i][a], 1)} and ${fmt(M[i][b], 1)}`).join("; ") + "." });
    el("line", { x1: c.x(mu[a]), x2: c.x(mu[a]), y1: c.y(1), y2: c.y(7), stroke: "var(--ink-3)", "stroke-dasharray": "4 4", opacity: 0.5 }, c.g);
    el("line", { x1: c.x(1), x2: c.x(7), y1: c.y(mu[b]), y2: c.y(mu[b]), stroke: "var(--ink-3)", "stroke-dasharray": "4 4", opacity: 0.5 }, c.g);
    const fs = 12 * c.sc, L = [];
    M.forEach((r, i) => {
      el("circle", { cx: c.x(r[a]), cy: c.y(r[b]), r: (i ? 6 : 8) * Math.min(c.sc, 1.3), fill: i ? "var(--ink)" : "var(--espresso)", stroke: "#fff", "stroke-width": 2 }, c.g);
      L.push({ str: SHORT[i], px: c.x(r[a]) + 10 * c.sc, py: c.y(r[b]) + 4 * c.sc, anchor: "start", cls: i ? "pm-place" : "pm-place kb", prio: i ? 1 : 2 });
    });
    L.forEach((l) => { if (l.px + l.str.length * fs * 0.56 > c.W - c.m.r) { l.anchor = "end"; l.px -= 20 * c.sc; } });
    placeLabels(L, c.W, c.H, fs);
    L.forEach((l) => text(c.g, l.px, l.py, l.str, { "text-anchor": l.anchor, class: "pm-lab " + l.cls, style: `font-size:${fs}px` }));
    // message: correlation, and who looks alike here vs. on all eight attributes
    const r = a === b ? 1 : corr(a, b);
    $("#tR").textContent = a === b ? "1" : fmt(r, 2);
    let best = [1, 2, Infinity];
    for (let i = 0; i < NP; i++) for (let k = i + 1; k < NP; k++) { const d = Math.hypot(M[i][a] - M[k][a], M[i][b] - M[k][b]); if (d < best[2]) best = [i, k, d]; }
    const full = (i, k) => Math.sqrt(D.attrs.reduce((t, _, j) => t + (M[i][j] - M[k][j]) ** 2, 0));
    const others = [...Array(NP).keys()].filter((k) => k !== best[0]);
    const nn = others.reduce((m, k) => (full(best[0], k) < full(best[0], m) ? k : m), others[0]);
    const big = D.attrs.map((_, j) => [j, Math.abs(M[best[0]][j] - M[best[1]][j])]).sort((p, q) => q[1] - p[1])[0];
    const msg = $("#tMsg");
    if (a === b) { msg.className = "msg warn"; msg.innerHTML = "Pick two <b>different</b> attributes."; return; }
    msg.className = "msg";
    msg.innerHTML = `<b>${cap(the(best[0]))} and ${the(best[1])}</b> look most alike on this map` +
      (big[1] >= 1 ? ` – but differ by ${fmt(big[1], 1)} points on ${ALAB[D.attrs[big[0]]].toLowerCase()}.` : ".") +
      (Math.abs(r) >= 0.7 ? ` The two attributes are strongly ${r > 0 ? "" : "negatively "}correlated (${fmt(r, 2)}): the axes are not independent and largely show the same thing.` : Math.abs(r) < 0.3 ? ` The two attributes are nearly uncorrelated (${fmt(r, 2)}) – this pair adds different information.` : "") +
      (nn !== best[1] ? ` On all eight attributes, ${the(best[0])} is closest to ${the(nn)}.` : "");
  }
  $("#tX").addEventListener("change", draw2x2); $("#tY").addEventListener("change", draw2x2);
  draw2x2();

  /* ================= perceptual map with projections ================= */
  $("#pmAttr").innerHTML = `<button class="btn small" data-a="-1">No projection</button>` + D.attrs.map((a, j) => `<button class="btn ghost small" data-a="${j}">${ALAB[a]}</button>`).join("");
  const pmBtns = $$("#pmAttr button");
  presetGroup(pmBtns);
  let pmA = -1;
  const getShow = bindSeg("pmShow", () => drawPm());
  pmBtns.forEach((b) => b.addEventListener("click", () => { pmA = +b.dataset.a; if (pmA >= 0 && getShow() === "places") $$("#pmShow button")[1].click(); else drawPm(); }));
  function rankTable(order, dataVals, dataFmt, head) {
    const byData = [...Array(NP).keys()].sort((i, k) => dataVals[k] - dataVals[i]);
    return `<thead><tr><th class="num">Rank</th><th>${head[0]}</th><th>${head[1]}</th></tr></thead><tbody>` +
      order.map((i, r) => `<tr><td class="num">${r + 1}</td><td class="${i === byData[r] ? "" : "miss"}${i === 0 ? " kb" : ""}">${SHORT[i]}</td><td${byData[r] === 0 ? ' class="kb"' : ""}>${SHORT[byData[r]]} <span class="muted">(${dataFmt(dataVals[byData[r]])})</span></td></tr>`).join("") + "</tbody>";
  }
  function drawPm() {
    const show = getShow(), j = pmA;
    if (show === "places" && j >= 0) { pmA = -1; pmBtns[0].click(); return; }
    const dir = j >= 0 ? LOAD[j].slice(0, 2) : null;
    mapChart($("#pmChart"), { attrs: show === "all", proj: j >= 0 ? j : null, dir, dirColor: "var(--accent)",
      aria: placesAria() + (show === "all" ? " Attribute arrows: " + D.attrs.map((a, k) => `${ALAB[a]} (${fmt(LOAD[k][0], 2)}, ${fmt(LOAD[k][1], 2)})`).join(", ") + "." : "") });
    const m = $("#pmMsg"), tb = $("#pmTable");
    if (j < 0) {
      tb.innerHTML = "";
      m.className = "msg";
      m.innerHTML = show === "places"
        ? `<b>Who competes with whom?</b> Kaffebua’s nearest neighbour is the chain (${fmt(dist(S[0], S[2]), 2)}); kiosk and petrol station form a group (${fmt(dist(S[4], S[6]), 2)}); the roaster stands apart. Now show the attributes: what separates the groups?`
        : `<b>Two dimensions keep ${pct(CUM2, 0)}</b> of the information in the 56 averages. Quality, sustainability and atmosphere point the same way (correlated); low prices points the opposite way. Pick an attribute to rank the places on it.`;
      return;
    }
    const L = alen(j);
    const order = [...Array(NP).keys()].sort((i, k) => (S[k][0] * dir[0] + S[k][1] * dir[1]) - (S[i][0] * dir[0] + S[i][1] * dir[1]));
    const vals = col(j);
    tb.innerHTML = rankTable(order, vals, (v) => fmt(v, 2), ["From the map", "From the data"]);
    const byData = [...Array(NP).keys()].sort((i, k) => vals[k] - vals[i]);
    const wrong = order.filter((i, r) => i !== byData[r]).length;
    m.className = "msg " + (wrong ? "warn" : "good");
    m.innerHTML = `<b>${ALAB[D.attrs[j]]}:</b> arrow length ${fmt(L, 2)}. ` + (wrong
      ? `The map ranking differs from the data in ${wrong} places (marked). ${L < 0.85 ? `Part of this attribute lies in the third dimension (loading ${fmt(LOAD[j][2], 2)}) – check the data before you rely on the map.` : "Small differences between places that are close on the arrow are normal."}`
      : `The map ranking matches the data exactly${L > 0.9 ? " – a long arrow: the map shows this attribute almost perfectly" : ""}.`) +
      (j === D.attrs.indexOf("low_price") ? " Far out in the opposite direction means the opposite: the roaster is seen as expensive." : "");
  }
  onResize(drawPm, $("#pmChart"));
  drawPm();

  /* ================= loadings table ================= */
  const roman = ["I", "II", "III"];
  $("#loadTable").innerHTML = `<thead><tr><th>Attribute</th>${roman.map((r, k) => `<th class="num">Dim ${r} (${pct(VAR[k], 0)})</th>`).join("")}<th class="num">Arrow length</th></tr></thead><tbody>` +
    D.attrs.map((a, j) => `<tr><td>${ALAB[a]}</td>${[0, 1, 2].map((k) => `<td class="num${Math.abs(LOAD[j][k]) >= 0.6 && k < 2 ? " hi" : ""}">${fmt(Math.abs(LOAD[j][k]) < 0.005 ? 0 : LOAD[j][k], 2)}</td>`).join("")}<td class="num">${fmt(alen(j), 2)}</td></tr>`).join("") + "</tbody>";

  /* ================= how many dimensions: guess first ================= */
  let sGuess = null;
  function drawScree() {
    const v = VAR.slice(0, 6).map((x) => x * 100), cum = v.map((_, i) => Math.floor(v.slice(0, i + 1).reduce((a, b) => a + b, 0)));
    const c = chart($("#sChart"), { width: 520, height: 330, x: [0.4, 6.6], y: [0, 100], xTicks: [], yTicks: [0, 20, 40, 60, 80, 100], yFmt: (t) => t + "%",
      xLabel: "dimension", yLabel: "variance explained",
      aria: "Variance explained per dimension: " + v.map((x, i) => `Dimension ${i + 1}: ${fmt(x, 1)}%`).join(", ") + "." + (sGuess ? " Cumulative: " + cum.slice(0, 4).map((x) => fmt(x, 1) + "%").join(", ") + "." : "") });
    const bw = (c.x(1) - c.x(0)) * 0.55;
    v.forEach((x, i) => {
      const keep = sGuess && i < 2;
      el("rect", { x: c.x(i + 1) - bw / 2, y: c.y(x), width: bw, height: Math.max(0, c.y(0) - c.y(x)), rx: 3, fill: keep ? "var(--accent)" : i < 3 ? "#6aa8d6" : "#bcd6ea" }, c.g);
      const inside = x > 14;
      text(c.g, c.x(i + 1), inside ? c.y(x) + 18 * c.sc : c.y(x) - 6 * c.sc, fmt(x, 0) + "%", { "text-anchor": "middle", class: "label", style: inside ? "fill:#fff" : "" });
      text(c.g, c.x(i + 1), c.y(0) + 16 * c.sc + 2, ["I", "II", "III", "IV", "V", "VI"][i], { "text-anchor": "middle" });
    });
    if (sGuess) {
      el("path", { d: MA.path(cum.map((y, i) => [c.x(i + 1), c.y(y)])), fill: "none", stroke: "var(--hl)", "stroke-width": 3 }, c.g);
      cum.slice(0, 4).forEach((y, i) => {
        el("circle", { cx: c.x(i + 1), cy: c.y(y), r: 5 * c.sc, fill: "var(--hl)", stroke: "#fff", "stroke-width": 2 }, c.g);
        if (i) text(c.g, c.x(i + 1) - 8 * c.sc, c.y(y) - 9 * c.sc, fmt(y, 0) + "%", { "text-anchor": "end", class: "label" });
      });
    }
  }
  const sBtns = $$("[data-d]", $("#sGuess")), sGroup = presetGroup(sBtns);
  const SV = {
    1: `<b>Two is the better choice.</b> One dimension keeps only ${pct(VAR[0], 0)}: premium vs. quick and cheap. It would lose the take-away vs. stay-and-eat difference (${pct(VAR[1], 0)}) – the bakery and the canteen would look like the chain and the kiosk.`,
    2: `<b>Right – two dimensions keep ${pct(CUM2, 0)}</b> of the information: enough for a first map, and easy to read. The third adds ${pct(VAR[2], 0)}, mainly app ordering (${fmt(LOAD[7][2], 2)}) and place to sit and work (${fmt(LOAD[3][2], 2)}) – the short arrows.`,
    3: `<b>Defensible.</b> The third dimension adds ${pct(VAR[2], 0)} (to ${pct(Math.floor((VAR[0] + VAR[1] + VAR[2]) * 100) / 100, 0)}), mainly app ordering (${fmt(LOAD[7][2], 2)}) and place to sit and work (${fmt(LOAD[3][2], 2)}) – the short arrows. Look at the maps with Dimension III before you decide on those attributes (Enginius shows one map per pair). For a first map two (${pct(CUM2, 0)}) are enough.`,
  };
  sBtns.forEach((b) => b.addEventListener("click", () => {
    if (sGuess) return;
    sGuess = b.dataset.d; $("#sGuessRes").innerHTML = SV[sGuess]; $("#sGuess").classList.add("done");
    sBtns.forEach((x) => (x.disabled = x !== b)); $("#sGuessReset").hidden = false; drawScree();
  }));
  $("#sGuessReset").addEventListener("click", () => {
    sGuess = null; $("#sGuessRes").innerHTML = ""; $("#sGuess").classList.remove("done");
    sBtns.forEach((x) => (x.disabled = false)); sGroup.clear(); $("#sGuessReset").hidden = true; drawScree();
  });
  onResize(drawScree, $("#sChart"));
  drawScree();

  /* ================= preference table ================= */
  $("#prefTable").innerHTML = `<thead><tr><th>Segment (n)</th>${SHORT.map((n, i) => `<th class="num${i === 0 ? " kbcol" : ""}">${n}</th>`).join("")}</tr></thead><tbody>` +
    D.segPref.map((r, s) => { const mx = r.indexOf(Math.max(...r)); return `<tr><td>${sw(s)}${SEGS[s]} (${D.segN[s]})</td>${r.map((v, i) => `<td class="num${i === mx ? " fav" : ""}${i === 0 ? " kbcol" : ""}">${fmt(v, 1)}${i === mx ? " ★" : ""}</td>`).join("")}</tr>`; }).join("") + "</tbody>";

  /* ================= joint map ================= */
  $("#jSeg").innerHTML = `<button class="btn small" data-s="-1">All segments</button>` + SEGS.map((n, s) => `<button class="btn ghost small" data-s="${s}">${sw(s)}${n}</button>`).join("");
  const jBtns = $$("#jSeg button");
  presetGroup(jBtns);
  let jS = -1;
  jBtns.forEach((b) => b.addEventListener("click", () => { jS = +b.dataset.s; drawJ(); }));
  function drawJ() {
    const s = jS, dir = s >= 0 ? [BV[s][1], BV[s][2]] : null;
    mapChart($("#jChart"), { attrs: true, attrMuted: true, segs: true, seg: s >= 0 ? s : null, dir, dirColor: s >= 0 ? SCOL[s] : null,
      aria: placesAria() + " Segment preference directions: " + SEGS.map((n, k) => `${n} (${fmt(BV[k][1], 2)}, ${fmt(BV[k][2], 2)})`).join(", ") + "." });
    const m = $("#jMsg"), tb = $("#jTable");
    if (s < 0) {
      tb.innerHTML = "";
      m.className = "msg";
      m.innerHTML = `<b>Kaffebua is not far out in any segment’s direction.</b> Grab-and-go commuters point to the kiosk and petrol station, deal hunters between kiosk and petrol station, study campers to the stay-and-eat side, connoisseurs to the roaster. Each arrow fits its segment’s preferences well (R² ${fmt(Math.min(...R2), 2)}–${fmt(Math.max(...R2), 2)}).`;
      return;
    }
    const order = [...Array(NP).keys()].sort((i, k) => (S[k][0] * dir[0] + S[k][1] * dir[1]) - (S[i][0] * dir[0] + S[i][1] * dir[1]));
    tb.innerHTML = rankTable(order, D.segPref[s], (v) => fmt(v, 1), ["From the map", "Likelihood to visit"]);
    const byData = [...Array(NP).keys()].sort((i, k) => D.segPref[s][k] - D.segPref[s][i]);
    const kbr = byData.indexOf(0) + 1, wrong = order.filter((i, r) => i !== byData[r]).length;
    m.className = "msg" + (order[0] !== byData[0] ? " warn" : "");
    m.innerHTML = `<b>${SEGS[s]}</b> (${D.segN[s]} respondents, R² ${fmt(R2[s], 2)}): favourite ${SHORT[byData[0]].toLowerCase()} (${fmt(D.segPref[s][byData[0]], 1)}); Kaffebua is number ${kbr} (${fmt(D.segPref[s][0], 1)}). ` +
      (order[0] !== byData[0] ? `<b>Check the data:</b> on the map ${the(order[0])} comes first, but the segment rates ${the(byData[0])} higher (${fmt(D.segPref[s][byData[0]], 1)} vs. ${fmt(D.segPref[s][order[0]], 1)}). ${cap(the(byData[0]))}’s strengths lie partly in the third dimension – a map is a summary.`
        : wrong ? `The map gets the favourite right; ${wrong} lower ranks differ (marked) where places are close on the arrow.` : "The map ranking matches the data.");
  }
  onResize(drawJ, $("#jChart"));
  drawJ();

  /* ================= decide: vote, then simulate ================= */
  const AI = (a) => D.attrs.indexOf(a);
  const NOW = M[0].slice();
  const PRESET = {
    A: { coffee_quality: 6.3, sustainability: 5.8, atmosphere: 5.6, low_price: 3.3 },
    B: { place_to_work: 6.0, food: 5.4, atmosphere: 5.5, low_price: 4.3 },
    C: { speed: 5.9, app_ordering: 6.3, atmosphere: 4.6 },
  };
  const profile = (p) => { const x = NOW.slice(); if (p !== "now") Object.entries(PRESET[p]).forEach(([a, v]) => (x[AI(a)] = v)); return x; };
  const scoreOf = (x) => project(x.map((v, j) => (v - mu[j]) / sd[j]));
  function outcome(x) {
    const q = scoreOf(x);
    const rows = SEGS.map((_, s) => {
      const fitted = S.map((p) => predPref(s, p)), after = predPref(s, q);
      const comp = [...Array(NP).keys()].slice(1).sort((i, k) => fitted[k] - fitted[i]);
      const rank = 1 + comp.filter((i) => fitted[i] > after).length;
      return { now: fitted[0], after, best: comp[0], bestV: fitted[comp[0]], rank };
    });
    const nearest = [...Array(NP).keys()].slice(1).reduce((m, i) => (dist(q, S[i]) < dist(q, S[m]) ? i : m), 1);
    return { q, rows, nearest, nd: dist(q, S[nearest]) };
  }
  const OPT = [
    { m: "A", s: 3, name: "Coffee lab", what: "Single-origin beans, roasting on site, sustainability label – towards connoisseurs." },
    { m: "B", s: 2, name: "Study lounge", what: "Quiet zones, sockets, refills and food deals – towards study campers." },
    { m: "C", s: 0, name: "Fast lane", what: "App pre-order, pick-up shelf, 2-minute promise – towards grab-and-go commuters." },
  ];
  const OUT = { A: outcome(profile("A")), B: outcome(profile("B")), C: outcome(profile("C")) };
  const f1 = (v) => fmt(v, 1);
  const ARG = {
    A: () => { const r = OUT.A.rows[3]; return `Connoisseurs (${pct(SHARE[3], 0)} of members): the roaster owns this corner. Even after the move the model puts Kaffebua behind it (${f1(r.after)} vs. ${f1(r.bestV)}) – a head-on fight with a specialist.`; },
    B: () => { const r = OUT.B.rows[2]; return `Study campers (${pct(SHARE[2], 0)}): canteen and bakery are near, but neither offers good coffee, atmosphere and room to work. Kaffebua moves up to ${f1(r.after)} – close to their favourites (${f1(r.bestV)}).`; },
    C: () => { const r = OUT.C.rows[0]; return `Grab-and-go (${pct(SHARE[0], 0)}): kiosk, petrol station and chain crowd this corner. Kaffebua gains, but stays far behind the kiosk (${f1(r.after)} vs. ${f1(r.bestV)}) and loses study campers and connoisseurs.`; },
  };
  let vote = null;
  function drawOpts() {
    $("#mOpts").innerHTML = OPT.map((o) => `<div class="offer${vote === o.m ? " picked" : ""}" style="--c:${SCOL[o.s]}"><b>${o.m}: ${o.name}</b><span>${o.what}</span>${vote ? `<p>${ARG[o.m]()}</p>` : ""}</div>`).join("");
  }
  const mBtns = $$("[data-m]"), mGroup = presetGroup(mBtns);
  const MV = {
    A: "<b>Possible – but the hardest fight.</b> Credible only with real investment in quality, against a specialist that already owns the position.",
    B: "<b>The strongest case on the map.</b> A large, relevant segment, little direct competition, and close to Kaffebua’s current strengths. Check capacity: study campers occupy seats for hours (Topic 3).",
    C: "<b>Attractive at first sight – a crowded corner.</b> The app is a point of difference today, but speed is a point of parity at best against kiosks, and the move pulls Kaffebua towards ‘cheap and quick’.",
  };
  mBtns.forEach((b) => b.addEventListener("click", () => {
    if (vote) return;
    vote = b.dataset.m;
    $("#mGuessRes").innerHTML = MV[vote] + " There is no single right answer: argue with the map – which segment, which competitors nearby, is it credible, what does it cost? Try the options in the simulator below.";
    $("#mGuess").classList.add("done"); mBtns.forEach((x) => (x.disabled = x !== b)); $("#mGuessReset").hidden = false;
    drawOpts(); drawSim();
  }));
  $("#mGuessReset").addEventListener("click", () => {
    vote = null; $("#mGuessRes").innerHTML = ""; $("#mGuess").classList.remove("done");
    mBtns.forEach((x) => (x.disabled = false)); mGroup.clear(); $("#mGuessReset").hidden = true; drawOpts(); drawSim();
  });
  drawOpts();

  // simulator sliders
  $("#mSliders").innerHTML = D.attrs.map((a, j) => `<div class="control"><label for="mv${j}">${ALAB[a]}<output for="mv${j}"></output></label><input type="range" id="mv${j}" min="1" max="7" step="0.1" value="${NOW[j]}"></div>`).join("");
  const sliders = D.attrs.map((_, j) => $("#mv" + j));
  D.attrs.forEach((_, j) => bindRange("mv" + j, drawSim, (v) => { const d = v - NOW[j]; return fmt(v, 1) + (Math.abs(d) >= 0.05 ? ` (${signed(d, 1)})` : ""); }));
  const pBtns = $$("[data-p]");
  presetGroup(pBtns, sliders);
  pBtns.forEach((b) => b.addEventListener("click", () => {
    const x = profile(b.dataset.p);
    sliders.forEach((s, j) => { s.value = x[j]; s.dispatchEvent(new Event("input")); });
    pBtns.forEach((y) => { y.classList.toggle("ghost", y !== b); y.setAttribute("aria-pressed", String(y === b)); });
  }));
  function drawSim() {
    const x = sliders.map((s) => +s.value), o = outcome(x);
    mapChart($("#mChart"), { attrs: true, attrMuted: true, segs: true, kbNew: o.q, fadePlaces: false,
      aria: `Kaffebua moves from (${fmt(S[0][0], 2)}, ${fmt(S[0][1], 2)}) to (${fmt(o.q[0], 2)}, ${fmt(o.q[1], 2)}). ` + placesAria() });
    const tb = $("#mTable");
    if (!vote) {
      tb.innerHTML = `<tbody><tr><td class="muted">Vote above first – then the predicted effect for each segment appears here.</td></tr></tbody>`;
      $("#mNote").textContent = `Nearest competitor after the move: ${SHORT[o.nearest].toLowerCase()} (distance ${fmt(o.nd, 2)}).`;
      return;
    }
    tb.innerHTML = `<thead><tr><th>Segment</th><th class="num">Kaffebua today</th><th class="num">After</th><th>Best competitor</th><th class="num">Kaffebua’s rank</th></tr></thead><tbody>` +
      o.rows.map((r, s) => `<tr><td>${sw(s)}${SEGS[s]} <span class="muted">(${pct(SHARE[s], 0)})</span></td><td class="num">${f1(r.now)}</td><td class="num${r.after - r.now > 0.3 ? " up" : r.after - r.now < -0.3 ? " down" : ""}">${f1(r.after)} <small>${Math.abs(r.after - r.now) < 0.05 ? "±0.0" : signed(r.after - r.now, 1)}</small></td><td>${SHORT[r.best]} <span class="muted">(${f1(r.bestV)})</span></td><td class="num${r.rank === 1 ? " hi" : ""}">${r.rank} of 7</td></tr>`).join("") + "</tbody>";
    $("#mNote").textContent = `Predicted likelihood to visit (1–10) from each segment’s preference vector – today’s values differ slightly from the means in the preference table (R² ${fmt(Math.min(...R2), 2)}–${fmt(Math.max(...R2), 2)}). Nearest competitor after the move: ${SHORT[o.nearest].toLowerCase()} (distance ${fmt(o.nd, 2)}). The model assumes more is always better along the arrow and that competitors do not react; segment shares from Topic 3.`;
  }
  drawSim();
  initTerms($("#sim"));

  // expose for checks in the browser console
  window.__pm = { VAR, LOAD, S, BV, R2, OUT };
});
