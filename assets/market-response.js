/* Topic 1 – Market response models: interactive elements */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$, fmt, pct, signed, ols, chart, el, path, text, bindRange, bindSeg, presetGroup, initTerms } = MA;
  const D = window.KAFFEBUA_CAFES;
  const asObjects = (ds) => ds.rows.map((r) => Object.fromEntries(ds.cols.map((c, i) => [c, r[i]])));
  const test = asObjects(D.test_2026);
  const hist = asObjects(D.history_2025);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

  /* exact lecture model (unrounded, so results match the slides) */
  const LM_VARS = ["price", "seats", "campus", "outdoor_seating", "ad_total"];
  const lm = ols(test.map((r) => r.cups_sold), test.map((r) => LM_VARS.map((v) => r[v])), LM_VARS);
  const [B0, BP, BS, BC, BO, BA] = lm.b;
  const SIGMA = lm.sigma;
  const MEAN = { price: mean(test.map((r) => r.price)), ad: mean(test.map((r) => r.ad_total)), cups: mean(test.map((r) => r.cups_sold)) };
  const UNIT_COST = 15;

  /* ---------- response shapes ---------- */
  const shapes = {
    linear: { a: "Straight rising line: sales grow by the same amount for every extra krone of effort.", f: (x) => 15 + 0.7 * x, t: "Constant increase: every extra krone adds the same amount of sales. Simple, easy to estimate with OLS – and often a good approximation for small changes." },
    concave: { a: "Curve that rises steeply at first and then flattens out: diminishing returns.", f: (x) => 90 * (1 - Math.exp(-x / 30)) + 5, t: "Diminishing returns (saturation): the first kroner work best, later ones add less and less." },
    s: { a: "S-shaped curve: flat at low effort, steep in the middle, flat again at high effort.", f: (x) => 90 / (1 + Math.exp(-(x - 50) / 9)) + 5, t: "Threshold, then growth, then saturation: too little spending has no effect; too much is wasted." },
  };
  function drawShape(k) {
    const c = chart($("#shapeChart"), { width: 520, height: 260, x: [0, 100], y: [0, 100], xLabel: "Effort (e.g., advertising spending)", yLabel: "Sales", xFmt: () => "", yFmt: () => "", margin: { l: 30, b: 30 }, aria: "Response function: " + shapes[k].a });
    const pts = [];
    for (let x = 0; x <= 100; x += 1) pts.push([c.x(x), c.y(shapes[k].f(x))]);
    el("path", { d: path(pts), fill: "none", stroke: "var(--accent)", "stroke-width": 3 }, c.g);
    $("#shapeText").textContent = shapes[k].t;
  }
  bindSeg("shape", drawShape);
  drawShape("linear");

  /* ---------- scatter ---------- */
  const scNotes = {
    price: "Prices were assigned at random in steps of 5 NOK – a clear downward pattern.",
    ad_total: "Randomized budgets of 5 000–20 000 NOK – more ads, more cups (with lots of noise from other drivers).",
    seats: "Not randomized: bigger cafés may also sit in busier locations.",
    ad_social: "The two channels move in lockstep (57–63% social in every café) – so their effects cannot be separated.",
    manager_shoe_size: "No plausible mechanism – whatever the regression says, this variable does not belong in the model.",
  };
  function drawScatter() {
    const xv = $("#scX").value;
    const yv = xv === "ad_social" ? "ad_posters" : "cups_sold";
    const xs = test.map((r) => r[xv]), ys = test.map((r) => r[yv]);
    const pad = (a, p) => { const lo = Math.min(...a), hi = Math.max(...a), d = (hi - lo) * p; return [lo - d, hi + d]; };
    const xr = pad(xs, 0.06), yr = pad(ys, 0.08);
    const labels = { price: "price (NOK)", ad_total: "ad_total (1 000 NOK)", seats: "seats", ad_social: "ad_social (1 000 NOK)", manager_shoe_size: "manager_shoe_size (EU)" };
    const yl = yv === "cups_sold" ? "cups_sold" : "ad_posters (1 000 NOK)";
    const c = chart($("#scatter"), { width: 560, height: 320, x: xr, y: yr, xLabel: labels[xv], yLabel: yl, xFmt: (v) => fmt(v, 0),
      aria: `Scatter plot of ${yl} against ${labels[xv]} for the 120 cafés; campus cafés are diamonds, off-campus cafés are circles. ${scNotes[xv]}` });
    test.forEach((r, i) => {
      // fixed jitter (same picture on every redraw) so cafés at the same price do not overlap
      const jitter = xv === "price" ? (((i * 7919) % 101) / 100 - 0.5) * 1.6 : 0;
      const cx = c.x(r[xv] + jitter), cy = c.y(r[yv]), rr = 4.2 * c.sc;
      if (r.campus) el("rect", { x: cx - rr * 0.85, y: cy - rr * 0.85, width: rr * 1.7, height: rr * 1.7, transform: `rotate(45 ${cx} ${cy})`, fill: "var(--hl)", stroke: "#b26f00", "stroke-width": 1, "fill-opacity": 0.85 }, c.g);
      else el("circle", { cx, cy, r: rr, fill: "var(--espresso)", "fill-opacity": 0.65 }, c.g);
    });
    $("#scNote").textContent = scNotes[xv];
  }
  $("#scX").addEventListener("change", drawScatter);
  drawScatter();

  /* ---------- regression lab ---------- */
  const ALL = ["price", "seats", "campus", "outdoor_seating", "card_payment", "manager_born_bergen", "manager_shoe_size", "ad_total", "ad_social", "ad_posters"];
  const presets = {
    slide: ["price", "seats", "campus", "outdoor_seating", "ad_total"],
    channels: ["price", "seats", "campus", "outdoor_seating", "ad_social", "ad_posters"],
    all: ALL,
    history: ["seats", "campus", "ad_total"],
  };
  const box = $("#labVars");
  box.innerHTML = ALL.map((v) => `<label><input type="checkbox" value="${v}" ${presets.slide.includes(v) ? "checked" : ""}> <code>${v.replace(/_/g, "_<wbr>")}</code></label>`).join("");
  const getData = bindSeg("labData", runLab);
  $$("#labVars input").forEach((i) => i.addEventListener("change", runLab));
  const labPresets = presetGroup($$("[data-preset]"), [...$$("#labVars input"), ...$$("#labData button")]);
  const setData = (v) => { const b = $$("#labData button").find((x) => x.dataset.v === v); if (getData() !== v) b.click(); };
  function applyPreset(k) {
    setData(k === "history" ? "history_2025" : "test_2026");
    $$("#labVars input").forEach((i) => (i.checked = presets[k].includes(i.value)));
    labPresets.set($(`[data-preset="${k}"]`));
    runLab();
  }
  $$("[data-preset]").forEach((b) => b.addEventListener("click", () => applyPreset(b.dataset.preset)));
  $("#toHistory").addEventListener("click", () => applyPreset("history"));
  function runLab() {
    const dsName = getData();
    const ds = dsName === "test_2026" ? test : hist;
    const avail = Object.keys(ds[0]);
    const dropped = [];
    $$("#labVars input").forEach((i) => {
      const ok = avail.includes(i.value);
      if (!ok && i.checked) { i.checked = false; dropped.push(i.value); }
      i.disabled = !ok;
      i.parentElement.classList.toggle("off", !ok);
      i.parentElement.title = ok ? "" : "not recorded in history_2025";
    });
    $("#labNote").textContent = dsName === "test_2026" ? "Numbers match Enginius (n = 120)." : "history_2025: 120 cafés, values chosen by the regional managers.";
    const vars = $$("#labVars input").filter((i) => i.checked && !i.disabled).map((i) => i.value);
    const msg = $("#labMsg"), table = $("#labTable"), kpis = $("#labKpis"), sum = $("#labSum");
    const clear = () => { table.innerHTML = ""; kpis.innerHTML = ""; sum.textContent = ""; };
    const droppedTxt = dropped.length ? `<br><span>Unticked ${dropped.map((v) => `<code>${v}</code>`).join(", ")} – not recorded in ${dsName}.</span>` : "";
    msg.className = "msg";
    msg.textContent = "";
    if (!vars.length) { clear(); msg.className = "msg warn"; msg.innerHTML = "Tick at least one predictor." + droppedTxt; return; }
    // collect every problem at once, so “Everything” explains all of them
    const problems = [];
    const constant = vars.filter((v) => { const col = ds.map((r) => r[v]); return Math.max(...col) === Math.min(...col); });
    constant.forEach((v) => problems.push(`<code>${v}</code> never varies in ${dsName} (${v === "price" ? "price was 55 NOK in every café last year" : v === "card_payment" ? "every café accepts cards" : "every café has the same value"}). Untick it – a variable without variation cannot be estimated.`));
    const rest = vars.filter((v) => !constant.includes(v));
    if (["ad_total", "ad_social", "ad_posters"].every((v) => rest.includes(v))) problems.push(`<code>ad_social + ad_posters = ad_total</code> in every café – an exact linear relationship. Keep either the total or the two channels, not all three.`);
    else if (rest.length) {
      const chk = ols(ds.map((r) => r.cups_sold), ds.map((r) => rest.map((v) => r[v])), rest);
      if (chk.error === "collinear") problems.push(`exact linear relationship among the predictors (involving <code>${chk.variable}</code>). Remove one of the variables that duplicate each other.`);
    }
    if (problems.length) {
      clear();
      msg.className = "msg bad";
      msg.innerHTML = `<b>Cannot estimate – ${problems.length === 1 ? "one problem" : problems.length + " problems"}:</b><ul class="msg-list">${problems.map((x) => `<li>${x}</li>`).join("")}</ul>` + droppedTxt;
      return;
    }
    const res = ols(ds.map((r) => r.cups_sold), ds.map((r) => vars.map((v) => r[v])), vars);
    const names = ["(Intercept)", ...vars];
    table.innerHTML = `<thead><tr><th>Predictor</th><th class="num"><span class="x-col">Estimate </span><span class="term" data-t="b">b</span></th><th class="num x-col"><span class="term" data-t="se">Std. error</span></th><th class="num x-col"><span class="term" data-t="t">t</span></th><th class="num"><span class="term" data-t="p">p value</span></th></tr></thead><tbody>` +
      names.map((n, i) => {
        const sig = i > 0 && res.p[i] < 0.05;
        const pTxt = res.p[i] < 0.001 ? "&lt; 0.001" : fmt(res.p[i], 3);
        return `<tr><td><code>${n}</code></td><td class="num coef">${fmt(res.b[i], 2)}</td><td class="num x-col">${fmt(res.se[i], 2)}</td><td class="num x-col">${fmt(res.t[i], 2)}</td><td class="num ${i === 0 ? "" : sig ? "sig" : "nsig"}">${pTxt}${sig ? " ★" : ""}</td></tr>`;
      }).join("") + "</tbody>";
    initTerms(table);
    const adI = vars.indexOf("ad_total");
    kpis.innerHTML = `<div class="kpi"><div class="l">Observations</div><div class="v">${res.n}</div></div>
      <div class="kpi"><div class="l"><span class="term" data-t="r2">R²</span></div><div class="v">${fmt(res.r2, 3)}</div></div>
      <div class="kpi"><div class="l"><span class="term" data-t="sd">Residual SD</span></div><div class="v">${fmt(res.sigma, 0)}</div><div class="s">cups</div></div>
      ${adI >= 0 ? `<div class="kpi hl"><div class="l">Cups per 1 000 NOK ads</div><div class="v">${fmt(res.b[adI + 1], 1)}</div><div class="s">${dsName === "history_2025" ? "budgets chosen by managers" : "budgets randomized"}</div></div>` : ""}`;
    initTerms(kpis);
    sum.textContent = `R² ${fmt(res.r2, 3)}` + (adI >= 0 ? ` · ad_total ${signed(res.b[adI + 1], 1)} cups per 1 000 NOK` : "") + ` · ${res.n} cafés`;
    const notes = [];
    if (dropped.length) notes.push(`Unticked ${dropped.map((v) => `<code>${v}</code>`).join(", ")} – not recorded in ${dsName}.`);
    if (vars.includes("manager_born_bergen") || vars.includes("manager_shoe_size")) notes.push("Manager birthplace or shoe size has no plausible mechanism – remove it regardless of its p-value.");
    if (vars.includes("ad_social") && vars.includes("ad_posters")) notes.push("With the channels separately, neither is significant – the split barely varies across cafés.");
    if (dsName === "history_2025" && adI >= 0) notes.push(`In 2025 managers chose the budgets and gave more to cafés they expected to be busy – so the ad coefficient (${fmt(res.b[adI + 1], 1)}) also picks up the location effect. Compare the randomized test: ${fmt(BA, 2)} cups per 1 000 NOK.`);
    if (notes.length) { msg.className = "msg warn"; msg.innerHTML = notes.join("<br>"); }
  }
  runLab();

  /* ---------- confidence intervals ---------- */
  (function drawCI() {
    const box = $("#ciChart");
    const narrow = box.clientWidth < 420;
    const c = chart(box, { width: 520, height: narrow ? 230 : 170, x: [-100, 400], y: [0, 3], xLabel: "extra cups (six weeks)", yTicks: [], margin: narrow ? { l: 20, r: 20 } : { l: 132, b: 40, r: 64 },
      aria: "Confidence intervals: campus 159 to 334 extra cups, entirely above zero (p < 0.001); outdoor seating −18 to 161 cups, crossing zero (p = 0.12)." });
    el("line", { x1: c.x(0), x2: c.x(0), y1: c.y(0), y2: c.y(3), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" }, c.g);
    [["campus", 246.88, 159.31, 334.45, 2, "p < 0.001"], ["outdoor_seating", 71.48, -18.36, 161.31, 1, "p = 0.12"]].forEach(([n, b, lo, hi, yy, p]) => {
      const col = lo > 0 ? "var(--good)" : "var(--warn)";
      el("line", { x1: c.x(lo), x2: c.x(hi), y1: c.y(yy), y2: c.y(yy), stroke: col, "stroke-width": 6 * c.sc, "stroke-linecap": "round", "stroke-opacity": 0.5 }, c.g);
      el("circle", { cx: c.x(b), cy: c.y(yy), r: 7 * c.sc, fill: col }, c.g);
      if (narrow) text(c.g, c.x(-100), c.y(yy) - 16 * c.sc, `${n} · ${p}`, { "text-anchor": "start", class: "label" });
      else { text(c.g, c.m.l - 10, c.y(yy) + 4, n, { "text-anchor": "end", class: "label" }); text(c.g, c.x(hi) + 8, c.y(yy) + 4, p); }
    });
  })();

  /* ---------- elasticity ---------- */
  const getElVar = bindSeg("elVar", () => { setElRange(true); });
  const elX = $("#elX");
  function setElRange(reset) {
    const v = getElVar();
    if (v === "price") { elX.min = 45; elX.max = 65; elX.step = 0.01; $("#elXLabel").textContent = "Price (NOK)"; }
    else { elX.min = 5; elX.max = 20; elX.step = 0.01; $("#elXLabel").textContent = "Ad budget (1 000 NOK)"; }
    if (reset) elX.value = v === "price" ? MEAN.price : MEAN.ad;
    updEl();
  }
  function updEl() {
    const v = getElVar(), x = +elX.value;
    const b = v === "price" ? BP : BA, xm = v === "price" ? MEAN.price : MEAN.ad;
    const y = MEAN.cups + b * (x - xm);
    const e = (b * x) / y;
    $('output[for="elX"]').textContent = fmt(x, 2);
    $("#elOut").textContent = fmt(e, 2);
    $("#elY").textContent = fmt(y, 0);
    $("#elText").innerHTML = v === "price"
      ? `A 1% higher price → about <b>${fmt(Math.abs(e), 2)}% ${e < 0 ? "fewer" : "more"}</b> cups. ${Math.abs(e) < 1 ? "Inelastic at this point." : "Elastic at this point."} Note how the elasticity grows (in absolute value) as the price rises – even though the slope b = ${fmt(BP, 2)} never changes.`
      : `A 10% higher ad budget → about <b>${fmt(10 * e, 1)}% more</b> cups. Close to the average short-term ad elasticity (0.12).`;
    // chart
    const lo = +elX.min, hi = +elX.max;
    const yl = (xx) => MEAN.cups + b * (xx - xm);
    const ys = [yl(lo), yl(hi)];
    const c = chart($("#elChart"), { width: 560, height: 300, x: [lo, hi], y: [Math.min(...ys) * 0.9, Math.max(...ys) * 1.05], xLabel: v === "price" ? "price (NOK)" : "ad budget (1 000 NOK)", yLabel: "predicted cups" });
    el("path", { d: path([[c.x(lo), c.y(yl(lo))], [c.x(hi), c.y(yl(hi))]]), stroke: "var(--teal)", "stroke-width": 3, fill: "none" }, c.g);
    el("line", { x1: c.x(x), x2: c.x(x), y1: c.y(y), y2: c.H - c.m.b, stroke: "var(--accent)", "stroke-dasharray": "4 3" }, c.g);
    el("circle", { cx: c.x(x), cy: c.y(y), r: 7, fill: "var(--accent)" }, c.g);
    text(c.g, c.x(x) + 10, c.y(y) - 10, `ε = ${fmt(e, 2)}`, { class: "label" });
  }
  elX.addEventListener("input", updEl);
  $("#elMean").addEventListener("click", () => setElRange(true));
  setElRange(true);

  /* ---------- prediction simulator ---------- */
  const getCampus = bindSeg("pCampus", updPred);
  const getOutdoor = bindSeg("pOutdoor", updPred);
  ["pPrice", "pSeats", "pAd"].forEach((id) => bindRange(id, updPred, (v) => fmt(v, id === "pAd" ? 1 : 0)));
  function updPred() {
    const p = +$("#pPrice").value, s = +$("#pSeats").value, a = +$("#pAd").value;
    const ca = +getCampus(), od = +getOutdoor();
    const terms = [
      ["Intercept", "", B0],
      ["price", `${fmt(BP, 2)} × ${p}`, BP * p],
      ["seats", `${fmt(BS, 2)} × ${s}`, BS * s],
      ["campus", `${fmt(BC, 2)} × ${ca}`, BC * ca],
      ["outdoor", `${fmt(BO, 2)} × ${od}`, BO * od],
      ["ad_total", `${fmt(BA, 2)} × ${fmt(a, 1)}`, BA * a],
    ];
    const tot = terms.reduce((sum, t) => sum + t[2], 0);
    $("#predTable").innerHTML = `<thead><tr><th>Term</th><th></th><th class="num">Contribution to cups</th></tr></thead><tbody>` +
      terms.map((t) => `<tr><td>${t[0]}</td><td class="mono" style="font-size:.82rem">${t[1]}</td><td class="num">${signed(t[2], 1)}</td></tr>`).join("") +
      `<tr class="total"><td>Predicted cups</td><td></td><td class="num">${fmt(tot, 1)}</td></tr>
       <tr class="dim"><td colspan="2">≈ 95% range for a single café</td><td class="num">${fmt(tot - 2 * SIGMA, 0)} – ${fmt(tot + 2 * SIGMA, 0)}</td></tr></tbody>`;
    const w = [];
    if (p < 45 || p > 65) w.push(`price ${p} NOK is outside the tested range 45–65 NOK`);
    if (s < 20 || s > 80) w.push(`${s} seats is outside the observed range 20–80`);
    if (a < 5 || a > 20) w.push(`an ad budget of ${fmt(a * 1000, 0)} NOK is outside the tested range 5 000–20 000 NOK`);
    $("#predLive").textContent = `Predicted cups: ${fmt(tot, 1)}.`;
    const m = $("#predMsg");
    m.className = w.length ? "msg warn" : "msg good";
    m.innerHTML = w.length ? `<b>Extrapolation!</b> ${w.join("; ")}. The straight line is only supported where we have data – do not trust this prediction.` : "All inputs are within the tested ranges.";
  }
  const setSeg = (id, v) => $$(`#${id} button`).find((b) => b.dataset.v === String(v)).click();
  const setRange = (id, v) => { const i = $("#" + id); i.value = v; i.dispatchEvent(new Event("input")); };
  presetGroup($$("[data-pp]"), [$("#pPrice"), $("#pSeats"), $("#pAd"), ...$$("#pCampus button"), ...$$("#pOutdoor button")]);
  $$("[data-pp]").forEach((b) => b.addEventListener("click", () => {
    const P = { ex: [59, 40, 15, 1, 0], turn: [49, 60, 10, 0, 1], iced: [35, 50, 12.5, 0, 0] }[b.dataset.pp];
    setRange("pPrice", P[0]); setRange("pSeats", P[1]); setRange("pAd", P[2]); setSeg("pCampus", P[3]); setSeg("pOutdoor", P[4]);
  }));
  updPred();

  /* ---------- decision simulator ---------- */
  const TYP_SEATS = 50;
  const baseA = (adNok) => B0 + BS * TYP_SEATS + BA * (adNok / 1000);
  const cupsAt = (p, adNok) => baseA(adNok) + BP * p;
  const contrib = (p, adNok) => (p - UNIT_COST) * cupsAt(p, adNok) - adNok;
  const pStar = (adNok) => 0.5 * (UNIT_COST - baseA(adNok) / BP);
  let guess = null;
  bindRange("dPrice", updDec, (v) => fmt(v, 1) + " NOK");
  bindRange("dAd", updDec, (v) => fmt(v, 0) + " NOK");
  const opts = { A: [55, 12500], B: [50, 12500], C: [55, 17500] };
  function optRows() {
    const rows = Object.entries(opts).map(([k, [p, a]]) => [k, p, a, cupsAt(p, a), p * cupsAt(p, a), contrib(p, a)]);
    const best = Math.max(...rows.map((r) => r[5]));
    return `<caption class="sr-only">Contribution of options A, B and C</caption><thead><tr><th>Option</th><th class="num">Price</th><th class="num">Ads</th><th class="num">Cups</th><th class="num">Contribution</th></tr></thead><tbody>` +
      rows.map((r) => `<tr${r[0] === guess ? ' class="picked-row"' : ""}><td><b>${r[0]}</b>${r[0] === guess ? " <span class=\"muted\">(your guess)</span>" : ""}</td><td class="num">${r[1]}</td><td class="num">${fmt(r[2], 0)}</td><td class="num">${fmt(r[3], 1)}</td><td class="num ${r[5] === best ? "sig" : ""}">${fmt(r[5], 0)}${r[5] === best ? " ★" : ""}</td></tr>`).join("") + "</tbody>";
  }
  function updDec() {
    const p = +$("#dPrice").value, a = +$("#dAd").value;
    const cups = cupsAt(p, a);
    $("#dCups").textContent = fmt(cups, 0);
    $("#dRev").textContent = fmt(p * cups, 0);
    $("#dCon").textContent = fmt(contrib(p, a), 0);
    const ps = pStar(a);
    const m = $("#dMsg");
    if (p < 45 || p > 65) { m.className = "msg warn"; m.textContent = "Price outside the tested range 45–65 NOK – the model is not supported here."; }
    else if (a < 5000 || a > 20000) { m.className = "msg warn"; m.textContent = "Ad budget outside the tested range 5 000–20 000 NOK."; }
    else { m.className = "msg"; m.textContent = ""; }
    // marginal ad value & optimum & Wright
    const marg = BA * (p - UNIT_COST);
    $("#margAd").innerHTML = `${fmt(marg, 0)} NOK per 1 000 NOK ${marg > 1000 ? '<span class="pos">→ pays off</span>' : '<span class="neg">→ does not pay off</span>'}`;
    const eps = (BA * MEAN.ad) / MEAN.cups;
    const G = (p - UNIT_COST) * cups;
    $("#wrightLive").textContent = `${fmt(eps, 3)} × ${fmt(G, 0)} = ${fmt(eps * G, 0)} NOK`;
    // chart: contribution vs price
    const ys = [];
    for (let x = 40; x <= 75; x += 0.5) ys.push(contrib(x, a));
    const c = chart($("#dChart"), { width: 560, height: 300, x: [40, 75], y: [Math.max(0, Math.min(...ys) - 0.15 * (Math.max(...ys) - Math.min(...ys))), Math.max(...ys) + 0.12 * (Math.max(...ys) - Math.min(...ys))], xLabel: "price (NOK)", yLabel: "contribution (NOK)", yFmt: (v) => fmt(v / 1000, 0) + "k" });
    el("rect", { x: c.x(45), y: c.m.t, width: c.x(65) - c.x(45), height: c.H - c.m.t - c.m.b, fill: "var(--line)", opacity: 0.45 }, c.g);
    const pts = [];
    for (let x = 40; x <= 75; x += 0.5) pts.push([c.x(x), c.y(contrib(x, a))]);
    el("path", { d: path(pts), stroke: "var(--accent)", "stroke-width": 3, fill: "none" }, c.g);
    if (guess) {
      el("line", { x1: c.x(ps), x2: c.x(ps), y1: c.y(contrib(ps, a)), y2: c.H - c.m.b, stroke: "var(--good)", "stroke-dasharray": "4 3", "stroke-width": 1.5 * c.sc }, c.g);
      text(c.g, c.x(ps), c.y(contrib(ps, a)) - 10 * c.sc, `optimum ${fmt(ps, 1)}`, { "text-anchor": "middle", class: "label", fill: "var(--good)" });
    }
    el("circle", { cx: c.x(p), cy: c.y(contrib(p, a)), r: 7 * c.sc, fill: "var(--espresso)" }, c.g);
    c.svg.setAttribute("aria-label", `Contribution by price at ${fmt(a, 0)} NOK of ads. Current price ${fmt(p, 1)} NOK gives ${fmt(contrib(p, a), 0)} NOK.` + (guess ? ` The optimum is ${fmt(ps, 2)} NOK.` : ""));
    $("#optTable").innerHTML = guess ? optRows() : "";
    $("#optLive").textContent = guess ? `p* = ${fmt(ps, 2)} NOK at ${fmt(a, 0)} NOK ads` : "make your guess in the simulator first";
  }
  const optGroup = presetGroup($$("[data-opt]"), [$("#dPrice"), $("#dAd")]);
  $$("[data-opt]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.opt;
    if (k === "opt") { setRange("dAd", 12500); setRange("dPrice", +pStar(12500).toFixed(1)); }
    else { setRange("dPrice", opts[k][0]); setRange("dAd", opts[k][1]); }
    updDec();
  }));
  const guessBtns = $$("[data-guess]");
  const guessGroup = presetGroup(guessBtns);
  guessBtns.forEach((b) => b.addEventListener("click", () => {
    if (guess) return;
    guess = b.dataset.guess;
    const val = Object.fromEntries(Object.entries(opts).map(([k, [p, a]]) => [k, contrib(p, a)]));
    const best = Object.keys(val).reduce((x, y) => (val[y] > val[x] ? y : x));
    const others = Object.keys(val).filter((k) => k !== best);
    const res = $("#dGuessRes");
    res.innerHTML = guess === best
      ? `<b>Right – ${best} earns the most:</b> ${others.map((k) => `${fmt(val[best] - val[k], 0)} NOK more than ${k}`).join(" and ")}. More ads pay off because each 1 000 NOK brings ${fmt(BA, 2)} cups × ${fmt(55 - UNIT_COST, 0)} NOK margin.`
      : `<b>You picked ${guess} – ${best} earns ${fmt(val[best] - val[guess], 0)} NOK more.</b> ${guess === "B" ? "The price cut sells more cups, but every cup now earns 5 NOK less." : "Keeping the plan leaves money on the table: each extra 1 000 NOK of ads returns more than it costs."}`;
    res.innerHTML += ` Now compare the options below – and try <b>Optimal price</b>.`;
    $("#dGuess").classList.add("done");
    guessBtns.forEach((x) => (x.disabled = x !== b));
    $("#dGuessReset").hidden = false;
    $("#dOpts").hidden = false;
    $("#dLegOpt").hidden = false;
    setRange("dPrice", opts[guess][0]); setRange("dAd", opts[guess][1]);
    optGroup.set($(`[data-opt="${guess}"]`));
    updDec();
  }));
  $("#dGuessReset").addEventListener("click", () => {
    guess = null;
    guessGroup.clear();
    guessBtns.forEach((x) => (x.disabled = false));
    $("#dGuess").classList.remove("done");
    $("#dGuessRes").textContent = "";
    $("#dGuessReset").hidden = true;
    $("#dOpts").hidden = true;
    $("#dLegOpt").hidden = true;
    optGroup.clear();
    setRange("dPrice", 55); setRange("dAd", 12500);
    guessBtns[0].focus();
  });
  updDec();
});
