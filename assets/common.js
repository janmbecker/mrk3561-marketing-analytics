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
    { n: 1, slug: "market-response", short: "Market response", long: "Market response models" },
    { n: 2, slug: "predictive-modelling", short: "Predictive", long: "Predictive modelling" },
    { n: 3, slug: "segmentation", short: "Segmentation", long: "Segmentation" },
    { n: 4, slug: "perceptual-mapping", short: "Perceptual maps", long: "Perceptual mapping" },
    { n: 5, slug: "clv", short: "CLV", long: "Customer lifetime value" },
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
        ${TOPICS.map((t) => `<a href="${root}topics/${t.slug}.html" class="${page === t.slug ? "active" : ""}" title="${t.long}"${page === t.slug ? ' aria-current="page"' : ""}>${t.n} · ${t.short}</a>`).join("")}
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
      <span>MRK 3561 Marketing Analytics · BI Norwegian Business School</span>
      <span>Kaffebua is a fictitious café chain used as the running example. Slides, data and work requirements are on Canvas.</span>
    </div>`;
    document.body.append(footer);
    stepRail();
  }

  /* slim sticky rail that shows the four steps of a topic page and highlights the current one */
  function stepRail() {
    const links = $$(".topic-hero .steps a.step");
    if (!links.length) return;
    const rail = document.createElement("nav");
    rail.className = "step-rail";
    rail.setAttribute("aria-label", "Steps on this page");
    rail.innerHTML = `<div class="wrap">${links.map((a) => `<a href="${a.getAttribute("href")}"><span class="n">${$(".n", a).textContent}</span>${$("b", a).textContent}</a>`).join("")}</div>`;
    $(".topic-hero").after(rail);
    document.body.classList.add("has-rail");
    const items = $$("a", rail);
    const secs = items.map((a) => document.querySelector(a.getAttribute("href")));
    const setTop = () => document.documentElement.style.setProperty("--hdr", $(".site-header").offsetHeight + "px");
    setTop();
    window.addEventListener("resize", setTop);
    const upd = () => {
      const y = rail.getBoundingClientRect().bottom + 40;
      let cur = -1;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= y) cur = i; });
      const last = secs[secs.length - 1];
      if (cur === secs.length - 1 && last.getBoundingClientRect().bottom < y) cur = -1;
      items.forEach((a, i) => { a.classList.toggle("on", i === cur); if (i === cur) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });

    };
    let raf;
    window.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }

  /* ---------- glossary: <span class="term" data-t="r2">R²</span> becomes a small toggletip ---------- */
  const GLOSSARY = {
    b: "Coefficient (estimate): the change in the outcome when this predictor rises by one unit, holding the other predictors constant.",
    ols: "Ordinary least squares: the standard way to fit a regression line – it picks the coefficients that make the squared prediction errors as small as possible.",
    se: "Standard error: how much the estimate would vary from sample to sample. Enginius calls it “standard deviation”.",
    t: "t value = estimate / standard error. Far from 0 (roughly beyond ±2) means significant at 5%.",
    p: "p value: how likely an estimate this far from 0 would be if the true effect were 0. Below 0.05 → “significant at 5%”.",
    ci: "95% confidence interval: the range of effect sizes that are compatible with the data. If it includes 0, the effect is not significant.",
    r2: "R²: the share of the variation in the outcome that the model explains (0 to 1). A relative measure of fit.",
    sd: "Residual standard deviation: the typical size of a prediction error, in the outcome’s own units (here cups).",
    eps: "Elasticity ε: the % change in the outcome for a 1% change in the driver. Unit-free, so drivers can be compared.",
    u: "Utility (log-odds): the linear part of the logistic model, b₀ + b₁x₁ + … . It can be any number; the S-curve turns it into a probability.",
    hit: "Hit rate: the share of members whose response the model predicted correctly (true positives + true negatives) / all.",
    prec: "Precision: of the members predicted to come back, the share that actually came back.",
    rec: "Recall: of the members who actually came back, the share the model predicted correctly.",
    cutoff: "Cut-off: members with a predicted probability at or above it are classified as “will come back” (1).",
    dist: "Distance: how different two customers are on the segmentation variables. Euclidean distance = straight-line distance, √(Δx₁² + Δx₂² + …).",
    wss: "Within-segment sum of squares: the squared distances of all members to their segment centre, added up. Lower = more homogeneous segments.",
    mnl: "Multinomial logit: logistic regression with more than two outcomes. Each segment gets a utility; p(segment) = exp(U) / sum of exp(U) over all segments.",
    baseline: "Baseline segment: the segment whose coefficients are fixed at 0. Every other coefficient compares a segment with it; a different baseline changes the coefficients, not the probabilities.",
    hitseg: "Hit rate: the share of members whose predicted segment (highest probability) equals their segment from the cluster analysis.",
    chance: "Chance level: the hit rate of always predicting the largest segment (here study campers, 124 of 400 = 31%). A useful model must beat it clearly.",
    frame: "Frame of reference: the set of competitors customers compare the brand with. It decides which brands go on the map.",
    pod: "Point of difference: an attribute on which customers should see the brand as different (and better). It must be relevant, credible, deliverable and hard to copy.",
    pop: "Point of parity: an attribute on which the brand only needs to match competitors – a basic requirement of the category.",
    mds: "Multidimensional scaling: places brands on a map so that the distances match their (dis)similarities as well as possible. The axes have no names.",
    pca: "Principal component analysis: turns many correlated attributes into a few uncorrelated dimensions (principal components) that keep as much of the variance as possible.",
    varexp: "Variance explained: the share of the information (variance) in the standardized attribute table that a dimension keeps. The shares of all dimensions add up to 100%.",
    loading: "Loading: the correlation of an attribute with a dimension (−1 to 1). Large absolute loadings (about 0.6 and more) name the dimension.",
    prefvec: "Preference vector: the direction on the map in which a segment’s preference increases (vector model: more is always better). Estimated by regressing preferences on the map coordinates.",
    clv: "Customer lifetime value: today’s value of all future margins of a customer, accounting for retention and discounting.",
    cac: "Customer acquisition cost: total acquisition spending / number of new customers won.",
    ret: "Retention rate: the share of customers who stay from one year to the next (1 − churn rate).",
    disc: "Discounting: dividing a future cash flow by (1 + i)^t, so that it is expressed in today’s money. i is the discount rate, t the number of years.",
    roi: "Return on investment: (incremental value − cost) / cost. Only value that would not have come without the activity counts.",
    roas: "Return on ad spend: revenue from ads / ad spending. Revenue, not margin, and no future value.",
    trans: "Transition matrix: for each segment, the shares of customers who are in each segment one period later. Rows sum to 100%.",
    equity: "Customer equity: the value of all customers together (CLV × customers, summed over segments) – the customer base as an asset.",
  };
  let tipN = 0;
  function initTerms(root = document) {
    $$(".term[data-t]", root).forEach((t) => {
      const def = GLOSSARY[t.dataset.t];
      if (!def || t.dataset.ready) return;
      t.dataset.ready = "1";
      const id = "tip" + ++tipN;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = t.textContent.trim().length <= 2 ? "term sym" : "term";
      btn.innerHTML = t.innerHTML;
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", id);
      const tip = document.createElement("span");
      tip.className = "tip";
      tip.id = id;
      tip.setAttribute("role", "tooltip");
      tip.textContent = def;
      tip.hidden = true;
      const wrap = document.createElement("span");
      wrap.className = "term-wrap";
      wrap.append(btn, tip);
      t.replaceWith(wrap);
      const show = (on) => {
        tip.hidden = !on;
        btn.setAttribute("aria-expanded", String(on));
        if (on) {
          tip.style.left = ""; tip.classList.remove("flip");
          const r = tip.getBoundingClientRect();
          if (r.right > window.innerWidth - 8) tip.style.left = `${Math.min(0, window.innerWidth - 8 - r.right)}px`;
          if (r.left < 8) tip.style.left = `${8 - r.left + (parseFloat(tip.style.left) || 0)}px`;
        }
      };
      btn.addEventListener("click", (e) => { e.stopPropagation(); show(tip.hidden); });
      btn.addEventListener("mouseenter", () => show(true));
      wrap.addEventListener("mouseleave", () => show(false));
      btn.addEventListener("blur", () => show(false));
      btn.addEventListener("keydown", (e) => { if (e.key === "Escape") show(false); });
    });
  }
  document.addEventListener("click", () => $$(".tip").forEach((t) => { t.hidden = true; t.previousElementSibling.setAttribute("aria-expanded", "false"); }));

  /* ---------- preset buttons behave as a toggle group ----------
     presetGroup(buttons, inputs): the clicked preset becomes the filled, pressed button;
     any manual change of the watched inputs (a user event) clears the selection. */
  function presetGroup(buttons, inputs = []) {
    const set = (b) => buttons.forEach((x) => {
      const on = x === b;
      x.classList.toggle("ghost", !on);
      x.setAttribute("aria-pressed", String(on));
    });
    buttons.forEach((b) => { b.type = "button"; b.addEventListener("click", () => set(b)); });
    set(buttons.find((b) => !b.classList.contains("ghost")) || null);
    inputs.forEach((i) => {
      if (!i) return;
      const ev = i.tagName === "INPUT" && i.type !== "checkbox" ? "input" : "click";
      i.addEventListener(i.type === "checkbox" ? "change" : ev, (e) => { if (e.isTrusted) set(null); });
    });
    return { set, clear: () => set(null) };
  }

  /* ---------- progress kept between visits (quizzes and sorters) ---------- */
  const store = {
    key: (k) => `mrk3561:${document.body.dataset.page}:${k}`,
    // lecture mode: the class always starts clean and nothing is saved
    get(k) { if (lec.on) return null; try { return JSON.parse(localStorage.getItem(this.key(k))); } catch (e) { return null; } },
    set(k, v) { if (lec.on) return; try { localStorage.setItem(this.key(k), JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(this.key(k)); } catch (e) { /* ignore */ } },
  };

  /* ---------- quizzes ----------
     <div class="quiz" data-mode="single|multi"> <button class="opt" data-correct data-why="…">…</button> … </div> */
  function initQuizzes() {
    $$(".quiz").forEach((q, qi) => {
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
      const save = () => store.set(`quiz${qi}`, { sel: opts.map((o) => o.classList.contains("sel")), checked: q.classList.contains("checked") || mode === "single" });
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
          save();
        }));
      } else {
        opts.forEach((o) => o.addEventListener("click", () => {
          if (q.classList.contains("checked")) return;
          o.classList.toggle("sel");
          o.setAttribute("aria-pressed", String(o.classList.contains("sel")));
        }));
        const row = document.createElement("div");
        row.className = "btn-row";
        row.innerHTML = `<button class="btn small">Check answer</button><button class="btn ghost small" data-reset>Reset</button>`;
        fb.before(row);
        const [chk, rst] = $$("button", row);
        chk.addEventListener("click", () => { q.classList.add("checked"); reveal(); save(); });
        rst.addEventListener("click", () => {
          q.classList.remove("checked");
          opts.forEach((o) => { o.classList.remove("sel", "right", "wrong", "revealed"); o.setAttribute("aria-pressed", "false"); });
          fb.textContent = "";
          fb.className = "feedback";
          store.del(`quiz${qi}`);
        });
      }
      const saved = store.get(`quiz${qi}`);
      if (saved && saved.sel && saved.sel.length === opts.length && saved.sel.some(Boolean)) {
        opts.forEach((o, i) => { o.classList.toggle("sel", saved.sel[i]); o.setAttribute("aria-pressed", String(saved.sel[i])); });
        if (saved.checked) { q.classList.add("checked"); reveal(); }
      }
    });
  }

  /* sorter: <div class="sorter" data-choices="A|B"> <div class="item" data-answer="A" data-why="…">text</div> */
  function initSorters() {
    $$(".sorter").forEach((s, si) => {
      const choices = s.dataset.choices.split("|");
      const items = $$(".item", s);
      const score = document.createElement("div");
      score.className = "score";
      score.setAttribute("role", "status");
      items.forEach((it) => {
        const txt = it.innerHTML;
        it.innerHTML = `<div class="text">${txt}</div><div class="choices" role="group">${choices.map((c) => `<button type="button" data-c="${c}">${c}</button>`).join("")}</div><div class="why"><div><b class="verdict"></b> ${it.dataset.why || ""}</div></div>`;
        const label = $(".text", it).textContent.trim().replace(/\s+/g, " ");
        $(".choices", it).setAttribute("aria-label", label);
        $$(".choices button", it).forEach((b) => b.setAttribute("aria-label", `${b.dataset.c}: ${label}`));
        $$(".choices button", it).forEach((b) => b.addEventListener("click", () => {
          if (it.classList.contains("done")) return;
          const ok = b.textContent === it.dataset.answer;
          it.classList.add("done", ok ? "right" : "wrong");
          b.classList.add("picked", ok ? "ok" : "no");
          b.setAttribute("aria-pressed", "true");
          $(".verdict", it).textContent = ok ? "Correct." : `Not quite – the answer is “${it.dataset.answer}”.`;
          if (!ok) $$(".choices button", it).find((x) => x.textContent === it.dataset.answer).classList.add("answer");
          update();
          store.set(`sorter${si}`, items.map((x) => { const pb = $(".picked", x); return pb ? pb.dataset.c : null; }));
        }));
      });
      const reset = document.createElement("button");
      reset.className = "btn ghost small";
      reset.textContent = "Try again";
      reset.dataset.reset = "";
      reset.addEventListener("click", () => {
        items.forEach((it) => { it.classList.remove("done", "right", "wrong"); $$(".choices button", it).forEach((b) => { b.className = ""; b.removeAttribute("aria-pressed"); }); $(".verdict", it).textContent = ""; });
        update();
        store.del(`sorter${si}`);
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
      const saved = store.get(`sorter${si}`);
      if (Array.isArray(saved) && saved.length === items.length) {
        s.classList.add("restoring");
        saved.forEach((c, i) => { if (c) { const b = $$(".choices button", items[i]).find((x) => x.dataset.c === c); if (b) b.click(); } });
        requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove("restoring")));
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
    let fs = sc > 1 ? 12.5 * sc : 11, fl = sc > 1 ? 13 * sc : 12;
    if (lec.on) { fs *= 1.3; fl *= 1.3; m.l *= 1.3; m.b *= 1.3; m.t *= 1.2; }   // projector: bigger chart text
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


  /* ---------- lecture view (lecturer only) ----------
     Open once with ?lecture=<key>: the key is checked against its hash, removed from the
     address bar and remembered on this computer. After that, ?lecture or the L key opens it.
     One screen per .widget (and per [data-screen]); ← → / Page Up/Down / clicker navigate,
     1–4 jump to a step, R resets the screen, Esc leaves. */
  const LEC_HASH = "010f07bbe905ccf76588343707a44e999d1d1a54448690aa3883ed8f72452601";
  const LEC_FLAG = "mrk3561:lecturer";
  const lec = { on: false, i: 0, screens: [], bar: null };
  const isLecturer = () => { try { return localStorage.getItem(LEC_FLAG) === LEC_HASH; } catch (e) { return false; } };
  async function sha256(t) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  /** resolves true when this visit should open in lecture view */
  async function lectureWanted() {
    const q = new URLSearchParams(location.search);
    if (!q.has("lecture")) return false;
    const key = q.get("lecture");
    if (key && crypto.subtle) {
      try {
        if ((await sha256(key)) === LEC_HASH) localStorage.setItem(LEC_FLAG, LEC_HASH);
      } catch (e) { /* no storage */ }
      history.replaceState(null, "", location.pathname + "?lecture" + location.hash);   // never show the key
    }
    return isLecturer();
  }
  function redraw() {
    $$("input[type=range]").forEach((i) => i.dispatchEvent(new Event("input")));
    $$("select").forEach((i) => i.dispatchEvent(new Event("change")));
  }
  function screenStep(s) {
    const sec = s.closest("section");
    const big = sec && $(".step-head .big", sec);
    const name = sec && $(".step-head .step-name", sec);
    return big ? { n: +big.textContent, label: name.textContent.replace(":", "").trim() } : { n: 0, label: "Intro" };
  }
  function lecBuild() {
    lec.screens = $$("main .widget, main [data-screen]");
    const steps = [];
    lec.screens.forEach((s, i) => {
      const st = screenStep(s);
      s.dataset.lecStep = st.n;
      let g = steps.find((x) => x.n === st.n);
      if (!g) steps.push((g = { n: st.n, label: st.label, first: i, count: 0 }));
      g.count++;
    });
    const bar = document.createElement("nav");
    bar.className = "lec-bar";
    bar.setAttribute("aria-label", "Lecture view");
    document.body.append(bar);
    bar.innerHTML =
      `<button type="button" class="lec-nav" data-go="-1" aria-label="Previous screen">‹</button>` +
      `<div class="lec-steps">${steps.map((g) =>
        `<button type="button" class="lec-step" data-n="${g.n}" data-first="${g.first}" style="flex:${g.count}">` +
        `<span>${g.n ? g.n + " " : ""}${g.label}</span><i></i></button>`).join("")}</div>` +
      `<span class="lec-count" aria-live="polite"></span>` +
      `<button type="button" class="lec-nav" data-go="1" aria-label="Next screen">›</button>` +
      `<button type="button" class="lec-exit" aria-label="Leave lecture view">✕</button>`;
    $$("[data-go]", bar).forEach((b) => b.addEventListener("click", () => lecGo(lec.i + +b.dataset.go)));
    $$(".lec-step", bar).forEach((b) => b.addEventListener("click", () => lecGo(+b.dataset.first)));
    $(".lec-exit", bar).addEventListener("click", lecExit);
    lec.steps = steps;
    lec.bar = bar;
  }
  function lecGo(i) {
    if (!lec.on) return;
    i = Math.max(0, Math.min(lec.screens.length - 1, i));
    lec.i = i;
    $$(".lec-hide, .lec-path, .lec-cur").forEach((e) => e.classList.remove("lec-hide", "lec-path", "lec-cur"));
    const s = lec.screens[i];
    s.classList.add("lec-cur");
    for (let n = s; n.parentElement && n !== document.body; n = n.parentElement) {
      const p = n.parentElement;
      [...p.children].forEach((c) => { if (c !== n && !c.matches("script, .lec-bar")) c.classList.add("lec-hide"); });
      if (p !== document.body) p.classList.add("lec-path");
    }
    const st = +s.dataset.lecStep;
    $$(".lec-step", lec.bar).forEach((b) => {
      const g = lec.steps.find((x) => x.n === +b.dataset.n);
      const done = Math.max(0, Math.min(g.count, i - g.first + 1));
      b.classList.toggle("on", g.n === st);
      b.setAttribute("aria-current", g.n === st ? "step" : "false");
      b.style.setProperty("--fill", (done / g.count) * 100 + "%");
    });
    $(".lec-count", lec.bar).textContent = `${i + 1} / ${lec.screens.length}`;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    history.replaceState(null, "", location.pathname + location.search + "#screen-" + (i + 1));
    window.scrollTo({ top: 0, behavior: "instant" });
    redraw();
  }
  function lecEnter(i) {
    if (lec.on) return;
    if (!lec.bar) lecBuild();
    lec.on = true;
    document.documentElement.classList.add("lecture");
    document.body.classList.add("lecture");
    lec.bar.hidden = false;
    const m = /^#screen-(\d+)$/.exec(location.hash);
    lecGo(i != null ? i : m ? +m[1] - 1 : 0);
  }
  function lecExit() {
    if (!lec.on) return;
    const s = lec.screens[lec.i];
    lec.on = false;
    document.documentElement.classList.remove("lecture");
    document.body.classList.remove("lecture");
    lec.bar.hidden = true;
    $$(".lec-hide, .lec-path, .lec-cur").forEach((e) => e.classList.remove("lec-hide", "lec-path", "lec-cur"));
    history.replaceState(null, "", location.pathname);
    redraw();
    s.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function lecKeys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    const inForm = t && t.matches && t.matches("input, select, textarea, [contenteditable]");
    if (!lec.on) {
      if ((e.key === "l" || e.key === "L") && !inForm && isLecturer()) {
        e.preventDefault();
        const vis = lec.screens.length ? lec.screens : $$("main .widget, main [data-screen]");
        const i = vis.findIndex((s) => s.getBoundingClientRect().bottom > 80);
        lecEnter(Math.max(0, i));
      }
      return;
    }
    const k = e.key;
    let go = null;
    if (k === "PageDown") go = lec.i + 1;          // clicker: always navigates, even from a slider
    else if (k === "PageUp") go = lec.i - 1;
    else if (inForm) return;
    else if (k === "ArrowRight" || k === "ArrowDown") go = lec.i + 1;
    else if (k === "ArrowLeft" || k === "ArrowUp") go = lec.i - 1;
    else if (k === "Home") go = 0;
    else if (k === "End") go = lec.screens.length - 1;
    else if (/^[1-9]$/.test(k)) { const g = lec.steps.find((x) => x.n === +k); if (g) go = g.first; }
    else if (k === "Escape" || k === "l" || k === "L") { e.preventDefault(); lecExit(); return; }
    else if (k === "r" || k === "R") { e.preventDefault(); $$("[data-reset]", lec.screens[lec.i]).forEach((b) => b.click()); return; }
    if (go != null) { e.preventDefault(); lecGo(go); }
  }

  window.MA = { $, $$, fmt, pct, signed, ols, tPvalue, logistic, chart, el, path, text, niceTicks, bindRange, bindSeg, presetGroup, initTerms, store, lecture: lec };

  document.addEventListener("DOMContentLoaded", async () => {
    layout();
    const wantLecture = await lectureWanted();
    if (wantLecture) lec.on = true;          // quizzes and sorters must not restore saved answers
    initQuizzes();
    initSorters();
    initTerms();
    let lastW = window.innerWidth, t;
    window.addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (Math.abs(window.innerWidth - lastW) < 40) return;
        lastW = window.innerWidth;
        redraw();
      }, 200);
    });
    document.addEventListener("keydown", lecKeys);
    if (wantLecture) { lec.on = false; lecEnter(); }
  });
})();
