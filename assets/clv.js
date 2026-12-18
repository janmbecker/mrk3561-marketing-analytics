/* Topic 5 – Customer lifetime value: interactive elements */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$, fmt, pct, signed, chart, el, path, text, bindRange, bindSeg, presetGroup } = MA;
  const D = window.KAFFEBUA_CLV;
  const NS = D.segs.length;
  const SC = ["var(--v1)", "var(--v2)", "var(--v3)", "var(--v4)", "var(--v5)"];
  const SHORTS = ["Top 20%", "Bottom 80%", "Lapsing", "Cold", "Lost"];
  const sw = (k) => `<span class="sw" style="background:${SC[k]}" aria-hidden="true"></span>`;
  const nok = (v) => fmt(v, 0) + " NOK";
  const mnok = (v) => fmt(v / 1e6, 2) + " M";
  const fmt1 = (v) => fmt(v, 1);
  const f2 = (v) => fmt(v, 2).replace(/\.00$/, "");   // exact customer counts (no rounding ties)
  const onResize = (f, box) => {
    let w = box.clientWidth;
    new ResizeObserver(() => { const nw = box.clientWidth; if (nw && Math.abs(nw - w) > 30) { w = nw; clearTimeout(f.t); f.t = setTimeout(f, 120); } }).observe(box);
  };

  /* ================= build the customer value step by step ================= */
  const CF = [80, 120, 150, 170, 180], SURV = [0.8, 0.7, 0.6, 0.55, 0.5], INV = 100;
  const getDisc = bindSeg("bDisc", drawBuild), getRet = bindSeg("bRet", drawBuild);
  function drawBuild() {
    const dOn = getDisc() === "1", rOn = getRet() === "1";
    const val = CF.map((c, t) => c / (dOn ? 1.12 ** (t + 1) : 1) * (rOn ? SURV[t] : 1));
    const pv = val.reduce((a, b) => a + b, 0);
    $("#bPV").textContent = fmt(pv, 2);
    $("#bPVs").textContent = !dOn && !rOn ? "80 + 120 + 150 + 170 + 180" : dOn && rOn ? "discounted, × share still active" : dOn ? "discounted at 12%" : "× share still active";
    $("#bVal").textContent = fmt(pv - INV, 2);
    const c = chart($("#bChart"), { width: 520, height: 300, x: [0.4, 5.6], y: [0, 200], xTicks: [], ny: 4, xLabel: "year", yLabel: "cash flow",
      aria: "Cash flows per year: " + CF.map((v, t) => `year ${t + 1}: ${fmt(v)} nominal, ${fmt(val[t], 2)} counted`).join("; ") + "." });
    const bw = (c.x(1) - c.x(0)) * 0.55;
    CF.forEach((v, t) => {
      const x = c.x(t + 1);
      el("rect", { x: x - bw / 2, y: c.y(v), width: bw, height: c.y(0) - c.y(v), rx: 3, fill: "none", stroke: "var(--ink-3)", "stroke-dasharray": "4 3" }, c.g);
      el("rect", { x: x - bw / 2, y: c.y(val[t]), width: bw, height: c.y(0) - c.y(val[t]), rx: 3, fill: "var(--accent)" }, c.g);
      text(c.g, x, c.y(val[t]) - 6 * c.sc, fmt(val[t], dOn || rOn ? 1 : 0), { "text-anchor": "middle", class: "label" });
      text(c.g, x, c.y(0) + 16 * c.sc + 2, String(t + 1), { "text-anchor": "middle" });
    });
    $("#bTable").innerHTML = `<thead><tr><th class="num">Year</th><th class="num">Cash flow</th>${dOn ? '<th class="num">÷ 1.12<sup>t</sup></th>' : ""}${rOn ? '<th class="num">× share active</th>' : ""}<th class="num">Counted</th></tr></thead><tbody>` +
      CF.map((v, t) => `<tr><td class="num">${t + 1}</td><td class="num">${v}</td>${dOn ? `<td class="num">${fmt(1.12 ** (t + 1), 4)}</td>` : ""}${rOn ? `<td class="num">${pct(SURV[t], 0)}</td>` : ""}<td class="num">${fmt(val[t], 2)}</td></tr>`).join("") +
      `<tr class="total"><td colspan="${2 + dOn + rOn}">Sum − investment of 100</td><td class="num">${fmt(pv - INV, 2)}</td></tr></tbody>`;
    const m = $("#bMsg");
    m.className = "msg";
    m.innerHTML = !dOn && !rOn ? "<b>600</b> – if every krone counted the same and every customer stayed. Switch on discounting."
      : dOn && !rOn ? "<b>Discounting: 384.04.</b> A krone today is worth more than a krone next year – it can be invested, and future payments are uncertain. If 100 now is as good as 112 next year, the discount rate is 12%: each margin is divided by 1.12<sup>t</sup>."
      : !dOn && rOn ? "<b>Retention alone: 286.50.</b> Of 100 customers, 80, 70, 60, 55 and 50 are still active after 1 to 5 years – each margin is multiplied by that share. Now switch on discounting too."
      : "<b>Both: 198.65.</b> Discounted and weighted by the share still active, the customer is worth a third of the naive 600. This is the logic of customer lifetime value.";
  }
  onResize(drawBuild, $("#bChart"));
  drawBuild();

  /* ================= simple CLV calculator ================= */
  const W = D.welcome;
  const clv = (m, r, i) => (m * r) / (1 + i - r);
  let cShown = false;
  bindRange("cM", updCalc, (v) => fmt(v) + " NOK");
  bindRange("cR", updCalc, (v) => pct(v, 0));
  bindRange("cI", updCalc, (v) => pct(v, 0));
  bindRange("cA", updCalc, (v) => fmt(v) + " NOK");
  const cInputs = ["cM", "cR", "cI", "cA"].map((id) => $("#" + id));
  const cBtns = $$("[data-c]");
  presetGroup(cBtns, cInputs);
  const setR = (id, v) => { const x = $("#" + id); x.value = v; x.dispatchEvent(new Event("input")); };
  cBtns.forEach((b) => b.addEventListener("click", () => {
    setR("cM", W.m); setR("cR", b.dataset.c === "r60" ? 0.6 : W.r); setR("cI", W.i); setR("cA", W.cost / W.n);
    cBtns.forEach((y) => { y.classList.toggle("ghost", y !== b); y.setAttribute("aria-pressed", String(y === b)); });
  }));
  $("#cShow").addEventListener("click", () => { cShown = true; $("#cCtl").hidden = false; $("#cShow").hidden = true; updCalc(); });
  $("#cHide").addEventListener("click", () => {
    cShown = false; $("#cCtl").hidden = true; $("#cShow").hidden = false; cBtns[0].click();
  });
  function updCalc() {
    if (!cShown) {
      ["cClv", "cNet", "cRoi"].forEach((id) => ($("#" + id).textContent = "?"));
      $("#cClvS").textContent = "your answer first"; $("#cNet").classList.remove("neg");
      $("#cChart").innerHTML = ""; $("#cMsg").className = "msg"; $("#cMsg").innerHTML = "";
      return;
    }
    const m = +$("#cM").value, r = +$("#cR").value, i = +$("#cI").value, a = +$("#cA").value;
    const v = clv(m, r, i), net = W.n * (v - a), roi = (v - a) / a, rStar = a * (1 + i) / (m + a);
    $("#cClv").textContent = nok(v);
    $("#cClvS").textContent = `variant m/(1+i−r): ${nok(v / r)}`;
    $("#cNet").textContent = (net < 0 ? "−" : "") + fmt(Math.abs(net), 0);
    $("#cNet").classList.toggle("neg", net < 0);
    $("#cRoi").textContent = pct(roi, 0);
    const yTop = Math.min(4000, Math.max(1500, Math.ceil(Math.max(clv(m, 0.9, i), a * 1.3) / 500) * 500));
    const c = chart($("#cChart"), { width: 520, height: 280, x: [0.3, 0.95], y: [0, yTop], xTicks: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], xFmt: (t) => pct(t, 0), ny: 4,
      xLabel: "retention rate r", yLabel: "CLV (NOK)",
      aria: `CLV by retention rate for m = ${m} NOK and i = ${pct(i, 0)}. At r = ${pct(r, 0)} the CLV is ${fmt(v)} NOK; the acquisition cost is ${fmt(a)} NOK; break-even retention ${pct(rStar, 0)}.` });
    const pts = []; for (let x = 0.3; x <= 0.9501; x += 0.005) { const y = clv(m, x, i); if (y > yTop) break; pts.push([c.x(x), c.y(y)]); }
    el("line", { x1: c.x(0.3), x2: c.x(0.95), y1: c.y(a), y2: c.y(a), stroke: "var(--bad)", "stroke-width": 2, "stroke-dasharray": "6 4" }, c.g);
    text(c.g, c.x(0.31), c.y(a) - 6 * c.sc, `acquisition cost ${fmt(a)}`, { class: "label", style: "fill:var(--bad)" });
    el("path", { d: path(pts), fill: "none", stroke: "var(--accent)", "stroke-width": 3 }, c.g);
    if (rStar > 0.3 && rStar < 0.95) {
      el("line", { x1: c.x(rStar), x2: c.x(rStar), y1: c.y(0), y2: c.y(a), stroke: "var(--ink-3)", "stroke-dasharray": "3 3" }, c.g);
    }
    el("circle", { cx: c.x(r), cy: c.y(Math.min(v, yTop)), r: 7 * c.sc, fill: v >= a ? "var(--good)" : "var(--bad)", stroke: "#fff", "stroke-width": 2 }, c.g);
    const msg = $("#cMsg");
    msg.className = "msg " + (v >= a ? "good" : "warn");
    msg.innerHTML = (v >= a
      ? `<b>Worth it:</b> each new customer is worth ${nok(v)} – ${nok(v - a)} more than it cost. `
      : `<b>A loss:</b> each new customer is worth ${nok(v)} – ${nok(a - v)} less than it cost. `) +
      `The campaign breaks even at a retention rate of ${pct(rStar, 0)}. First-year margin per new customer: ${m} × ${pct(r, 0)} = ${nok(m * r)} – far below the CLV.` +
      (Math.abs(m - W.m) < 1e-9 && Math.abs(i - W.i) < 1e-9 && Math.abs(a - 520) < 1e-9 && (Math.abs(r - 0.7) < 1e-9 || Math.abs(r - 0.6) < 1e-9)
        ? `<br><b>Answers:</b> (1) CLV = 420 × 0.70 / 0.42 = 700 NOK; (2) 2 000 × 700 − 1 040 000 = 360 000 NOK; (3) at most 700 NOK (= CLV); (4) with 60%: 420 × 0.60 / 0.52 = 485 NOK &lt; 520 → a loss. Retention is the lever.` : "");
  }
  updCalc();

  /* ================= which campaign: vote first ================= */
  const CAMP = [{ k: "A", gain: 3.0e6, cost: 2.5e6 }, { k: "B", gain: 2.0e6, cost: 1.5e6 }, { k: "C", gain: 1.0e6, cost: 0.7e6 }];
  let pick = null;
  function drawCamp() {
    $("#campOpts").innerHTML = CAMP.map((c) => `<div class="offer${pick === c.k ? " picked" : ""}" style="--c:var(--accent)"><b>Campaign ${c.k}</b><span>CLV gain ${mnok(c.gain)} NOK · marketing cost ${mnok(c.cost)} NOK</span>` +
      (pick ? `<div class="offer-n"><span>Net ${mnok(c.gain - c.cost)} NOK</span><span>ROI ${pct((c.gain - c.cost) / c.cost, 0)}</span></div>` : "") + "</div>").join("");
  }
  const pBtns = $$("[data-k]", $("#pGuess")), pGroup = presetGroup(pBtns);
  const PV = {
    A: "<b>The growth choice.</b> A creates the most value in total (net 0.5 M) – but has the lowest ROI (20%). Without a budget limit and with growth as the goal, A is defensible.",
    B: "<b>The profit choice.</b> B creates the same net value as A (0.5 M) with less money (ROI 33%) – the rest of the budget can be used elsewhere.",
    C: "<b>The efficiency choice.</b> C has the highest ROI (43%) – the best use of a limited budget – but creates the least value in total (0.3 M).",
  };
  pBtns.forEach((b) => b.addEventListener("click", () => {
    if (pick) return;
    pick = b.dataset.k;
    $("#pGuessRes").innerHTML = PV[pick] + " There is no single right answer: it depends on the objective (growth, profit, efficient use of the budget), on budget constraints and on alternative investments.";
    $("#pGuess").classList.add("done"); pBtns.forEach((x) => (x.disabled = x !== b)); $("#pGuessReset").hidden = false; drawCamp();
  }));
  $("#pGuessReset").addEventListener("click", () => {
    pick = null; $("#pGuessRes").innerHTML = ""; $("#pGuess").classList.remove("done");
    pBtns.forEach((x) => (x.disabled = false)); pGroup.clear(); $("#pGuessReset").hidden = true; drawCamp();
  });
  drawCamp();

  /* ================= segments and transition matrix ================= */
  $("#segTable").innerHTML = `<thead><tr><th>Segment</th><th>Definition</th><th class="num">Customers</th><th class="num">Margin per customer and year (NOK)</th></tr></thead><tbody>` +
    D.segs.map((s, k) => `<tr><td>${sw(k)}${s}</td><td>${D.defs[k]}</td><td class="num">${fmt(D.customers[k])}</td><td class="num">${fmt(D.margin[k])}</td></tr>`).join("") + "</tbody>";
  const tmCls = (a, b) => (a === b ? "ret" : b < a && D.T[a][b] > 0 ? "up" : b > a && D.T[a][b] > 0 ? "down" : "");
  $("#tmTable").innerHTML = `<thead><tr><th>From \\ to</th>${SHORTS.map((s, k) => `<th class="num">${sw(k)}${s}</th>`).join("")}</tr></thead><tbody>` +
    D.T.map((row, a) => `<tr><th>${sw(a)}${SHORTS[a]}</th>${row.map((p, b) => `<td class="num ${tmCls(a, b)}">${pct(p, 0)}</td>`).join("")}</tr>`).join("") + "</tbody>";

  /* ================= move customers forward ================= */
  const step = (v, T = D.T) => [...Array(NS).keys()].map((b) => v.reduce((t, x, a) => t + x * T[a][b], 0));
  const pathFrom = (start, H = D.horizon, T = D.T) => { const out = [start]; for (let h = 0; h < H; h++) out.push(step(out[h], T)); return out; };
  let fYear = 0;
  const getStart = bindSeg("fStart", () => { fYear = 0; drawFlow(); });
  $("#fNext").addEventListener("click", () => { fYear = Math.min(10, fYear + 1); drawFlow(); });
  $("#fEnd").addEventListener("click", () => { fYear = 10; drawFlow(); });
  $("#fReset").addEventListener("click", () => { fYear = 0; drawFlow(); });
  $("#fLeg").innerHTML = SHORTS.map((s, k) => `<span><i style="background:${SC[k]}"></i>${s}</span>`).join("");
  function drawFlow() {
    const s0 = +getStart(), e = Array(NS).fill(0); e[s0] = 100;
    const P = pathFrom(e), cur = P[fYear], prev = fYear ? P[fYear - 1] : null;
    $("#fNext").disabled = fYear >= 10; $("#fEnd").disabled = fYear >= 10;
    const c = chart($("#fChart"), { width: 520, height: 320, x: [-0.4, 10.4], y: [0, 100], xTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ny: 5, xLabel: "year", yLabel: "customers (of 100)",
      aria: `100 ${SHORTS[s0]} customers over the years. Year ${fYear}: ` + SHORTS.map((s, k) => `${s} ${fmt1(cur[k])}`).join(", ") + "." });
    const bw = (c.x(1) - c.x(0)) * 0.62;
    for (let y = 0; y <= fYear; y++) {
      let acc = 0;
      P[y].forEach((v, k) => {
        if (v < 0.05) return;
        el("rect", { x: c.x(y) - bw / 2, y: c.y(acc + v), width: bw, height: c.y(acc) - c.y(acc + v), fill: SC[k], stroke: "#fff", "stroke-width": 0.8, opacity: y === fYear ? 1 : 0.55 }, c.g);
        acc += v;
      });
    }
    for (let y = fYear + 1; y <= 10; y++) el("rect", { x: c.x(y) - bw / 2, y: c.y(100), width: bw, height: c.y(0) - c.y(100), fill: "none", stroke: "var(--line)", "stroke-dasharray": "3 3" }, c.g);
    // table: this year's numbers and, from year 1, the calculation
    const calc = (b) => prev.map((x, a) => [x, D.T[a][b]]).filter(([x, p]) => x > 0.05 && p > 0).map(([x, p]) => `${f2(x)} × ${fmt(p, 2)}`).join(" + ") || "–";
    $("#fTable").innerHTML = `<thead><tr><th>Segment</th>${prev ? "<th>Calculation</th>" : ""}<th class="num">Year ${fYear}</th></tr></thead><tbody>` +
      SHORTS.map((s, k) => `<tr><td>${sw(k)}${s}</td>${prev ? `<td class="mono calc">${calc(k)}</td>` : ""}<td class="num"><b>${fmt(cur[k], 2)}</b></td></tr>`).join("") + "</tbody>";
    const m = $("#fMsg");
    const inactive = cur[2] + cur[3] + cur[4];
    m.className = "msg";
    m.innerHTML = fYear === 0 ? `<b>Year 0:</b> 100 ${SHORTS[s0].toLowerCase()} customers. Click “Next year”.`
      : fYear === 10 ? `<b>After 10 years</b> only ${fmt1(cur[0])} of the 100 are top customers and ${fmt1(cur[1])} bottom customers – ${fmt(cur[4], 0)} are lost. Enginius repeats this for every segment and year.`
      : `<b>Year ${fYear}:</b> ${fmt1(cur[0] + cur[1])} of 100 are active, ${fmt1(inactive)} inactive (lapsing, cold or lost).`;
  }
  onResize(drawFlow, $("#fChart"));
  drawFlow();
  // churn table (inactive share after 1, 3 and 10 years)
  const inact = (s, h) => { const e = Array(NS).fill(0); e[s] = 1; const p = pathFrom(e)[h]; return p[2] + p[3] + p[4]; };
  $("#churnTable").innerHTML = `<thead><tr><th>Starting segment</th><th class="num">Inactive after 1 year</th><th class="num">after 3 years</th><th class="num">after 10 years</th></tr></thead><tbody>` +
    [0, 1].map((s) => `<tr><td>${sw(s)}${D.segs[s]}</td>${[1, 3, 10].map((h) => `<td class="num">${pct(inact(s, h), 0)}</td>`).join("")}</tr>`).join("") + "</tbody>";

  /* ================= CLV per segment and customer equity ================= */
  function clvSeg(T = D.T, cost = null, i = D.i, H = D.horizon) {
    return [...Array(NS).keys()].map((s) => {
      const e = Array(NS).fill(0); e[s] = 1; const P = pathFrom(e, H, T);
      let v = 0;
      for (let t = 1; t <= H; t++) {
        v += P[t].reduce((a, x, k) => a + x * D.margin[k], 0) / (1 + i) ** t;
        if (cost) v -= P[t - 1].reduce((a, x, k) => a + x * cost[k], 0) / (1 + i) ** t;
      }
      return v;
    });
  }
  const BASE = clvSeg(), EQ = BASE.reduce((t, v, k) => t + v * D.customers[k], 0);
  $("#eqTable").innerHTML = `<thead><tr><th>Segment</th><th class="num">Customers</th><th class="num">CLV per customer (NOK)</th><th class="num">Segment value (M NOK)</th></tr></thead><tbody>` +
    D.segs.map((s, k) => `<tr><td>${sw(k)}${s}</td><td class="num">${fmt(D.customers[k])}</td><td class="num">${fmt(BASE[k])}</td><td class="num">${fmt(BASE[k] * D.customers[k] / 1e6, 2)}</td></tr>`).join("") +
    `<tr class="total"><td>All customers (customer equity)</td><td class="num">${fmt(D.customers.reduce((a, b) => a + b, 0))}</td><td></td><td class="num">${fmt(EQ / 1e6, 2)}</td></tr></tbody>`;

  /* ================= win-back mail: guess first, then sensitivity ================= */
  function winback(top, bot, cost) {
    const T = D.T.map((r) => r.slice()); T[2] = [top, bot, 0, 1 - top - bot, 0];
    const gross = clvSeg(T), net = clvSeg(T, [0, 0, cost, 0, 0]);
    const eqG = gross.reduce((t, v, k) => t + v * D.customers[k], 0), eqN = net.reduce((t, v, k) => t + v * D.customers[k], 0);
    const gain = eqG - EQ, pvCost = eqG - eqN;
    return { gross, net, gain, pvCost, roi: (gain - pvCost) / pvCost, eqN };
  }
  let wGuess = null;
  bindRange("wTop", updWb, (v) => pct(v, 1).replace(".0%", "%"));
  bindRange("wBot", updWb, (v) => pct(v, 1).replace(".0%", "%"));
  bindRange("wCost", updWb, (v) => v + " NOK");
  const wBtns = $$("[data-w]"), wGroup = presetGroup(wBtns);
  const BUCK = (roi) => (roi < 0 ? 0 : roi < 0.5 ? 1 : roi < 1.5 ? 2 : 3);
  wBtns.forEach((b) => b.addEventListener("click", () => {
    if (wGuess != null) return;
    wGuess = +b.dataset.w;
    const R = winback(D.winback.top, D.winback.bottom, D.winback.cost), ok = BUCK(R.roi) === wGuess;
    $("#wGuessRes").innerHTML = (ok ? "<b>Right.</b> " : "<b>Not quite.</b> ") +
      `The ROI is ${pct(R.roi, 0)}: the mail raises the value of the customer base by ${mnok(R.gain)} NOK before costs; the mails cost ${mnok(R.pvCost)} NOK in today’s value. Worth it – if the effect is real.`;
    $("#wGuess").classList.add("done"); wBtns.forEach((x) => (x.disabled = x !== b)); $("#wGuessReset").hidden = false; $("#wCtl").hidden = false;
    updWb();
  }));
  $("#wGuessReset").addEventListener("click", () => {
    wGuess = null; $("#wGuessRes").innerHTML = ""; $("#wGuess").classList.remove("done");
    wBtns.forEach((x) => (x.disabled = false)); wGroup.clear(); $("#wGuessReset").hidden = true; $("#wCtl").hidden = true;
    setR("wTop", D.winback.top); setR("wBot", D.winback.bottom); setR("wCost", D.winback.cost);
    updWb();
  });
  function updWb() {
    const box = $("#wChart");
    if (wGuess == null) {
      ["wGain", "wCostV", "wRoi"].forEach((id) => ($("#" + id).textContent = "?"));
      $("#wRoiS").textContent = "guess first"; box.innerHTML = ""; $("#wMsg").className = "msg"; $("#wMsg").innerHTML = "";
      return;
    }
    const top = +$("#wTop").value, bot = +$("#wBot").value, cost = +$("#wCost").value, R = winback(top, bot, cost);
    $("#wGain").textContent = mnok(R.gain); $("#wCostV").textContent = mnok(R.pvCost); $("#wRoi").textContent = pct(R.roi, 0);
    $("#wRoiS").textContent = `customer equity ${fmt(EQ / 1e6, 2)} → ${fmt(R.eqN / 1e6, 2)} M after costs`;
    const c = chart(box, { width: 520, height: 280, x: [-0.6, 3.6], y: [0, 3000], xTicks: [], ny: 3, yLabel: "CLV per customer (NOK)",
      aria: "CLV per customer without and with the win-back mail (net of mail costs): " + SHORTS.slice(0, 4).map((s, k) => `${s} ${fmt(BASE[k])} vs. ${fmt(R.net[k])}`).join("; ") + "." });
    const bw = (c.x(1) - c.x(0)) * 0.32;
    [0, 1, 2, 3].forEach((k) => {
      const x = c.x(k);
      [[BASE[k], "var(--pm-muted, #9aa8b6)", -1], [R.net[k], "var(--accent)", 1]].forEach(([v, col, side]) => {
        const xx = x + side * bw / 2 - bw / 2 + (side > 0 ? 2 : -2);
        el("rect", { x: xx, y: c.y(Math.max(v, 0)), width: bw, height: Math.abs(c.y(0) - c.y(Math.max(v, 0))), rx: 3, fill: col }, c.g);
        text(c.g, xx + bw / 2, c.y(Math.max(v, 0)) - 5 * c.sc, fmt(v, 0), { "text-anchor": "middle", class: "label" });
      });
      text(c.g, x, c.y(0) + 16 * c.sc + 2, SHORTS[k], { "text-anchor": "middle" });
    });
    const isBase = Math.abs(top - D.winback.top) < 1e-9 && Math.abs(bot - D.winback.bottom) < 1e-9 && cost === D.winback.cost;
    const s45 = winback(0.045, D.winback.bottom, D.winback.cost).roi;
    const m = $("#wMsg");
    m.className = "msg " + (R.roi >= 0 ? "" : "warn");
    m.innerHTML = (isBase
      ? `<b>Grey: today, blue: with the mail (net of its costs).</b> Lapsing customers gain most, but today’s top and bottom customers gain too – some of them will lapse later and then get the mail. With 4.5% instead of 5% comebacks to the top, the ROI drops to ${pct(s45, 0)}.`
      : `<b>ROI ${pct(R.roi, 0)}</b> with lapsing → top ${pct(top, 1)}, → bottom ${pct(bot, 1)} and ${cost} NOK per mail.` + (R.roi < 0 ? " The mail now destroys value." : "")) +
      " A few percentage points of extra comebacks decide the result – measure the effect with a random control group before rolling out.";
  }
  updWb();

  window.__clv = { BASE, EQ, wb: winback(D.winback.top, D.winback.bottom, D.winback.cost) };
});
