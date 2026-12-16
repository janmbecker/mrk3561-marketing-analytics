/* Shared helpers: layout, quizzes, statistics, small SVG charts */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- number formatting ---------- */
  const nf = (d) => new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  function fmt(x, d = 0) {
    if (!isFinite(x)) return "–";
    return nf(d).format(x).replace(/,/g, " ").replace(/^-/, "−");
  }
  const pct = (x, d = 1) => fmt(100 * x, d) + "%";
  const signed = (x, d = 0) => (x >= 0 ? "+" : "") + fmt(x, d);

  /* ---------- site header & footer ---------- */
  const TOPICS = [
    { n: 1, slug: "market-response", short: "Market response" },
    { n: 2, slug: "predictive-modelling", short: "Predictive modelling" },
    { n: 3, slug: "segmentation", short: "Segmentation" },
    { n: 4, slug: "perceptual-mapping", short: "Perceptual mapping" },
    { n: 5, slug: "clv", short: "Customer lifetime value" },
  ];
  function layout() {
    const root = document.body.dataset.root || "";
    const page = document.body.dataset.page || "home";
    const header = document.createElement("header");
    header.className = "site-header";
    header.innerHTML = `<div class="inner">
      <a class="brand" href="${root}index.html"><span class="logo">MA</span>
        <span>Marketing Analytics<small>MRK 3561 · BI Norwegian Business School</small></span></a>
      <nav class="site-nav" aria-label="Topics">
        <a href="${root}index.html" class="${page === "home" ? "active" : ""}">Home</a>
        ${TOPICS.map((t) => `<a href="${root}topics/${t.slug}.html" class="${page === t.slug ? "active" : ""}">${t.n} · ${t.short}</a>`).join("")}
      </nav></div>`;
    const main = document.createElement("main");
    main.id = "main";
    main.tabIndex = -1;
    Array.from(document.body.children).filter((n) => n.tagName !== "SCRIPT").forEach((n) => main.append(n));
    document.body.prepend(main);
    document.body.prepend(header);
    const act = header.querySelector(".site-nav a.active");
    const nav = header.querySelector(".site-nav");
    if (act && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = act.offsetLeft - 16;
    const skip = document.createElement("a");
    skip.className = "skip-link";
    skip.href = "#main";
    skip.textContent = "Skip to content";
    document.body.prepend(skip);
    const footer = document.createElement("footer");
    footer.className = "site-footer";
    footer.innerHTML = `<div class="wrap inner">
      <span>MRK 3561 Marketing Analytics · BI Norwegian Business School · Spring 2027</span>
      <span>Kaffebua is a fictitious café chain used as the running example. Slides, data and work requirements are on Canvas.</span>
    </div>`;
    document.body.append(footer);
  }

  /* ---------- quizzes ----------
     <div class="quiz" data-mode="single|multi"> <button class="opt" data-correct data-why="…">…</button> … </div> */
  function initQuizzes() {
    $$(".quiz").forEach((q) => {
      const mode = q.dataset.mode || "single";
      const opts = $$(".opt", q);
      opts.forEach((o, i) => {
        const why = o.dataset.why ? `<span class="why">${o.dataset.why}</span>` : "";
        o.innerHTML = `<span class="letter">${String.fromCharCode(65 + i)}</span><span>${o.innerHTML}${why}</span>`;
      });
      let fb = $(".feedback", q);
      if (!fb) { fb = document.createElement("div"); fb.className = "feedback"; q.append(fb); }
      fb.setAttribute("role", "status");
      opts.forEach((o) => { o.type = "button"; o.setAttribute("aria-pressed", "false"); });
      const reveal = () => {
        let allRight = true;
        opts.forEach((o) => {
          const c = o.hasAttribute("data-correct");
          const s = o.classList.contains("sel");
          o.classList.add("revealed");
          o.setAttribute("aria-pressed", String(s));
          o.classList.remove("right", "wrong");
          if (c) o.classList.add("right");
          else if (s) o.classList.add("wrong");
          if (c !== s) allRight = false;
        });
        fb.className = "feedback " + (allRight ? "good" : "bad");
        fb.textContent = allRight ? "Correct!" : (q.dataset.hint || "Not quite – the correct answers are highlighted in green.");
      };
      if (mode === "single") {
        opts.forEach((o) => o.addEventListener("click", () => {
          opts.forEach((x) => x.classList.remove("sel"));
          o.classList.add("sel");
          reveal();
        }));
      } else {
        opts.forEach((o) => o.addEventListener("click", () => {
          if (q.classList.contains("checked")) return;
          o.classList.toggle("sel");
          o.setAttribute("aria-pressed", String(o.classList.contains("sel")));
        }));
        const row = document.createElement("div");
        row.className = "btn-row";
        row.innerHTML = `<button class="btn small">Check answer</button><button class="btn ghost small">Reset</button>`;
        fb.before(row);
        const [chk, rst] = $$("button", row);
        chk.addEventListener("click", () => { q.classList.add("checked"); reveal(); });
        rst.addEventListener("click", () => {
          q.classList.remove("checked");
          opts.forEach((o) => { o.classList.remove("sel", "right", "wrong", "revealed"); o.setAttribute("aria-pressed", "false"); });
          fb.textContent = "";
        });
      }
    });
  }

  /* sorter: <div class="sorter" data-choices="A|B"> <div class="item" data-answer="A" data-why="…">text</div> */
  function initSorters() {
    $$(".sorter").forEach((s) => {
      const choices = s.dataset.choices.split("|");
      const items = $$(".item", s);
      const score = document.createElement("div");
      score.className = "score";
      score.setAttribute("role", "status");
      items.forEach((it) => {
        const txt = it.innerHTML;
        it.innerHTML = `<div class="text">${txt}</div><div class="choices">${choices.map((c) => `<button type="button">${c}</button>`).join("")}</div>${`<div class="why"><b class="verdict"></b> ${it.dataset.why || ""}</div>`}`;
        $$(".choices button", it).forEach((b) => b.addEventListener("click", () => {
          if (it.classList.contains("done")) return;
          const ok = b.textContent === it.dataset.answer;
          it.classList.add("done", ok ? "right" : "wrong");
          b.classList.add("picked", ok ? "ok" : "no");
          b.setAttribute("aria-pressed", "true");
          $(".verdict", it).textContent = ok ? "Correct." : `Not quite – the answer is “${it.dataset.answer}”.`;
          if (!ok) $$(".choices button", it).find((x) => x.textContent === it.dataset.answer).classList.add("answer");
          update();
        }));
      });
      const reset = document.createElement("button");
      reset.className = "btn ghost small";
      reset.textContent = "Try again";
      reset.addEventListener("click", () => {
        items.forEach((it) => { it.classList.remove("done", "right", "wrong"); $$(".choices button", it).forEach((b) => { b.className = ""; b.removeAttribute("aria-pressed"); }); $(".verdict", it).textContent = ""; });
        update();
      });
      const row = document.createElement("div");
      row.className = "btn-row";
      row.append(reset);
      s.append(score, row);
      function update() {
        const done = items.filter((i) => i.classList.contains("done")).length;
        const right = items.filter((i) => i.classList.contains("right")).length;
        score.textContent = done ? `${right} of ${done} correct${done === items.length ? (right === items.length ? " – well done!" : "") : ` · ${items.length - done} to go`}` : "";
      }
    });
  }

  /* ---------- statistics ---------- */
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function betacf(a, b, x) {
    const MAXIT = 200, EPS = 3e-14, FPMIN = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function ibeta(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  /** two-sided p-value of a t statistic */
  const tPvalue = (t, df) => ibeta(df / 2, 0.5, df / (df + t * t));

  /** OLS with intercept. X: array of rows (no intercept column). Returns null + reason on failure. */
  function ols(y, X, names) {
    const n = y.length, k = X[0].length + 1;
    // zero-variance check
    for (let j = 0; j < k - 1; j++) {
      const col = X.map((r) => r[j]);
      if (Math.max(...col) === Math.min(...col)) return { error: "constant", variable: names[j] };
    }
    const Z = X.map((r) => [1, ...r]);
    const XtX = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => Z.reduce((s, r) => s + r[i] * r[j], 0)));
    const Xty = Array.from({ length: k }, (_, i) => Z.reduce((s, r, t) => s + r[i] * y[t], 0));
    // Gauss-Jordan inverse with pivot check
    const A = XtX.map((r, i) => [...r, ...Array.from({ length: k }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < k; c++) {
      let p = c;
      for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      const scale = Math.max(...XtX[c].map(Math.abs));
      if (Math.abs(A[p][c]) < 1e-9 * scale) return { error: "collinear", variable: names[c - 1] };
      [A[c], A[p]] = [A[p], A[c]];
      const piv = A[c][c];
      for (let j = 0; j < 2 * k; j++) A[c][j] /= piv;
      for (let r = 0; r < k; r++) if (r !== c) {
        const f = A[r][c];
        if (f) for (let j = 0; j < 2 * k; j++) A[r][j] -= f * A[c][j];
      }
    }
    const inv = A.map((r) => r.slice(k));
    const b = inv.map((r) => r.reduce((s, v, j) => s + v * Xty[j], 0));
    const yhat = Z.map((r) => r.reduce((s, v, j) => s + v * b[j], 0));
    const ybar = y.reduce((s, v) => s + v, 0) / n;
    const sse = y.reduce((s, v, i) => s + (v - yhat[i]) ** 2, 0);
    const sst = y.reduce((s, v) => s + (v - ybar) ** 2, 0);
    const df = n - k;
    const s2 = sse / df;
    // collinearity sanity check: absurd standard errors means near-singular design
    const se = inv.map((r, i) => Math.sqrt(Math.max(0, s2 * r[i])));
    const t = b.map((v, i) => v / se[i]);
    const p = t.map((v) => tPvalue(Math.abs(v), df));
    return { b, se, t, p, r2: 1 - sse / sst, n, df, sigma: Math.sqrt(s2), yhat };
  }

  const logistic = (u) => 1 / (1 + Math.exp(-u));

  /* ---------- SVG chart helper ---------- */
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  }
  function niceTicks(lo, hi, n = 5) {
    const span = hi - lo, step0 = span / n;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= n) || 10 * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }
  /** Creates a chart frame. Returns {svg, g, x, y, W, H} where x,y map data→pixels. */
  function chart(container, o) {
    container.innerHTML = "";
    const W = o.width || 640;
    let H = o.height || 360;
    // viewBox units are scaled down on narrow screens: grow text and margins so labels stay ~12px
    const cw = container.clientWidth || W;
    const k = Math.max(1, W / cw);
    const sc = k > 1.15 ? k : 1;
    const m = Object.assign({ t: 16, r: 18, b: 44, l: 58 }, o.margin || {});
    const fs = sc > 1 ? 12.5 * sc : 11, fl = sc > 1 ? 13 * sc : 12;
    const narrow = sc > 1.4;
    if (sc > 1) { const g2 = Math.min(sc * 0.8, 2.1); m.l *= g2; m.b *= g2; m.t *= Math.min(sc, 1.6); m.r *= 1.2; }
    if (narrow) {
      H = Math.round(H * Math.min(sc * 0.75, 1.7));          // taller aspect on phones
      if (o.yLabel) m.t += fl * 1.6;                          // room for a horizontal y title
      m.b = Math.max(m.b, fs * (o.xLabel ? 2.9 : 1.8));
      const ml = o.margin && o.margin.l;
      if (!ml || (ml >= 40 && ml < 100)) m.l = fs * 2.6 + 10 * sc;   // fit tick labels only
      else if (ml < 40) m.l = ml * sc;                                 // chart without tick labels
    }
    const aria = o.aria || (o.yLabel && o.xLabel ? `Chart of ${o.yLabel} by ${o.xLabel}. The values are shown in the panel next to it.` : "Illustrative chart");
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": aria }, container);
    svg.style.setProperty("--fs", fs + "px");
    svg.style.setProperty("--fl", fl + "px");
    if (sc > 1.4) { o = Object.assign({ nx: 4, ny: 4 }, o, { nx: Math.min(o.nx || 4, 4), ny: Math.min(o.ny || 4, 4) }); }
    const x = (v) => m.l + ((v - o.x[0]) / (o.x[1] - o.x[0])) * (W - m.l - m.r);
    const y = (v) => H - m.b - ((v - o.y[0]) / (o.y[1] - o.y[0])) * (H - m.t - m.b);
    const grid = el("g", { class: "grid" }, svg);
    const axis = el("g", { class: "axis" }, svg);
    const xt = o.xTicks || niceTicks(o.x[0], o.x[1], o.nx || 6);
    const yt = o.yTicks || niceTicks(o.y[0], o.y[1], o.ny || 5);
    yt.forEach((v) => {
      el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, grid);
      const t = el("text", { x: m.l - 8 * sc, y: y(v) + 4 * sc, "text-anchor": "end" }, axis);
      t.textContent = (o.yFmt || ((v) => fmt(v, 0)))(v);
    });
    xt.forEach((v) => {
      const t = el("text", { x: x(v), y: H - m.b + 16 * sc + 2, "text-anchor": "middle" }, axis);
      t.textContent = (o.xFmt || ((v) => fmt(v, 0)))(v);
    });
    el("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, axis);
    if (o.xLabel) { const t = el("text", { x: (m.l + W - m.r) / 2, y: H - 4 * sc, "text-anchor": "middle", class: "label" }, svg); t.textContent = o.xLabel; }
    if (o.yLabel && narrow) { const t = el("text", { x: 4, y: fl * 1.1, "text-anchor": "start", class: "label" }, svg); t.textContent = "↑ " + o.yLabel; }
    else if (o.yLabel) { const lx = 14 * sc; const t = el("text", { x: lx, y: (m.t + H - m.b) / 2, "text-anchor": "middle", class: "label", transform: `rotate(-90 ${lx} ${(m.t + H - m.b) / 2})` }, svg); t.textContent = o.yLabel; }
    const g = el("g", {}, svg);
    return { svg, g, x, y, W, H, m, sc };
  }
  function path(pts) { return pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(""); }
  function text(parent, x, y, str, attrs = {}) { const t = el("text", Object.assign({ x, y }, attrs), parent); t.textContent = str; return t; }

  /** binds a range input to its <output> and a callback */
  function bindRange(id, cb, f = (v) => v) {
    const inp = document.getElementById(id);
    const out = document.querySelector(`output[for="${id}"]`);
    const upd = () => { if (out) out.textContent = f(+inp.value); cb && cb(); };
    inp.addEventListener("input", upd);
    upd();
    return inp;
  }
  /** segmented control: <div class="seg" id=…><button data-v=…> */
  function bindSeg(id, cb) {
    const s = document.getElementById(id);
    const btns = $$("button", s);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("on");
      b.setAttribute("aria-pressed", "true");
      s.dataset.value = b.dataset.v;
      cb && cb(b.dataset.v);
    }));
    const on = btns.find((b) => b.classList.contains("on")) || btns[0];
    btns.forEach((x) => { x.type = "button"; x.setAttribute("aria-pressed", x === on ? "true" : "false"); });
    if (!s.hasAttribute("role")) s.setAttribute("role", "group");
    on.classList.add("on");
    s.dataset.value = on.dataset.v;
    return () => s.dataset.value;
  }

  window.MA = { $, $$, fmt, pct, signed, ols, tPvalue, logistic, chart, el, path, text, niceTicks, bindRange, bindSeg };

  document.addEventListener("DOMContentLoaded", () => {
    layout();
    initQuizzes();
    initSorters();
    let lastW = window.innerWidth, t;
    window.addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (Math.abs(window.innerWidth - lastW) < 40) return;
        lastW = window.innerWidth;
        $$("input[type=range]").forEach((i) => i.dispatchEvent(new Event("input")));
        $$("select").forEach((i) => i.dispatchEvent(new Event("change")));
      }, 200);
    });
  });
})();
