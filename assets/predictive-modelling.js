/* Topic 2 – Predictive modelling: interactive elements */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$, fmt, pct, signed, logistic, chart, el, path, text, bindRange, bindSeg, presetGroup } = MA;
  const B = { b0: -1.0025, days: -0.0196, visits: 0.0201, spend: 0.0021, campus: -0.1062, opens: 0.2065, letter: 0.9161 };
  const utility = (m) => B.b0 + B.days * m.days + B.visits * m.visits + B.spend * m.spend + B.campus * m.campus + B.opens * m.opens + B.letter * m.letter;
  const setRange = (id, v) => { const i = $("#" + id); i.value = v; i.dispatchEvent(new Event("input")); };
  const setSeg = (id, v) => $$(`#${id} button`).find((b) => b.dataset.v === String(v)).click();

  /* ---------- utility → probability calculator ---------- */
  const getCampus = bindSeg("mCampus", updM);
  const getLetter = bindSeg("mLetter", updM);
  ["mDays", "mVisits", "mSpend", "mOpens"].forEach((id) => bindRange(id, updM));
  function updM() {
    const m = { days: +$("#mDays").value, visits: +$("#mVisits").value, spend: +$("#mSpend").value, opens: +$("#mOpens").value, campus: +getCampus(), letter: +getLetter() };
    const U = utility(m), p = logistic(U);
    const U30 = U + 30 * B.days, p30 = logistic(U30);
    $("#mU").textContent = fmt(U, 3);
    $("#mP").textContent = pct(p);
    $("#mP30").textContent = pct(p30);
    $("#mD30").textContent = `${fmt(100 * (p30 - p), 1)} percentage points`;
    $("#mTable").innerHTML = `<thead><tr><th>Term</th><th class="num">Contribution to U</th></tr></thead><tbody>` +
      [["Intercept", B.b0], [`days: −0.0196 × ${m.days}`, B.days * m.days], [`visits: +0.0201 × ${m.visits}`, B.visits * m.visits],
       [`avg_spend: +0.0021 × ${m.spend}`, B.spend * m.spend], [`campus: −0.1062 × ${m.campus}`, B.campus * m.campus],
       [`app_opens: +0.2065 × ${m.opens}`, B.opens * m.opens], [`letter: +0.9161 × ${m.letter}`, B.letter * m.letter]]
        .map((r) => `<tr><td class="mono" style="font-size:.82rem">${r[0]}</td><td class="num">${signed(r[1], 3)}</td></tr>`).join("") +
      `<tr class="total"><td>Utility U</td><td class="num">${fmt(U, 3)}</td></tr><tr><td>p = 1 / (1 + exp(−U))</td><td class="num"><b>${pct(p)}</b></td></tr></tbody>`;
    // S-curve
    const c = chart($("#sChart"), { width: 560, height: 290, x: [-5, 5], y: [0, 1], xLabel: "utility U (log-odds)", yLabel: "probability of coming back", yFmt: (v) => fmt(100 * v, 0) + "%",
      aria: `S-curve from utility to probability. This member: utility ${fmt(U, 2)}, probability ${pct(p)}; 30 days later ${pct(p30)}.` });
    const pts = [];
    for (let u = -5; u <= 5.001; u += 0.1) pts.push([c.x(u), c.y(logistic(u))]);
    el("path", { d: path(pts), fill: "none", stroke: "var(--teal)", "stroke-width": 3 }, c.g);
    const cu = (u) => Math.max(-5, Math.min(5, u));
    el("line", { x1: c.x(cu(U)), x2: c.x(cu(U30)), y1: c.y(p) , y2: c.y(p), stroke: "var(--ink-3)", "stroke-dasharray": "3 3" }, c.g);
    el("line", { x1: c.x(cu(U30)), x2: c.x(cu(U30)), y1: c.y(p), y2: c.y(p30), stroke: "var(--bad)", "stroke-width": 2 }, c.g);
    el("circle", { cx: c.x(cu(U30)), cy: c.y(p30), r: 6, fill: "#fff", stroke: "var(--bad)", "stroke-width": 2 }, c.g);
    el("circle", { cx: c.x(cu(U)), cy: c.y(p), r: 7, fill: "var(--accent)" }, c.g);
    text(c.g, c.x(cu(U)) + 10, c.y(p) + (p > 0.5 ? 18 : -10), `p = ${pct(p)}`, { class: "label" });
    text(c.g, c.x(cu(U30)) - 8, c.y(p30) + (p30 > 0.5 ? 18 : -10), `+30 days: ${pct(p30)}`, { class: "label", "text-anchor": "end", fill: "var(--bad)" });
  }
  const MEMBERS = { ida: [35, 90, 60, 5, 1, 1], jonas: [70, 35, 75, 2, 0, 1] };
  presetGroup($$("[data-m]"), [$("#mDays"), $("#mVisits"), $("#mSpend"), $("#mOpens"), ...$$("#mCampus button"), ...$$("#mLetter button")]);
  $$("[data-m]").forEach((b) => b.addEventListener("click", () => {
    const v = MEMBERS[b.dataset.m];
    setRange("mDays", v[0]); setRange("mVisits", v[1]); setRange("mSpend", v[2]); setRange("mOpens", v[3]); setSeg("mCampus", v[4]); setSeg("mLetter", v[5]);
  }));
  updM();

  /* ---------- confusion matrix on the real calibration data ---------- */
  const W = window.KAFFEBUA_WINBACK;
  const idx = Object.fromEntries(W.cols.map((c, i) => [c, i]));
  const scored = W.rows.map((r) => {
    const m = { days: r[idx.days_since_visit], visits: r[idx.visits_last_year], spend: r[idx.avg_spend], campus: r[idx.campus], opens: r[idx.app_opens_4w], letter: r[idx.letter] };
    return { p: logistic(utility(m)), y: r[idx.spend_14d] > 0 ? 1 : 0 };
  });
  bindRange("thr", updCM, (v) => fmt(100 * v, 0) + "%");
  function updCM() {
    const t = +$("#thr").value;
    let tp = 0, fn = 0, fp = 0, tn = 0;
    scored.forEach((s) => { const pr = s.p >= t; if (s.y) pr ? tp++ : fn++; else pr ? fp++ : tn++; });
    const n = scored.length;
    $("#cm").innerHTML = `<thead><tr><th></th><th></th><th class="num" colspan="2" style="text-align:center">Predicted</th></tr>
      <tr><th></th><th></th><th style="text-align:center">1 (back)</th><th style="text-align:center">0 (not)</th></tr></thead>
      <tbody><tr><th rowspan="2" style="vertical-align:middle">Actual</th><th>1 (back)</th>
        <td style="text-align:center;background:var(--good-soft);font-weight:700">${tp}<br><small>true positive</small></td>
        <td style="text-align:center;background:var(--bad-soft)">${fn}<br><small>false negative</small></td></tr>
      <tr><th>0 (not)</th>
        <td style="text-align:center;background:var(--bad-soft)">${fp}<br><small>false positive</small></td>
        <td style="text-align:center;background:var(--good-soft);font-weight:700">${tn}<br><small>true negative</small></td></tr></tbody>`;
    $("#hit").textContent = pct((tp + tn) / n);
    $("#prec").textContent = tp + fp ? pct(tp / (tp + fp)) : "–";
    $("#rec").textContent = pct(tp / (tp + fn));
    // histogram
    const bins = 20, h1 = Array(bins).fill(0), h0 = Array(bins).fill(0);
    scored.forEach((s) => { const b = Math.min(bins - 1, Math.floor(s.p * bins)); (s.y ? h1 : h0)[b]++; });
    const maxH = Math.max(...h1.map((v, i) => v + h0[i]));
    const c = chart($("#hist"), { width: 560, height: 290, x: [0, 1], y: [0, maxH * 1.08], xLabel: "predicted probability of coming back", yLabel: "members", xFmt: (v) => fmt(100 * v, 0) + "%",
      aria: `Histogram of the 999 members by predicted probability, split into came back and did not come back. Cut-off at ${fmt(100 * t, 0)}%: ${tp + fp} members predicted to come back.` });
    const bw = c.x(1 / bins) - c.x(0);
    for (let i = 0; i < bins; i++) {
      const x = c.x(i / bins) + 1;
      el("rect", { x, y: c.y(h0[i]), width: bw - 2, height: c.y(0) - c.y(h0[i]), fill: "var(--ink-3)", opacity: 0.55 }, c.g);
      el("rect", { x, y: c.y(h0[i] + h1[i]), width: bw - 2, height: c.y(h0[i]) - c.y(h0[i] + h1[i]), fill: "var(--good)", opacity: 0.85 }, c.g);
    }
    el("line", { x1: c.x(t), x2: c.x(t), y1: c.m.t, y2: c.y(0), stroke: "var(--accent)", "stroke-width": 3 }, c.g);
    text(c.g, c.x(t) + 6, c.m.t + 12, "predict 1 →", { class: "label", fill: "var(--accent)" });
    text(c.g, c.x(t) - 6, c.m.t + 12, "← predict 0", { class: "label", fill: "var(--accent)", "text-anchor": "end" });
  }
  updCM();

  /* ---------- ranking by goal ---------- */
  const LIST = [[19, 94], [10, 93], [30, 87], [1, 85], [2, 83], [7, 81], [21, 81], [4, 78], [23, 77], [15, 74], [25, 74], [9, 72], [28, 66], [26, 51], [16, 48], [24, 45], [3, 37], [17, 25], [6, 7], [18, 5], [8, 4], [5, 0], [11, 0], [12, 0], [13, 0], [14, 0], [20, 0], [22, 0], [27, 0], [29, 0]];
  $("#rank").innerHTML = LIST.map(([id, p]) => `<div data-p="${p}">#${id}<b>${p}%</b></div>`).join("");
  const GOALS = {
    action: { pick: (p) => p >= 70, t: "<b>Maximize profitability.</b> If the goal is an immediate action (send a catalogue, a reactivation voucher, a donation request), the customers most likely to respond are the primary targets." },
    change: { pick: (p) => p >= 25 && p <= 75, t: "<b>Maximize marketing impact.</b> If the goal is to change behaviour, target the potential switchers around 50%: customers near the top would buy anyway, customers near 0% are lost causes. A change in a marketing variable moves the probability most around 50% (remember the S-curve)." },
  };
  function updGoal(g) {
    $$("#rank div").forEach((d) => d.classList.toggle("pick", GOALS[g].pick(+d.dataset.p)));
    $("#goalText").innerHTML = GOALS[g].t;
  }
  bindSeg("goal", updGoal);
  updGoal("action");

  /* ---------- expected net contribution ---------- */
  const getCost = bindSeg("eC", updE);
  bindRange("eP", updE, (v) => fmt(v, 2));
  bindRange("eS", updE, (v) => fmt(v, 0) + " NOK");
  bindRange("eM", updE, (v) => fmt(100 * v, 0) + "%");
  bindRange("eV", updE, (v) => fmt(v, 0) + " NOK");
  function updE() {
    const P = +$("#eP").value, S = +$("#eS").value, m = +$("#eM").value, v = +$("#eV").value, cost = +getCost();
    const val = m * S - v, ev = P * val, net = ev - cost;
    $("#eVal").textContent = fmt(val, 1);
    $("#eEV").textContent = fmt(ev, 1);
    $("#eNet").textContent = signed(net, 1);
    $("#eNetBox").className = "kpi " + (net > 0 ? "good" : "bad");
    $("#eDec").textContent = net > 0 ? "→ contact" : "→ do not contact";
    const c = chart($("#beChart"), { width: 560, height: 260, x: [0, 300], y: [0, 1], xLabel: "predicted spend Ŝ (NOK)", yLabel: "probability P", yFmt: (x) => fmt(100 * x, 0) + "%",
      aria: `Break-even curve: members above it are worth contacting. This member (P ${fmt(P, 2)}, Ŝ ${fmt(S, 0)} NOK) is ${net > 0 ? "above" : "below"} it.` });
    const pts = [];
    for (let s = 0; s <= 300; s += 2) { const vv = m * s - v; if (vv > 0) { const pb = cost / vv; if (pb <= 1) pts.push([c.x(s), c.y(pb)]); } }
    if (pts.length) {
      const area = [...pts, [pts[pts.length - 1][0], c.y(1)], [pts[0][0], c.y(1)]];
      el("path", { d: path(area) + "Z", fill: "var(--good-soft)" }, c.g);
      el("path", { d: path(pts), fill: "none", stroke: "var(--good)", "stroke-width": 2.5 }, c.g);
      text(c.g, c.x(280), c.y(0.92), "contact", { class: "label", "text-anchor": "end", fill: "var(--good)" });
    }
    el("circle", { cx: c.x(S), cy: c.y(P), r: 7, fill: net > 0 ? "var(--good)" : "var(--bad)", stroke: "#fff", "stroke-width": 2 }, c.g);
  }
  updE();

  /* ---------- persuadables matrix ---------- */
  const MX = {
    persuade: "<b>Persuadables</b> come back only because of the offer → the offer creates value. These are the members to target.",
    sure: "<b>Sure things</b> come back anyway → the contact cost is wasted, and they still use the voucher (25 NOK lost).",
    lost: "<b>Lost causes</b> do not come back, with or without the offer → the contact cost is wasted.",
    dnd: "<b>Do-not-disturbs</b> would come back, but the contact backfires (annoyed, switch off notifications) → avoid.",
  };
  $$("#matrix .cell").forEach((c) => c.addEventListener("click", () => {
    $$("#matrix .cell").forEach((x) => { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
    c.classList.add("on");
    c.setAttribute("aria-pressed", "true");
    $("#matrixText").innerHTML = MX[c.dataset.k];
  }));
  $("#matrixText").innerHTML = "Our model predicts P(come back | offer). It cannot tell sure things from persuadables.";

  /* ---------- incremental value ---------- */
  ["iPo", "iPn"].forEach((id) => bindRange(id, updI, (v) => fmt(v, 2)));
  bindRange("iS", updI, (v) => fmt(v, 0) + " NOK");
  function updI() {
    const po = +$("#iPo").value, pn = +$("#iPn").value, S = +$("#iS").value;
    const withL = po * (0.6 * S - 25) - 12, without = pn * 0.6 * S, inc = withL - without;
    $("#incTable").innerHTML = `<tbody>
      <tr><td>With letter</td><td class="mono" style="font-size:.82rem">${fmt(po, 2)} × (${fmt(0.6 * S, 1)} − 25) − 12</td><td class="num">${fmt(withL, 2)}</td></tr>
      <tr><td>Without offer</td><td class="mono" style="font-size:.82rem">${fmt(pn, 2)} × ${fmt(0.6 * S, 1)}</td><td class="num">${fmt(without, 2)}</td></tr>
      <tr class="total"><td>Incremental</td><td></td><td class="num ${inc > 0 ? "pos" : "neg"}">${signed(inc, 2)} NOK</td></tr></tbody>`;
    const m = $("#incMsg");
    m.className = "msg " + (inc > 0 ? "good" : "bad");
    m.innerHTML = inc > 0 ? "The letter creates value for this member – contact." : (withL > 0 ? "<b>Careful:</b> the expected net contribution <em>with</em> the letter is positive, but the member would come back anyway – the letter destroys value. The member most likely to come back may not be the best target." : "The letter does not pay off for this member.");
  }
  const INC = { ida: [0.89, 0.7, 150], jonas: [0.45, 0.15, 140] };
  presetGroup($$("[data-inc]"), [$("#iPo"), $("#iPn"), $("#iS")]);
  $$("[data-inc]").forEach((b) => b.addEventListener("click", () => {
    const v = INC[b.dataset.inc];
    setRange("iPo", v[0]); setRange("iPn", v[1]); setRange("iS", v[2]);
  }));
  updI();

  /* ---------- letter or push: guess first ---------- */
  const chBtns = $$("[data-ch]");
  const chGroup = presetGroup(chBtns);
  chBtns.forEach((b) => b.addEventListener("click", () => {
    if (!$("#chRes").hidden) return;
    const right = b.dataset.ch === "push";
    $("#chVerdict").innerHTML = right
      ? "<b>Right – push earns 1 524 NOK more.</b> Each push costs so little that almost every member is worth one."
      : "<b>Push earns 1 524 NOK more.</b> The letter works better per member, but at 12 NOK only about half the members are worth one.";
    $("#chRes").hidden = false;
    $("#chGuess").classList.add("done");
    chBtns.forEach((x) => (x.disabled = x !== b));
    $("#chGuessReset").hidden = false;
  }));
  $("#chGuessReset").addEventListener("click", () => {
    $("#chRes").hidden = true;
    $("#chGuess").classList.remove("done");
    chBtns.forEach((x) => (x.disabled = false));
    chGroup.clear();
    $("#chGuessReset").hidden = true;
  });
});
