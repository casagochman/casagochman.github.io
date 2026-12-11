// Homepage graph: projects and the methods they use, as one bipartite network.
(function () {
  if (!window.d3) { document.documentElement.classList.remove("js"); return; }
  const FAMILY = {
    net:  { color: "#d8432a", dash: null, text: "#b8341d" },
    stat: { color: "#2a66b5", dash: "6 4" },
    geo:  { color: "#e3a610", dash: "1.5 3.5", text: "#8a5f00" },
    sim:  { color: "#23874d", dash: "9 3 2 3", text: "#1c6e3f" },
  };

  const METHODS = [
    { id: "network-science", label: "network science", family: "net" },
    { id: "search", label: "graph & search algorithms", family: "net" },
    { id: "ml", label: "machine learning", family: "stat" },
    { id: "regression", label: "regression", family: "stat" },
    { id: "spatial-stats", label: "spatial statistics", family: "geo" },
    { id: "remote-sensing", label: "remote sensing", family: "geo" },
    { id: "web-maps", label: "spatial web apps", family: "geo" },
    { id: "failure-sim", label: "failure simulation", family: "sim" },
    { id: "agent-based", label: "agent-based models", family: "sim" },
    { id: "sim-models", label: "spatial interaction models", family: "sim" },
    // named techniques: smaller dots beside their family
    { id: "delta", label: "delta centrality", family: "net", tech: true },
    { id: "betweenness", label: "betweenness centrality", family: "net", tech: true },
    { id: "shap", label: "SHAP", family: "stat", tech: true },
    { id: "gwr", label: "GWR", family: "geo", tech: true },
    { id: "lisa", label: "Local Moran's I", family: "geo", tech: true },
    { id: "gee", label: "Google Earth Engine", family: "geo", tech: true },
    { id: "gravity", label: "gravity model", family: "sim", tech: true },
    { id: "netlogo", label: "NetLogo", family: "sim", tech: true },
  ];

  const PROJECTS = [
    { id: "tfl", label: "Rail fragility, with TfL", img: "img/tfl/multilayer-3d-thumb.webp",
      insight: "How one broken rail closes track out to the nearest turn-back point, and which segments of London's rail network matter most once it does.",
      thumbs: ["img/tfl/amplification-map-wide-thumb.webp", "img/tfl/closure-steps-thumb.webp", "img/tfl/domino-closure-thumb.webp"],
      methods: ["network-science", "search", "failure-sim", "web-maps", "delta"],
      techniques: ["multilayer graph", "delta centrality", "turn-back points", "failure–recovery simulation", "OD demand"] },
    { id: "chicago", label: "Chicago hit-and-run", img: "img/chicago/nightlife-map-thumb.webp",
      insight: "Can nearby nightlife predict whether a driver flees a crash? A machine-learning study of Chicago's crash records.",
      thumbs: ["img/chicago/nightlife-map-thumb.webp", "img/chicago/shap-thumb.webp", "img/chicago/recall-map-thumb.webp"],
      methods: ["ml", "regression", "spatial-stats", "shap", "lisa"],
      techniques: ["LightGBM", "SHAP", "Local Moran's I", "stratified CV"] },
    { id: "lasvegas", label: "Las Vegas Turf Tracker", img: "img/lasvegas/turf-tracker-app-thumb.webp",
      insight: "A live dashboard tracking green space, surface heat and water use as Las Vegas tears out its lawns.",
      thumbs: ["img/lasvegas/turf-tracker-app-thumb.webp", "img/lasvegas/what-changed-thumb.webp", "img/lasvegas/distributions-thumb.webp"],
      methods: ["remote-sensing", "web-maps", "gee"],
      techniques: ["Google Earth Engine", "Sentinel-2", "Landsat 8 LST", "OpenET", "spectral mixture analysis"] },
    { id: "roman", label: "Roman roads & income", img: "img/roman/roman-legacy-map-thumb.webp",
      insight: "Does a road network built 2,000 years ago still shape where people earn more today?",
      thumbs: ["img/roman/local-effect-map-thumb.webp", "img/roman/roman-legacy-map-thumb.webp", "img/roman/roads-vs-income-thumb.webp"],
      methods: ["regression", "spatial-stats", "network-science", "gwr"],
      techniques: ["GWR", "OLS", "distance decay", "Itiner-e"] },
    { id: "abm", label: "The autonomous vehicle trap", img: null,
      insight: "An agent-based model of commuters choosing every day between the bus and a self-driving car.",
      thumbs: [],
      methods: ["agent-based", "netlogo"],
      techniques: ["NetLogo", "binary logit", "Mohring effect", "Downs–Thomson paradox"] },
    { id: "underground", label: "Tube station vulnerability", img: "img/underground/west-hampstead-thumb.webp",
      insight: "Which Tube stations hold the network together, and where passengers go when one of them closes.",
      thumbs: ["img/underground/west-hampstead-thumb.webp", "img/underground/waterloo-alternatives-thumb.webp", "img/underground/targeted-removal-thumb.webp"],
      methods: ["network-science", "search", "failure-sim", "delta", "betweenness"],
      techniques: ["betweenness centrality", "eigenvector centrality", "delta centrality", "targeted removal", "OSMnx routing"] },
    { id: "supermarket", label: "Location intelligence", img: "img/supermarket/grocery-distance-thumb.webp",
      insight: "A gravity model of shopping trips, used to decide where a new supermarket in Havering should open.",
      thumbs: ["img/supermarket/grocery-distance-thumb.webp", "img/supermarket/coverage-thumb.webp", "img/supermarket/inflow-thumb.webp"],
      methods: ["sim-models", "regression", "gravity"],
      techniques: ["gravity model", "Poisson regression", "Geolytix", "Census 2021"] },
    { id: "halma", label: "Halma AI", img: "img/halma/heatmap-thumb.webp",
      insight: "Search algorithms competing to play a 19th-century board game with around 10³⁴ positions.",
      thumbs: ["img/halma/heatmap-thumb.webp", "img/halma/move-time-thumb.webp"],
      methods: ["search"],
      techniques: ["minimax", "alpha-beta pruning", "MCTS", "Expectimax"] },
  ];

  const svg = d3.select("#graph");
  const node = svg.node();
  if (!node) return;
  const strip = document.getElementById("strip");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const methodById = new Map(METHODS.map((m) => [m.id, m]));
  const nodes = [
    ...PROJECTS.map((p) => ({ ...p, kind: "project" })),
    ...METHODS.map((m) => ({ ...m, kind: "method" })),
  ];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const links = PROJECTS.flatMap((p) => p.methods.map((m) => ({ source: p.id, target: m })));

  let width = node.clientWidth, height = node.clientHeight;
  const compact = width < 640;
  const TILE_W = compact ? 84 : 128, TILE_H = compact ? 62 : 92;
  // the dissertation leads, then the three biggest projects, then the rest
  const WEIGHT = { tfl: 1.5, lasvegas: 1.2, roman: 1.2, chicago: 1.2 };
  nodes.forEach((d) => {
    const w = d.kind === "project" ? (WEIGHT[d.id] || 0.9) : 1;
    d.tw = Math.round(TILE_W * w); d.th = Math.round(TILE_H * w);
  });

  const gEdges = svg.append("g");
  const gNodes = svg.append("g");

  // every edge is the same plain line; colour belongs to the method dots
  const edge = gEdges.selectAll("path").data(links).join("path").attr("class", "edge");

  const methodSel = gNodes.selectAll("g.method").data(nodes.filter((n) => n.kind === "method")).join("g")
    .attr("class", "node method");
  const degree = d3.rollup(links, (v) => v.length, (l) => l.target);
  const dotR = (d) => (d.tech ? 3.5 : 4 + 2 * (degree.get(d.id) || 1));
  methodSel.classed("tech", (d) => !!d.tech);
  methodSel.append("circle").attr("r", dotR).attr("class", (d) => d.family);
  methodSel.append("text").attr("text-anchor", "middle").attr("y", (d) => dotR(d) + 13)
    .attr("class", (d) => d.family)
    .text((d) => d.label)
    .each(function (d) { d.lw = this.getComputedTextLength(); });

  const projSel = gNodes.selectAll("g.project").data(nodes.filter((n) => n.kind === "project")).join("g")
    .attr("class", "node project")
    .attr("tabindex", 0)
    .attr("role", "link")
    .attr("aria-label", (d) => `${d.label}: ${d.insight}`);
  projSel.append("rect").attr("class", "frame")
    .attr("x", (d) => -d.tw / 2).attr("y", (d) => -d.th / 2).attr("width", (d) => d.tw).attr("height", (d) => d.th);
  projSel.filter((d) => d.img).append("image")
    .attr("href", (d) => d.img)
    .attr("x", (d) => -d.tw / 2 + 3).attr("y", (d) => -d.th / 2 + 3)
    .attr("width", (d) => d.tw - 6).attr("height", (d) => d.th - 6)
    .attr("preserveAspectRatio", "xMidYMid slice");
  projSel.filter((d) => !d.img).append("text")
    .attr("class", "glyph").attr("text-anchor", "middle").attr("dy", "0.35em")
    .style("stroke", "none").style("font-size", compact ? "10px" : null)
    .text("P(AV) = σ(βΔU)");
  projSel.append("text").attr("class", "label").attr("text-anchor", "middle")
    .attr("y", (d) => d.th / 2 + 15).text((d) => d.label)
    .each(function (d) { d.lw = this.getComputedTextLength(); });

  // keep every node, label included, inside the frame
  function clamp(d) {
    const halfW = d.kind === "project" ? Math.max(d.tw, d.lw) / 2 + 4 : (compact ? 10 : d.lw / 2 + 4);
    const top = d.kind === "project" ? d.th / 2 + 4 : 12;
    const bottom = d.kind === "project" ? d.th / 2 + 22 : 30;
    d.x = Math.max(halfW, Math.min(width - halfW, d.x));
    d.y = Math.max(top, Math.min(height - bottom, d.y));
  }
  const radius = (d) => (d.kind === "project"
    ? Math.max(d.tw, d.lw) / 2 + (compact ? 12 : 26)
    : compact ? 16 : Math.max(22, d.lw / 2 + 18));

  // seed on a ring, then solve the whole layout before anything is drawn
  nodes.forEach((d, i) => {
    const a = (i / nodes.length) * Math.PI * 2;
    d.x = width / 2 + Math.cos(a) * width * 0.4;
    d.y = height / 2 + Math.sin(a) * height * 0.4;
  });
  // each method family pulls towards its own region, so colours read as clusters
  const ANCHOR = compact
    ? { stat: [0.25, 0.18], geo: [0.75, 0.22], net: [0.3, 0.62], sim: [0.72, 0.8] }
    : { stat: [0.16, 0.42], net: [0.42, 0.62], geo: [0.84, 0.32], sim: [0.66, 0.84] };
  const anchor = (d) => ({ x: ANCHOR[d.family][0] * width, y: ANCHOR[d.family][1] * height });
  const sx = Math.max(compact ? 0.55 : 1, width / 1000);
  const sim = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id((d) => d.id)
      .distance((l) => (l.target.tech ? 70 : 110) * sx)
      .strength((l) => (l.target.tech ? (l.target.id === "delta" ? 0.5 : 1) : 0.35)))
    .force("charge", d3.forceManyBody().strength((d) => (d.kind === "project" ? -1500 : d.tech ? -120 : -380) * sx).distanceMax(1000))
    .force("collide", d3.forceCollide(radius).strength(1).iterations(3))
    .force("x", d3.forceX((d) => (d.kind === "method" && !d.tech ? anchor(d).x : width / 2)).strength((d) => (d.tech ? 0 : d.kind === "method" ? 0.22 : (compact ? 0.08 : 0.02))))
    .force("y", d3.forceY((d) => (d.kind === "method" && !d.tech ? anchor(d).y : height / 2)).strength((d) => (d.tech ? 0 : d.kind === "method" ? 0.22 : (compact ? 0.03 : 0.08))))
    .stop();
  for (let i = 0; i < 500; i++) { sim.tick(); nodes.forEach(clamp); }
  nodes.forEach((d) => { d.homeX = d.x; d.homeY = d.y; });

  function draw() {
    nodes.forEach(clamp);
    edge.attr("d", (d) => {
      const dx = d.target.x - d.source.x, dy = d.target.y - d.source.y;
      const mx = (d.source.x + d.target.x) / 2 - dy * 0.08, my = (d.source.y + d.target.y) / 2 + dx * 0.08;
      return `M${d.source.x},${d.source.y}Q${mx},${my} ${d.target.x},${d.target.y}`;
    });
    projSel.attr("transform", (d) => `translate(${d.x},${d.y})`);
    methodSel.attr("transform", (d) => `translate(${d.x},${d.y})`);
  }

  // one authored moment: the network gathers from the centre into its solved layout
  if (reduce) {
    draw();
  } else {
    const ease = d3.easeExpOut;
    const cx = width / 2, cy = height / 2;
    nodes.forEach((d) => { d.x = cx + (d.homeX - cx) * 0.35; d.y = cy + (d.homeY - cy) * 0.35; });
    draw();
    const timer = d3.timer((elapsed) => {
      const k = ease(Math.min(1, elapsed / 1400));
      nodes.forEach((d) => {
        d.x = cx + (d.homeX - cx) * (0.35 + 0.65 * k);
        d.y = cy + (d.homeY - cy) * (0.35 + 0.65 * k);
      });
      draw();
      if (k >= 1) { timer.stop(); drift(); }
    });
  }
  sim.on("tick", draw);

  // after the settle, every node drifts a few pixels around its resting place, each on its own slow cycle
  let drifting = false, paused = false, dragging = false, offset = 0, settleTimer = null;
  nodes.forEach((d, i) => {
    d.ax = 4 + (i % 5);                 // amplitude, px
    d.ay = 3 + ((i * 3) % 5);
    d.wx = (2 * Math.PI) / (9000 + (i * 1373) % 7000);   // period 9–16 s
    d.wy = (2 * Math.PI) / (10000 + (i * 2111) % 8000);
    d.px = (i * 2.399) % (2 * Math.PI); // phase
    d.py = (i * 1.618) % (2 * Math.PI);
  });
  function drift() {
    if (reduce || drifting) return;
    drifting = true;
    let last = 0;
    d3.timer((elapsed) => {
      const dt = elapsed - last; last = elapsed;
      if (paused || dragging) return;
      offset += dt;
      nodes.forEach((d) => {
        d.x = d.homeX + d.ax * Math.sin(offset * d.wx + d.px);
        d.y = d.homeY + d.ay * Math.sin(offset * d.wy + d.py);
      });
      draw();
    });
  }

  // dragging a tile rearranges the network: the tile stays where it is dropped,
  // its neighbours settle around it, and the new arrangement becomes home
  function rehome() {
    nodes.forEach((d) => {
      clamp(d);
      // subtract the current drift offset so the drift resumes without a jump
      d.homeX = d.x - d.ax * Math.sin(offset * d.wx + d.px);
      d.homeY = d.y - d.ay * Math.sin(offset * d.wy + d.py);
    });
    sim.force("homeX").x((d) => d.homeX);
    sim.force("homeY").y((d) => d.homeY);
  }
  projSel.call(d3.drag()
    .on("start", (e, d) => { clearTimeout(settleTimer); dragging = true; if (!e.active) sim.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
    .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
    .on("end", (e, d) => {
      if (!e.active) sim.alphaTarget(0);
      // keep the dropped tile pinned while its neighbours settle, then make the layout home
      settleTimer = setTimeout(() => { sim.stop(); rehome(); d.fx = null; d.fy = null; dragging = false; }, 1200);
    }));
  sim.force("homeX", d3.forceX((d) => d.homeX).strength(0.08)).force("homeY", d3.forceY((d) => d.homeY).strength(0.08));

  // highlight a project's methods and open its figure strip
  function focus(d) {
    paused = true;
    const lit = new Set([d.id, ...d.methods]);
    svg.classed("has-focus", true);
    gNodes.selectAll(".node").classed("is-lit", (n) => lit.has(n.id)).classed("is-active", (n) => n.id === d.id);
    edge.classed("is-lit", (l) => l.source.id === d.id);
    if (!strip) return;
    strip.innerHTML =
      `<h3>${d.label}</h3><p>${d.insight}</p>` +
      `<ul class="tags">${d.methods.filter((m) => !methodById.get(m).tech).map((m) => `<li class="${methodById.get(m).family}">${methodById.get(m).label}</li>`).join("")}${d.techniques.map((x) => `<li class="tech">${x}</li>`).join("")}</ul>` +
      (d.thumbs.length ? `<div class="thumbs" style="--n:${d.thumbs.length}">${d.thumbs.map((t) => `<img src="${t}" alt="">`).join("")}</div>` : "") +
      `<p class="hint">${lastPointer === "mouse" ? "click" : "tap again"} to open</p>`;
    if (window.innerWidth > 860) {
      const r = node.getBoundingClientRect();
      const host = strip.offsetParent.getBoundingClientRect();
      const sw = strip.offsetWidth || 480;
      // try right, left, below and above the tile; keep the spot that hides the fewest lit methods
      const sh = strip.offsetHeight || 230;
      const ox = r.left - host.left, oy = r.top - host.top;
      const lit = d.methods.map((m) => byId.get(m));
      const spots = [
        [d.x + d.tw / 2 + 18, d.y - 60],
        [d.x - d.tw / 2 - 18 - sw, d.y - 60],
        [d.x - sw / 2, d.y + d.th / 2 + 30],
        [d.x - sw / 2, d.y - d.th / 2 - sh - 12],
      ].map(([x, y]) => {
        x = Math.max(8, Math.min(width - sw - 8, x));
        y = Math.max(8, Math.min(height - sh - 8, y));
        const hides = lit.filter((m) => m.x > x - 20 && m.x < x + sw + 60 && m.y > y - 12 && m.y < y + sh + 24).length;
        const coversTile = d.x + d.tw / 2 > x && d.x - d.tw / 2 < x + sw && d.y + d.th / 2 > y && d.y - d.th / 2 < y + sh;
        return { x, y, cost: hides + (coversTile ? 10 : 0) };
      });
      const best = spots.reduce((a, b) => (b.cost < a.cost ? b : a));
      const left = ox + best.x;
      const top = oy + best.y;
      strip.style.left = `${left}px`;
      strip.style.top = `${top}px`;
    }
    strip.classList.add("is-open");
  }
  function blur() {
    paused = false;
    svg.classed("has-focus", false);
    gNodes.selectAll(".node").classed("is-lit", false).classed("is-active", false);
    edge.classed("is-lit", false);
    if (strip) strip.classList.remove("is-open");
  }
  let lastPointer = "mouse", previewed = null;
  function open(d) {
    const target = document.getElementById(d.id);
    if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    history.replaceState(null, "", `#${d.id}`);
  }

  projSel
    .on("mouseenter", (e, d) => focus(d))
    .on("mouseleave", blur)
    .on("focus", (e, d) => focus(d))
    .on("blur", blur)
    .on("pointerdown", (e) => { lastPointer = e.pointerType; })
    .on("click", (e, d) => {
      // on touch the first tap previews the figures; a second tap on the same project opens it
      if (lastPointer !== "mouse" && previewed !== d.id) { previewed = d.id; focus(d); return; }
      previewed = null; open(d);
    })
    .on("keydown", (e, d) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(d); } });

  // keep the layout inside the frame when the window changes size
  let t;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      width = node.clientWidth; height = node.clientHeight;
      sim.force("x", d3.forceX((d) => (d.kind === "method" ? anchor(d).x : width / 2)).strength((d) => (d.kind === "method" ? 0.22 : 0.02)))
        .force("y", d3.forceY((d) => (d.kind === "method" ? anchor(d).y : height / 2)).strength((d) => (d.kind === "method" ? 0.22 : 0.08)));
      sim.force("homeX", null).force("homeY", null).stop();
      for (let i = 0; i < 200; i++) { sim.tick(); nodes.forEach(clamp); }
      nodes.forEach((d) => { d.homeX = d.x; d.homeY = d.y; });
      sim.force("homeX", d3.forceX((d) => d.homeX).strength(0.08)).force("homeY", d3.forceY((d) => d.homeY).strength(0.08));
      draw();
    }, 150);
  });
})();
