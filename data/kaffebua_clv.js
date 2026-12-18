/* Kaffebua customer lifetime value (fictitious), from Kaffebua_CLV_lecture_data.xlsx (Session 10).
   Card customers in five segments, one period = one year; welcome campaign for the simple CLV formula. */
window.KAFFEBUA_CLV = {
  welcome: { n: 2000, cost: 1040000, m: 420, r: 0.70, i: 0.12 },
  segs: ["Active top 20%", "Active bottom 80%", "Lapsing", "Cold", "Lost"],
  defs: ["Visited in the last 6 months, top 20% by margin", "Visited in the last 6 months, the other 80%", "Last visit 6–12 months ago", "Last visit 12–24 months ago", "No visit for more than 2 years"],
  customers: [2400, 9600, 6000, 5000, 12000],
  margin: [1900, 380, 0, 0, 0],
  T: [[0.55, 0.20, 0.25, 0, 0],
      [0.08, 0.52, 0.40, 0, 0],
      [0.04, 0.21, 0, 0.75, 0],
      [0.01, 0.07, 0, 0, 0.92],
      [0, 0, 0, 0, 1]],
  winback: { top: 0.05, bottom: 0.24, cost: 40 },
  i: 0.12, horizon: 10,
};
