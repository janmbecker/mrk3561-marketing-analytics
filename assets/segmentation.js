/* Topic 3 – Segmentation and targeting: interactive elements */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$, fmt, pct, signed, chart, el, path, text, bindRange, bindSeg, presetGroup, initTerms } = MA;
  const DATA = window.KAFFEBUA_SEGMENTS;
  const NAMES = ["Grab-and-go", "Deal hunters", "Study campers", "Connoisseurs"];
  const COL = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)"];
  const sw = (k) => `<span class="sw s${k + 1}" aria-hidden="true"></span>`;
  const setRange = (id, v) => { const i = $("#" + id); i.value = v; i.dispatchEvent(new Event("input")); };
  const setSeg = (id, v) => $$(`#${id} button`).find((b) => b.dataset.v === String(v)).click();

  /* ================= k-means on eight members ================= */
  const TOY = [[1, 7], [6, 6], [5, 2], [2, 7], [2, 6], [7, 2], [7, 7], [6, 1]];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const START = { 2: [0, 7], 3: [0, 1, 2], 4: [0, 1, 2, 5] };   // default starts that reach the best split
  // best achievable within-segment SS per k (brute force over all assignments)
  const BEST = {};
  [2, 3, 4].forEach((k) => {
    let best = Infinity;
    for (let code = 0; code < k ** 8; code++) {
      const a = []; let c = code;
      for (let i = 0; i < 8; i++) { a.push(c % k); c = Math.floor(c / k); }
      if (new Set(a).size < k) continue;
      let w = 0;
      for (let s = 0; s < k; s++) {
        const m = TOY.filter((_, i) => a[i] === s);
        const cx = m.reduce((t, p) => t + p[0], 0) / m.length, cy = m.reduce((t, p) => t + p[1], 0) / m.length;
        m.forEach((p) => (w += d2(p, [cx, cy])));
      }
      best = Math.min(best, w);
    }
    BEST[k] = best;
  });
  const km = { k: 3, cent: [], asg: null, it: 0, next: "assign", done: false };
  function kmStart(idx) {
    km.cent = idx.map((i) => TOY[i].slice());
    km.asg = null; km.it = 0; km.next = "assign"; km.done = false; km.startIdx = idx;
    drawKm(`Start: ${km.k} centres placed on ${idx.map((i) => "M" + (i + 1)).join(", ")}. Next: assign every member to its nearest centre.`);
  }
  function kmWss() { return km.asg ? TOY.reduce((t, p, i) => t + d2(p, km.cent[km.asg[i]]), 0) : NaN; }
  function kmStep() {
    if (km.done) return;
    if (km.next === "assign") {
      const a = TOY.map((p) => { let b = 0; km.cent.forEach((c, s) => { if (d2(p, c) < d2(p, km.cent[b]) - 1e-9) b = s; }); return b; });
      const same = km.asg && a.every((v, i) => v === km.asg[i]);
      km.asg = a;
      if (same) { km.done = true; drawKm("No member changes segment – k-means has converged."); return; }
      km.next = "update"; km.it++;
      drawKm("Assigned: every member joins its nearest centre. Next: move each centre to the mean of its members.");
    } else {
      km.cent = km.cent.map((c, s) => {
        const m = TOY.filter((_, i) => km.asg[i] === s);
        return m.length ? [m.reduce((t, p) => t + p[0], 0) / m.length, m.reduce((t, p) => t + p[1], 0) / m.length] : c;
      });
      km.next = "assign";
      drawKm("Centres moved to the segment means. Next: re-assign members to the nearest centre.");
    }
  }
  function drawKm(phase) {
    $("#kmPhase").textContent = phase;
    $("#kmIt").textContent = km.it;
    $("#kmItS").textContent = km.done ? "converged" : km.asg ? "in progress" : "start";
    const w = kmWss();
    $("#kmW").textContent = isFinite(w) ? fmt(w, 2) : "–";
    $("#kmStep").disabled = km.done; $("#kmRun").disabled = km.done;
    const msg = $("#kmMsg");
    if (km.done) {
      const best = Math.abs(w - BEST[km.k]) < 1e-6;
      msg.className = "msg " + (best ? "good" : "warn");
      msg.innerHTML = best
        ? (km.k === 3 ? "<b>The best split into 3 segments.</b> Members who want a place to work but not speed (M1, M4, M5), members who want both (M2, M7), and members who want speed only (M3, M6, M8)." : `<b>The best split into ${km.k} segments</b> (within-segment SS ${fmt(BEST[km.k], 2)}).` + (km.k === 2 ? " But one segment now mixes members who want only a place to work with members who want both – their needs are no longer similar." : " A fourth segment splits a group of similar members – a small gain for one more offer to manage."))
        : `<b>Stuck in a worse solution</b> (${fmt(w, 2)} vs. the best possible ${fmt(BEST[km.k], 2)}). k-means depends on where it starts – software runs many random starts and keeps the best. Try “New random start”.`;
    } else { msg.className = "msg"; msg.innerHTML = ""; }
    const c = chart($("#kmChart"), { width: 520, height: 400, x: [0.5, 8], y: [0.5, 7.5], xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: [1, 2, 3, 4, 5, 6, 7],
      xLabel: "importance of fast service", yLabel: "importance of a place to work",
      aria: `Eight members plotted by importance of fast service and of a place to work, with ${km.k} k-means centres. ${km.asg ? "Segments: " + km.cent.map((_, s) => `segment ${s + 1}: ` + TOY.map((_, i) => i).filter((i) => km.asg[i] === s).map((i) => "M" + (i + 1)).join(", ")).join("; ") : "Members not yet assigned"}.` });
    if (km.asg) TOY.forEach((p, i) => el("line", { x1: c.x(p[0]), y1: c.y(p[1]), x2: c.x(km.cent[km.asg[i]][0]), y2: c.y(km.cent[km.asg[i]][1]), stroke: COL[km.asg[i]], "stroke-width": 1.5, "stroke-dasharray": "4 3", opacity: 0.8 }, c.g));
    TOY.forEach((p, i) => {
      el("circle", { cx: c.x(p[0]), cy: c.y(p[1]), r: 9 * Math.min(c.sc, 1.3), fill: km.asg ? COL[km.asg[i]] : "#fff", stroke: km.asg ? "#fff" : "var(--ink-3)", "stroke-width": 2 }, c.g);
      text(c.g, c.x(p[0]) + 9 * Math.min(c.sc, 1.3) + 4 * c.sc, c.y(p[1]) + 4 * c.sc, "M" + (i + 1), { class: "label" });
    });
    km.cent.forEach((q, s) => {
      const x = c.x(q[0]), y = c.y(q[1]), r = 8 * Math.min(c.sc, 1.3);
      el("path", { d: `M${x - r},${y - r}L${x + r},${y + r}M${x - r},${y + r}L${x + r},${y - r}`, stroke: "var(--ink)", "stroke-width": 6, "stroke-linecap": "round" }, c.g);
      el("path", { d: `M${x - r},${y - r}L${x + r},${y + r}M${x - r},${y + r}L${x + r},${y - r}`, stroke: COL[s], "stroke-width": 3.5, "stroke-linecap": "round" }, c.g);
    });
    $("#kmTable").innerHTML = `<thead><tr><th>Segment</th><th>Members</th><th class="num">Centre: fast service</th><th class="num">Centre: place to work</th></tr></thead><tbody>` +
      km.cent.map((q, s) => `<tr><td>${sw(s)}${s + 1}</td><td>${km.asg ? TOY.map((_, i) => i).filter((i) => km.asg[i] === s).map((i) => "M" + (i + 1)).join(", ") || "–" : "–"}</td><td class="num">${fmt(q[0], 2)}</td><td class="num">${fmt(q[1], 2)}</td></tr>`).join("") + "</tbody>";
  }
  bindSeg("kmK", (v) => { km.k = +v; kmStart(START[km.k]); });
  $("#kmStep").addEventListener("click", kmStep);
  $("#kmRun").addEventListener("click", () => { let n = 0; while (!km.done && n++ < 50) kmStep(); });
  $("#kmNew").addEventListener("click", () => {
    let idx;
    do { idx = [...Array(8).keys()].sort(() => Math.random() - 0.5).slice(0, km.k); }
    while (km.startIdx && idx.slice().sort().join() === km.startIdx.slice().sort().join());
    kmStart(idx);
  });
  $("#kmReset").addEventListener("click", () => setSeg("kmK", 3));
  kmStart(START[3]);

  /* ================= elbow: guess first ================= */
  const WSS = [7775, 5095, 3860, 2989, 2854, 2749];
  let eGuess = null;
  function drawElbow() {
    const c = chart($("#eChart"), { width: 520, height: 330, x: [0.6, 6.4], y: [2000, 8000], xTicks: [1, 2, 3, 4, 5, 6], ny: 6,
      xLabel: "number of segments", yLabel: "within-segment sum of squares",
      aria: "Elbow plot: within-segment sum of squares for 1 to 6 segments: " + WSS.map((v, i) => `${i + 1}: ${fmt(v)}`).join(", ") + "." + (eGuess ? " The elbow is at 4 segments." : "") });
    el("path", { d: path(WSS.map((v, i) => [c.x(i + 1), c.y(v)])), fill: "none", stroke: "var(--accent)", "stroke-width": 3 }, c.g);
    WSS.forEach((v, i) => {
      const elbow = eGuess && i === 3;
      if (elbow) el("circle", { cx: c.x(i + 1), cy: c.y(v), r: 14 * c.sc, fill: "none", stroke: "var(--hl)", "stroke-width": 4 }, c.g);
      el("circle", { cx: c.x(i + 1), cy: c.y(v), r: 6 * c.sc, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 }, c.g);
      if (eGuess && i > 0) {
        const mx = (c.x(i) + c.x(i + 1)) / 2, my = (c.y(WSS[i - 1]) + c.y(v)) / 2;
        text(c.g, mx + 6 * c.sc, my - 6 * c.sc, "−" + fmt(WSS[i - 1] - v), { class: "label", fill: i <= 3 ? "var(--ink)" : "var(--ink-3)" });
      }
      if (eGuess && +eGuess === i + 1 && i !== 3) el("circle", { cx: c.x(i + 1), cy: c.y(v), r: 11 * c.sc, fill: "none", stroke: "var(--ink-3)", "stroke-width": 2, "stroke-dasharray": "3 3" }, c.g);
    });
  }
  const eBtns = $$("[data-k]", $("#eGuess"));
  const eGroup = presetGroup(eBtns);
  const EV = {
    2: "<b>Four is the better choice.</b> From 2 to 3 segments the sum of squares still drops by 1 235, from 3 to 4 by 871 – after 4 only by 135 and 105. Two segments would mix members with very different needs.",
    3: "<b>Four is the better choice.</b> Going from 3 to 4 segments still lowers the sum of squares by 871 (3 860 → 2 989); after 4 the gains are small (135, 105).",
    4: "<b>Right – four segments.</b> The elbow is at 4: from 3 to 4 the sum of squares still drops by 871, from 4 to 5 only by 135. The Ward dendrogram agrees – the information loss jumps from 15 to 44 when four segments are merged into three. And four is manageable.",
    5: "<b>Four is enough.</b> A fifth segment lowers the sum of squares by only 135 (2 989 → 2 854) – a small gain for one more offer to design and manage.",
  };
  eBtns.forEach((b) => b.addEventListener("click", () => {
    if (eGuess) return;
    eGuess = b.dataset.k;
    $("#eGuessRes").innerHTML = EV[eGuess];
    $("#eGuess").classList.add("done");
    eBtns.forEach((x) => (x.disabled = x !== b));
    $("#eGuessReset").hidden = false;
    drawElbow();
  }));
  $("#eGuessReset").addEventListener("click", () => {
    eGuess = null; $("#eGuessRes").innerHTML = ""; $("#eGuess").classList.remove("done");
    eBtns.forEach((x) => (x.disabled = false)); eGroup.clear(); $("#eGuessReset").hidden = true; drawElbow();
  });
  // redraw on resize (common.js re-fires range inputs; the elbow has none)
  window.addEventListener("resize", () => { clearTimeout(drawElbow.t); drawElbow.t = setTimeout(drawElbow, 250); });
  drawElbow();

  /* ================= segment profiles (computed from the survey) ================= */
  const NB = DATA.bases.length, ND = DATA.desc.length;
  const NEED = { low_price: "Low prices and deals", coffee_quality: "Coffee quality", speed: "Fast service", place_to_work: "A place to sit and work", food: "Food and pastries", sustainability: "Sustainability", atmosphere: "Cosy atmosphere", app_ordering: "Ordering in the app" };
  const SV = DATA.survey, segOf = SV.map((r) => r[NB + ND] - 1);
  const size = [0, 1, 2, 3].map((k) => segOf.filter((s) => s === k).length);
  const meanB = (filter) => DATA.bases.map((_, j) => { const rows = SV.filter((r, i) => filter(i)); return rows.reduce((t, r) => t + r[j], 0) / rows.length; });
  const POP = meanB(() => true), SEGM = [0, 1, 2, 3].map((k) => meanB((i) => segOf[i] === k));
  function drawProf(v) {
    const k = +v, m = SEGM[k];
    const cw = $("#pChart").clientWidth || 760, small = cw < 600;   // phones: draw at real size so labels keep room
    const c = chart($("#pChart"), { width: small ? Math.max(300, cw) : 760, height: small ? 320 : 330, x: [1, 7.7], y: [0.4, NB + 0.6], xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: [], margin: { l: small ? 132 : 170, t: 10, b: 44, r: small ? 10 : 24 },
      xLabel: "importance (1–7)",
      aria: `Segment ${k + 1} profile (${size[k]} members): ` + DATA.bases.map((b, j) => `${NEED[b]} ${fmt(m[j], 2)} vs. ${fmt(POP[j], 2)} for all members`).join("; ") + "." });
    DATA.bases.forEach((b, j) => {
      const y = c.y(NB - j);
      text(c.g, c.m.l - 10 * c.sc, y + 4 * c.sc, NEED[b], { "text-anchor": "end", class: "tick-label" });
      el("line", { x1: c.x(1), x2: c.x(7), y1: y, y2: y, stroke: "var(--line)" }, c.g);
      el("line", { x1: c.x(POP[j]), x2: c.x(m[j]), y1: y, y2: y, stroke: COL[k], "stroke-width": 5 * c.sc, "stroke-linecap": "round", opacity: 0.55 }, c.g);
      el("circle", { cx: c.x(POP[j]), cy: y, r: 5 * c.sc, fill: "var(--ink-3)" }, c.g);
      el("circle", { cx: c.x(m[j]), cy: y, r: 8 * c.sc, fill: COL[k], stroke: "#fff", "stroke-width": 2 }, c.g);
      if (!small) text(c.g, c.x(m[j]) + (m[j] >= POP[j] ? 13 : -13) * c.sc, y + 4 * c.sc, fmt(m[j], 2), { class: "label", "text-anchor": m[j] >= POP[j] ? "start" : "end" });
    });
    const diff = DATA.bases.map((b, j) => ({ b, d: m[j] - POP[j] })).sort((a, b) => b.d - a.d);
    const hi = diff.filter((x) => x.d > 0.8), lo = diff.filter((x) => x.d < -0.8).reverse();
    $("#pText").innerHTML = `<b>Segment ${k + 1}</b> · ${size[k]} members (${pct(size[k] / SV.length, 0)}). ` +
      (hi.length ? `Clearly above average: ${hi.map((x) => `${NEED[x.b].toLowerCase()} (${signed(x.d, 2)})`).join(", ")}. ` : "") +
      (lo.length ? `Clearly below: ${lo.map((x) => `${NEED[x.b].toLowerCase()} (${signed(x.d, 2)})`).join(", ")}.` : "");
    $("#pLeg").style.background = COL[k];
    $("#pLegT").textContent = `segment ${k + 1} (${size[k]})`;
  }
  const getProf = bindSeg("pSeg", drawProf);
  window.addEventListener("resize", () => { clearTimeout(drawProf.t); drawProf.t = setTimeout(() => drawProf(getProf()), 250); });
  drawProf(0);

  /* ================= classification lab: multinomial logit, estimated live ================= */
  const VARS = ["age", "app_orders", "avg_spend", "campus_cafe", "student", "visits"];   // slide row order
  const VLAB = { age: "age", app_orders: "app_orders", avg_spend: "avg_spend (NOK)", campus_cafe: "campus_cafe (0/1)", student: "student (0/1)", visits: "visits" };
  const dcol = (v) => NB + DATA.desc.indexOf(v);
  const mcol = (v) => DATA.desc.indexOf(v);
  function solve(A, b) {           // Gaussian elimination with partial pivoting
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }
  const softmax = (u) => { const mx = Math.max(...u), e = u.map((v) => Math.exp(v - mx)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
  /** multinomial logit, baseline segment 3 (index 2) as in Enginius; returns centred coefficients [param][segment] */
  function fitMnl(vars) {
    const X = SV.map((r) => [1, ...vars.map((v) => r[dcol(v)])]), n = X.length, p = X[0].length, FREE = [0, 1, 3], q = 3 * p;
    let th = Array(q).fill(0);
    const B = (t) => { const b = Array.from({ length: p }, () => [0, 0, 0, 0]); FREE.forEach((s, a) => { for (let j = 0; j < p; j++) b[j][s] = t[a * p + j]; }); return b; };
    const ll = (t) => { const b = B(t); let L = 0; X.forEach((x, i) => { const u = [0, 1, 2, 3].map((s) => x.reduce((acc, xv, j) => acc + xv * b[j][s], 0)); const mx = Math.max(...u); L += u[segOf[i]] - mx - Math.log(u.reduce((a, v) => a + Math.exp(v - mx), 0)); }); return L; };
    let L = ll(th);
    for (let it = 0; it < 60; it++) {
      const b = B(th), g = Array(q).fill(0), H = Array.from({ length: q }, () => Array(q).fill(0));
      X.forEach((x, i) => {
        const P = softmax([0, 1, 2, 3].map((s) => x.reduce((acc, xv, j) => acc + xv * b[j][s], 0)));
        FREE.forEach((s, a) => {
          const r = (segOf[i] === s ? 1 : 0) - P[s];
          for (let j = 0; j < p; j++) g[a * p + j] += r * x[j];
          FREE.forEach((t, c) => { const w = P[s] * ((s === t ? 1 : 0) - P[t]); for (let j = 0; j < p; j++) for (let l = 0; l < p; l++) H[a * p + j][c * p + l] += w * x[j] * x[l]; });
        });
      });
      const step = solve(H, g);
      let f = 1, nt, nL;
      do { nt = th.map((v, i) => v + f * step[i]); nL = ll(nt); f /= 2; } while (nL < L - 1e-10 && f > 1e-6);
      const conv = Math.abs(nL - L) < 1e-9;
      th = nt; L = nL;
      if (conv) break;
    }
    const b = B(th);
    return b.map((row) => { const m = row.reduce((a, v) => a + v, 0) / 4; return row.map((v) => v - m); });
  }
  const classify = (C, x) => softmax([0, 1, 2, 3].map((s) => x.reduce((acc, xv, j) => acc + xv * C[j][s], 0)));
  const cache = {};
  function evaluate(vars) {
    const key = vars.join(",");
    if (cache[key]) return cache[key];
    const C = fitMnl(vars);
    const cm = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    SV.forEach((r, i) => { const P = classify(C, [1, ...vars.map((v) => r[dcol(v)])]); cm[segOf[i]][P.indexOf(Math.max(...P))]++; });
    const pred = DATA.members.map((r) => { const P = classify(C, [1, ...vars.map((v) => r[mcol(v)])]); return P.indexOf(Math.max(...P)); });
    const oos = [0, 1, 2, 3].map((k) => pred.filter((s) => s === k).length);
    const hit = cm.reduce((t, row, k) => t + row[k], 0) / SV.length;
    return (cache[key] = { C, cm, oos, pred, hit });
  }
  $("#cVars").innerHTML = VARS.map((v) => `<label><input type="checkbox" value="${v}" checked><code>${v.replace(/_/g, "_<wbr>")}</code></label>`).join("");
  const boxes = $$("#cVars input");
  const FULL = evaluate(VARS);
  const getMode = bindSeg("cMode", updLab);
  boxes.forEach((b) => b.addEventListener("change", updLab));
  $("#cAll").addEventListener("click", () => { boxes.forEach((b) => (b.checked = true)); updLab(); });
  function updLab() {
    const vars = boxes.filter((b) => b.checked).map((b) => b.value);
    const R = evaluate(vars), mode = getMode();
    // coefficients
    const rows = [["(Intercept)", R.C[0]], ...vars.map((v, j) => [VLAB[v], R.C[j + 1]])];
    $("#cCoef").innerHTML = `<thead><tr><th>Descriptor</th>${NAMES.map((n, k) => `<th class="num">${sw(k)}${k + 1} ${n}</th>`).join("")}</tr></thead><tbody>` +
      rows.map(([lab, c], ri) => { const mx = c.indexOf(Math.max(...c)); return `<tr><td class="mono">${lab}</td>${c.map((v, k) => `<td class="num${ri && k === mx ? " hi" : ""}">${fmt(v, 3)}</td>`).join("")}</tr>`; }).join("") + "</tbody>";
    // confusion matrix
    $("#cCm").innerHTML = `<thead><tr><th rowspan="2">Actual ↓ · Predicted →</th>${NAMES.map((n, k) => `<th class="num">${sw(k)}${k + 1}</th>`).join("")}</tr></thead><tbody>` +
      R.cm.map((row, a) => { const n = row.reduce((x, y) => x + y, 0); return `<tr><th>${sw(a)}${a + 1} ${NAMES[a]}</th>${row.map((v, p) => `<td class="num${a === p ? " diag" : ""}">${mode === "n" ? v : pct(v / n, 0)}</td>`).join("")}</tr>`; }).join("") + "</tbody>";
    $("#cHit").textContent = pct(R.hit, 1);
    $("#cHitS").textContent = `${R.cm.reduce((t, row, k) => t + row[k], 0)} of 400 classified correctly`;
    // out-of-sample bars
    $("#cOos").innerHTML = R.oos.map((n, k) => `<div class="oos-row"><span>${sw(k)}${NAMES[k]}</span><div class="oos-bar"><i style="width:${n / 10}%;background:${COL[k]}"></i><b style="left:${100 * size[k] / SV.length}%" title="survey share"></b></div><span class="num">${n}</span></div>`).join("") +
      `<p class="muted" style="font-size:.8rem;margin:.3rem 0 0">Bars: predicted members of 1 000 · tick: segment share in the survey.</p>`;
    // message
    const rp = R.cm.map((row, k) => row[k] / row.reduce((x, y) => x + y, 0));
    const easy = rp.indexOf(Math.max(...rp)), hard = rp.indexOf(Math.min(...rp));
    const dropped = VARS.filter((v) => !vars.includes(v));
    const m = $("#cMsg");
    if (!vars.length) {
      m.className = "msg warn";
      m.innerHTML = `<b>No descriptors:</b> the model can only predict the largest segment (study campers) for everyone – hit rate ${pct(R.hit, 1)}, the chance level.`;
    } else if (!dropped.length) {
      m.className = "msg";
      m.innerHTML = `<b>All six descriptors:</b> hit rate ${pct(R.hit, 1)} (Enginius rounds to 78%). ${NAMES[easy]} (${pct(rp[easy], 0)}) are easy to find; ${NAMES[hard].toLowerCase()} only ${pct(rp[hard], 0)} – ${R.cm[hard][2]} of them look like study campers and ${R.cm[hard][0]} like grab-and-go commuters.`;
    } else {
      const up = R.hit > FULL.hit + 1e-9;
      m.className = "msg " + (up ? "warn" : "");
      m.innerHTML = `<b>Without ${dropped.join(", ")}:</b> hit rate ${pct(R.hit, 1)} (all six: ${pct(FULL.hit, 1)}). Hardest to find now: ${NAMES[hard].toLowerCase()} (${pct(rp[hard], 0)}).` +
        (up ? " The hit rate can even rise when a descriptor is dropped: the model maximizes the likelihood of the probabilities, not the hit rate. Small changes like this are noise – keep descriptors that make sense and separate segments." : "");
    }
    initTerms($("#clab"));
  }
  updLab();

  /* ================= classify one member (slide coefficients, 3 decimals) ================= */
  const CS = [[-3.544, 5.622, 5.812, -7.89], [0.063, -0.007, -0.176, 0.12], [0.734, 0.128, -0.245, -0.617], [-0.05, -0.079, -0.005, 0.134], [-0.36, 0.596, 0.814, -1.05], [-0.677, 0.527, 1.18, -1.03], [0.37, -0.04, 0.081, -0.412]];
  const getStu = bindSeg("xStudent", updX), getCam = bindSeg("xCampus", updX);
  ["xAge", "xApp", "xSpend", "xVisits"].forEach((id) => bindRange(id, updX, (v) => (id === "xSpend" ? v + " NOK" : v)));
  function updX() {
    const x = [1, +$("#xAge").value, +$("#xApp").value, +$("#xSpend").value, +getCam(), +getStu(), +$("#xVisits").value];
    const U = [0, 1, 2, 3].map((s) => x.reduce((a, v, j) => a + v * CS[j][s], 0));
    const P = softmax(U), best = P.indexOf(Math.max(...P));
    $("#xPred").textContent = NAMES[best];
    $("#xPredS").textContent = `highest probability: ${pct(P[best], 0)}`;
    $("#xPredBox").style.borderColor = COL[best];
    $("#xBars").innerHTML = P.map((p, k) => `<div class="pbar${k === best ? " on" : ""}"><span>${sw(k)}${k + 1} ${NAMES[k]}</span><div><i style="width:${100 * p}%;background:${COL[k]}"></i></div><b>${pct(p, 0)}</b></div>`).join("");
    const second = P.map((p, k) => [p, k]).sort((a, b) => b[0] - a[0])[1];
    $("#xNote").textContent = P[best] < 0.7 ? `Not a safe call: ${pct(second[0], 0)} ${NAMES[second[1]].toLowerCase()}. Targeting by predicted segment will reach some members of other segments.` : "A clear classification.";
    const TL = ["Intercept", `age × ${x[1]}`, `app_orders × ${x[2]}`, `avg_spend × ${x[3]}`, `campus_cafe × ${x[4]}`, `student × ${x[5]}`, `visits × ${x[6]}`];
    const ex = U.map((u) => Math.exp(u)), sum = ex.reduce((a, b) => a + b, 0);
    $("#xTable").innerHTML = `<thead><tr><th>Term</th>${NAMES.map((n, k) => `<th class="num">${sw(k)}${n}</th>`).join("")}</tr></thead><tbody>` +
      TL.map((t, j) => `<tr><td class="mono" style="font-size:.8rem">${t}</td>${CS[j].map((c) => `<td class="num">${signed(c * x[j], 3)}</td>`).join("")}</tr>`).join("") +
      `<tr class="total"><td>Utility U</td>${U.map((u) => `<td class="num">${fmt(u, 3)}</td>`).join("")}</tr>` +
      `<tr><td>exp(U)</td>${ex.map((v) => `<td class="num">${fmt(v, 3)}</td>`).join("")}</tr>` +
      `<tr><td>p = exp(U) / ${fmt(sum, 3)}</td>${P.map((p) => `<td class="num"><b>${pct(p, 1)}</b></td>`).join("")}</tr></tbody>`;
  }
  const MEM = { emma: [25, 3, 50, 9, 1, 1], m1: [34, 6, 58, 7, 0, 0], m2: [18, 2, 77, 11, 0, 1], m5: [19, 4, 36, 4, 0, 0] };
  presetGroup($$("[data-mem]"), [$("#xAge"), $("#xApp"), $("#xSpend"), $("#xVisits"), ...$$("#xStudent button"), ...$$("#xCampus button")]);
  $$("[data-mem]").forEach((b) => b.addEventListener("click", () => {
    const v = MEM[b.dataset.mem];
    setRange("xAge", v[0]); setRange("xApp", v[1]); setRange("xSpend", v[2]); setRange("xVisits", v[3]); setSeg("xStudent", v[4]); setSeg("xCampus", v[5]);
  }));
  updX();

  /* ================= one new offer: vote first ================= */
  const spendCol = mcol("avg_spend"), visCol = mcol("visits");
  const eco = [0, 1, 2, 3].map((k) => {
    const rows = DATA.members.filter((_, i) => FULL.pred[i] === k);
    const ms = rows.reduce((t, r) => t + r[spendCol], 0) / rows.length, mv = rows.reduce((t, r) => t + r[visCol], 0) / rows.length;
    const per = 0.6 * ms * mv;
    return { n: rows.length, per, total: rows.length * per };
  });
  const segHit = FULL.cm.map((row, k) => row[k] / row.reduce((x, y) => x + y, 0));
  const OFF = [
    { o: "A", k: 1, name: "Deal hunters", offer: "Happy-hour app deal: −30% on all drinks, 14–16 h", arg: `The low margin gets lower; hard to identify (${pct(segHit[1], 0)} hit rate); other segments will use the deal too (cannibalization).` },
    { o: "B", k: 3, name: "Coffee connoisseurs", offer: "Origin club: single-origin beans and tastings, 199 NOK/month", arg: `Small but valuable, easy to identify (${pct(segHit[3], 0)}); fits a quality image; specialty roasters target them too.` },
    { o: "C", k: 2, name: "Study campers", offer: "Study pass: free refills and reserved study tables, 249 NOK/month", arg: `Large and easy to reach on campus (${pct(segHit[2], 0)}); but campers block seats for hours – capacity, and fit with grab-and-go customers?` },
  ];
  let vote = null;
  function drawOffers() {
    $("#offers").innerHTML = OFF.map((f) => { const e = eco[f.k]; return `<div class="offer${vote === f.o ? " picked" : ""}" style="--c:${COL[f.k]}">
      <b>${f.o}: ${f.name}</b><span>${f.offer}</span>
      <div class="offer-n"><span>${e.n} members</span><span>${fmt(e.per, 0)} NOK per member</span></div>
      ${vote ? `<div class="offer-tot">${fmt(e.total, 0)} NOK<small>per month</small></div><p>${f.arg}</p>` : ""}</div>`; }).join("");
  }
  const oBtns = $$("[data-o]");
  const oGroup = presetGroup(oBtns);
  const OV = {
    A: "<b>The most popular answer – and the weakest case.</b> Everyone likes discounts, but A has the lowest contribution, deal hunters are the hardest segment to find, and a discount open to every member subsidizes those who would have paid full price.",
    B: "<b>A strong case: small segment, high margin.</b> Connoisseurs are easy to identify and fit a quality image – but competition for them is tough.",
    C: "<b>A strong case on size and contribution.</b> Study campers bring the largest total and are easy to reach – if Kaffebua has the seats, and campers do not crowd out grab-and-go customers.",
  };
  oBtns.forEach((b) => b.addEventListener("click", () => {
    if (vote) return;
    vote = b.dataset.o;
    $("#oGuessRes").innerHTML = OV[vote] + " There is no single right answer: decide on contribution, identifiability and fit – not on popularity or size alone. And why is the most valuable segment, grab-and-go commuters (" + fmt(eco[0].total, 0) + " NOK), not on the list – does Kaffebua already serve them well?";
    $("#oGuess").classList.add("done");
    oBtns.forEach((x) => (x.disabled = x !== b));
    $("#oGuessReset").hidden = false;
    drawOffers();
  }));
  $("#oGuessReset").addEventListener("click", () => {
    vote = null; $("#oGuessRes").innerHTML = ""; $("#oGuess").classList.remove("done");
    oBtns.forEach((x) => (x.disabled = false)); oGroup.clear(); $("#oGuessReset").hidden = true; drawOffers();
  });
  drawOffers();
});
