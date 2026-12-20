// Genera data/mapa-europa.json (mapa de la portada). Solo hace falta si cambia la geografía.
// Requiere: npm install --no-save d3-geo topojson-client world-atlas es-atlas polygon-clipping
// Uso: node gen-europe.mjs  (desde la carpeta donde están los node_modules; crea mapa-europa.json)
//
// España se dibuja entera a partir de los límites municipales del IGN (es-atlas): tierra, costa,
// frontera, provincias, comunidades y municipios de Girona comparten las mismas líneas, así no hay
// dobles bordes ni huecos. Las líneas se suavizan con curvas (B-spline cuadrática) sin mover los
// puntos donde se juntan varios municipios, y el contorno exterior es una curva continua.
// Los demás países vienen de Natural Earth; a lo largo de la frontera se rellena el hueco entre
// las dos fuentes para que no aparezcan rendijas.
import { readFileSync, writeFileSync } from "node:fs";
import { geoAzimuthalEqualArea, geoPath, geoCentroid, geoBounds } from "d3-geo";
import { feature, mesh, merge, mergeArcs, meshArcs } from "topojson-client";
import polygonClipping from "polygon-clipping";

const world = JSON.parse(readFileSync("node_modules/world-atlas/countries-50m.json"));
const world110 = JSON.parse(readFileSync("node_modules/world-atlas/countries-110m.json"));
const es = JSON.parse(readFileSync("node_modules/es-atlas/es/municipalities.json"));

// Proyección de área igual centrada en Europa (como la cartografía oficial europea).
const proj = geoAzimuthalEqualArea().rotate([-10, -52]);
const europeFit = { type: "MultiPoint", coordinates: [[-11, 35], [34, 35], [-24, 64], [30, 71], [44, 55], [-11, 58]] };
proj.fitSize([10000, 8200], europeFit);
proj.clipAngle(170);

/* ---------------- Codificador para Natural Earth (resto de países) ---------------- */
function encoder(decimals) {
  const f = 10 ** decimals;
  return (geometry) => {
    let out = "", px = 0, py = 0, ring = [];
    const flush = () => {
      if (ring.length < 2) { ring = []; return; }
      const pts = ring.map(([x, y]) => [Math.round(x * f), Math.round(y * f)]);
      const dedup = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
      if (dedup.length < 2) { ring = []; return; }
      const [x0, y0] = dedup[0];
      out += "M" + fmt(x0) + " " + fmt(y0);
      px = x0; py = y0;
      let l = "";
      for (let i = 1; i < dedup.length; i++) {
        const [x, y] = dedup[i];
        const dx = x - px, dy = y - py;
        l += (dx < 0 || l === "" ? "" : " ") + fmt(dx) + (dy < 0 ? "" : " ") + fmt(dy);
        px = x; py = y;
      }
      out += "l" + l + (ring.closed ? "z" : "");
      ring = [];
    };
    const fmt = (v) => {
      if (decimals === 0) return String(v);
      let s = (v / f).toFixed(decimals);
      if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
      if (s === "-0") s = "0";
      return s.replace(/^(-?)0\./, "$1.");
    };
    const ctx = {
      moveTo(x, y) { flush(); ring = [[x, y]]; },
      lineTo(x, y) { ring.push([x, y]); },
      closePath() { ring.closed = true; flush(); },
      arc() {}
    };
    geoPath(proj, ctx)(geometry);
    flush();
    return out;
  };
}
const enc0 = encoder(0);

/* ---------------- España: arcos del IGN ---------------- */
const Q = 20;            // 1 unidad del mapa = 20 cuantos (precisión 0,05)
const FINE = 2;          // rejilla fina: 0,1 unidades (Cataluña y todos los puntos de unión)
const COARSE = 20;       // rejilla gruesa: 1 unidad (resto de España, solo contorno y límites)
const DP_COARSE = 0.7;   // simplificación del resto de España (unidades)
const CATALONIA = new Set(["08", "17", "25", "43"]);
const PROVINCE_CCAA = {
  "01": 16, "02": 8, "03": 10, "04": 1, "05": 7, "06": 11, "07": 4, "08": 9, "09": 7, "10": 11,
  "11": 1, "12": 10, "13": 8, "14": 1, "15": 12, "16": 8, "17": 9, "18": 1, "19": 8, "20": 16,
  "21": 1, "22": 2, "23": 1, "24": 7, "25": 9, "26": 17, "27": 12, "28": 13, "29": 1, "30": 14,
  "31": 15, "32": 12, "33": 3, "34": 7, "35": 5, "36": 12, "37": 7, "38": 5, "39": 6, "40": 7,
  "41": 1, "42": 7, "43": 9, "44": 2, "45": 8, "46": 10, "47": 7, "48": 16, "49": 7, "50": 2,
  "51": 18, "52": 19
};
// Los códigos 53/54 son mancomunidades y territorios compartidos: se les asigna la provincia del vecino.
const muniGeoms = es.objects.municipalities.geometries;
const T = es.transform;
const arcsInt = es.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => [x += dx, y += dy]); });
const arcsLL = arcsInt.map((arc) => arc.map(([x, y]) => [x * T.scale[0] + T.translate[0], y * T.scale[1] + T.translate[1]]));
const keyOf = ([x, y]) => x + "," + y;

// Dueños de cada arco
const owners = es.arcs.map(() => []);
const walk = (a, id) => Array.isArray(a) ? a.forEach((b) => walk(b, id)) : owners[a < 0 ? ~a : a].push(id);
muniGeoms.forEach((g) => walk(g.arcs, String(g.id)));

// Provincia de las mancomunidades (53/54): la del municipio vecino con más arcos compartidos
const provinceOf = new Map();
muniGeoms.forEach((g) => { const id = String(g.id); if (!/^5[34]/.test(id)) provinceOf.set(id, id.slice(0, 2)); });
muniGeoms.forEach((g) => {
  const id = String(g.id);
  if (!/^5[34]/.test(id)) return;
  const votes = {};
  const look = (a) => Array.isArray(a) ? a.forEach(look) : owners[a < 0 ? ~a : a].forEach((o) => { if (provinceOf.has(o) && o !== id) votes[provinceOf.get(o)] = (votes[provinceOf.get(o)] || 0) + 1; });
  look(g.arcs);
  provinceOf.set(id, Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] || "00");
});
muniGeoms.forEach((g) => { g.properties.prov = provinceOf.get(String(g.id)); g.properties.ccaa = PROVINCE_CCAA[g.properties.prov] || 0; });

const isFine = owners.map((list) => list.some((id) => CATALONIA.has(provinceOf.get(id))));

// Douglas-Peucker (conserva extremos)
function simplify(points, tol) {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      let d;
      if (len2 === 0) d = Math.hypot(px - ax, py - ay);
      else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        d = Math.hypot(px - ax - t * dx, py - ay - t * dy);
      }
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
function simplifyArc(points, tol) {
  const closed = points.length > 3 && points[0][0] === points.at(-1)[0] && points[0][1] === points.at(-1)[1];
  if (!closed) return simplify(points, tol);
  const mid = Math.floor(points.length / 2);
  return simplify(points.slice(0, mid + 1), tol).concat(simplify(points.slice(mid), tol).slice(1));
}

const snap = (v, grid) => Math.round(v / grid) * grid;
// Vértices proyectados en cuantos enteros
const verts = arcsLL.map((arc, i) => {
  let pts = arc.map((p) => proj(p));
  if (!isFine[i]) pts = simplifyArc(pts, DP_COARSE);
  const last = pts.length - 1;
  const out = pts.map(([x, y], j) => {
    const grid = (j === 0 || j === last || isFine[i]) ? FINE : COARSE;
    return [snap(x * Q, grid), snap(y * Q, grid)];
  });
  return out.filter((p, j) => j === 0 || p[0] !== out[j - 1][0] || p[1] !== out[j - 1][1] || j === last);
});
const startKey = arcsInt.map((a) => keyOf(a[0]));
const endKey = arcsInt.map((a) => keyOf(a.at(-1)));

// Contorno exterior de España: una sola curva continua; los puntos de unión se mueven sobre ella
const allMunis = { type: "GeometryCollection", geometries: muniGeoms };
const spainArcs = mergeArcs(es, muniGeoms); // MultiPolygon con índices de arco
const exterior = new Set();
const moved = new Map();
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const arcPoints = (index) => index < 0 ? verts[~index].slice().reverse() : verts[index];
spainArcs.arcs.forEach((polygon) => polygon.forEach((ring) => {
  ring.forEach((index) => exterior.add(index < 0 ? ~index : index));
  // Lista cíclica de vértices del anillo y posiciones de las uniones
  const seq = [], junctions = [];
  ring.forEach((index) => {
    const pts = arcPoints(index);
    junctions.push({ at: seq.length, key: index < 0 ? endKey[~index] : startKey[index] });
    for (let j = 0; j < pts.length - 1; j++) seq.push(pts[j]);
  });
  const n = seq.length;
  junctions.forEach(({ at, key }) => {
    if (n < 3) return;
    const p = seq[at], a = seq[(at - 1 + n) % n], b = seq[(at + 1) % n];
    moved.set(key, [snap(0.125 * a[0] + 0.75 * p[0] + 0.125 * b[0], FINE), snap(0.125 * a[1] + 0.75 * p[1] + 0.125 * b[1], FINE)]);
  });
}));

// Representación de cada arco como tramos: { s: inicio, segs: [{ c?: control, e: fin }] }
const reps = verts.map((pts, i) => {
  const n = pts.length - 1;
  const s0 = moved.get(startKey[i]) || pts[0];
  const e0 = moved.get(endKey[i]) || pts[n];
  if (exterior.has(i) && n >= 1) {
    // Trozo de la curva continua del contorno, de unión a unión
    const segs = [];
    const m01 = mid(pts[0], pts[1]);
    segs.push({ c: mid(pts[0], m01), e: m01 });
    for (let j = 1; j < n; j++) segs.push({ c: pts[j], e: mid(pts[j], pts[j + 1]) });
    const mLast = mid(pts[n - 1], pts[n]);
    segs.push({ c: mid(mLast, pts[n]), e: e0 });
    return { s: s0, segs };
  }
  const v = [s0, ...pts.slice(1, n), e0];
  const m = v.length - 1;
  if (m === 1) return { s: v[0], segs: [{ e: v[1] }] };
  if (m === 2) return { s: v[0], segs: [{ c: v[1], e: v[2] }] };
  const segs = [{ c: v[1], e: mid(v[1], v[2]) }];
  for (let j = 2; j < m - 1; j++) segs.push({ c: v[j], e: mid(v[j], v[j + 1]) });
  segs.push({ c: v[m - 1], e: v[m] });
  return { s: v[0], segs };
});
const reversedRep = ({ s, segs }) => {
  const ends = [s, ...segs.map((seg) => seg.e)];
  const out = [];
  for (let j = segs.length - 1; j >= 0; j--) out.push(segs[j].c ? { c: segs[j].c, e: ends[j] } : { e: ends[j] });
  return { s: ends.at(-1), segs: out };
};
const repOf = (index) => index < 0 ? reversedRep(reps[~index]) : reps[index];

// Escritura SVG (relativa, con "t" cuando el control es el reflejo del anterior)
const num = (q) => {
  let s = (q / Q).toFixed(2);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  if (s === "-0") s = "0";
  return s.replace(/^(-?)0\./, "$1.");
};
function pathWriter() {
  let out = "", cur = null, lastCtrl = null, lastCmd = "";
  const r = (p) => [Math.round(p[0]), Math.round(p[1])];
  const pair = (dx, dy, first) => {
    const a = num(dx), b = num(dy);
    return (first || a.startsWith("-") ? "" : " ") + a + (b.startsWith("-") ? "" : " ") + b;
  };
  const cmd = (letter, body) => {
    if (letter === lastCmd) out += body;
    else { out += letter + body.replace(/^ /, ""); lastCmd = letter; }
  };
  return {
    move(p) { const q = r(p); out += "M" + num(q[0]) + " " + num(q[1]); cur = q; lastCtrl = null; lastCmd = "M"; },
    seg({ c, e }) {
      const qe = r(e);
      if (!c) {
        if (qe[0] === cur[0] && qe[1] === cur[1]) return;
        cmd("l", pair(qe[0] - cur[0], qe[1] - cur[1]));
        lastCtrl = null;
      } else {
        const qc = r(c);
        if (lastCtrl && qc[0] === 2 * cur[0] - lastCtrl[0] && qc[1] === 2 * cur[1] - lastCtrl[1]) {
          cmd("t", pair(qe[0] - cur[0], qe[1] - cur[1]));
        } else {
          cmd("q", pair(qc[0] - cur[0], qc[1] - cur[1]) + pair(qe[0] - cur[0], qe[1] - cur[1]));
        }
        lastCtrl = qc;
      }
      cur = qe;
    },
    close() { out += "z"; lastCmd = "z"; },
    toString() { return out; }
  };
}
function encodeRings(rings, w = pathWriter()) {
  rings.forEach((ring) => {
    ring.forEach((index, k) => {
      const rep = repOf(index);
      if (k === 0) w.move(rep.s);
      rep.segs.forEach((seg) => w.seg(seg));
    });
    w.close();
  });
  return w.toString();
}
function encodeLines(lines) {
  const w = pathWriter();
  lines.forEach((line) => line.forEach((index, k) => {
    const rep = repOf(index);
    if (k === 0) w.move(rep.s);
    rep.segs.forEach((seg) => w.seg(seg));
  }));
  return w.toString();
}
const encodeGeometry = (geom) => encodeRings(geom.type === "Polygon" ? geom.arcs : geom.arcs.flat());

// Capas de España
const spain = encodeRings(spainArcs.arcs.flat());
const provinceBorders = encodeLines(meshArcs(es, allMunis, (a, b) => a !== b && a.properties.prov !== b.properties.prov && a.properties.ccaa === b.properties.ccaa).arcs);
const regions = encodeLines(meshArcs(es, allMunis, (a, b) => a !== b && a.properties.ccaa !== b.properties.ccaa).arcs);

/* ---------------- Resto de países (Natural Earth) y relleno de la frontera ---------------- */
const countries = world.objects.countries;
const near = (g) => {
  const [[w, s], [e, n]] = geoBounds(feature(world, g));
  return e > -45 && w < 75 && n > 12 && s < 82;
};
const nearGeoms = countries.geometries.filter(near);
const others = { type: "GeometryCollection", geometries: nearGeoms.filter((g) => g.id !== "724") };
const countryBorders = enc0(mesh(world, others, (a, b) => a !== b));

// Franja a lo largo de la frontera de España (Natural Earth), más estrecha al llegar al mar
const spainId = "724";
const borderLines = mesh(world, { type: "GeometryCollection", geometries: nearGeoms }, (a, b) => a !== b && ((a.id === spainId) !== (b.id === spainId))).coordinates;
const endCount = new Map();
borderLines.forEach((line) => [line[0], line.at(-1)].forEach((p) => endCount.set(keyOf(p), (endCount.get(keyOf(p)) || 0) + 1)));
const D = 0.045; // grados (~4 km)
const corridorParts = [];
borderLines.forEach((line) => {
  const k = Math.cos((line[0][1] * Math.PI) / 180);
  const xy = line.map(([x, y]) => [x * k, y]);
  const cum = [0];
  for (let i = 1; i < xy.length; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const total = cum.at(-1);
  const freeStart = endCount.get(keyOf(line[0])) === 1, freeEnd = endCount.get(keyOf(line.at(-1))) === 1;
  const width = (i) => {
    let f = 1;
    if (freeStart) f = Math.min(f, cum[i] / (2 * D));
    if (freeEnd) f = Math.min(f, (total - cum[i]) / (2 * D));
    return D * Math.max(0.12, Math.min(1, f));
  };
  const back = ([x, y]) => [x / k, y];
  for (let i = 0; i < xy.length; i++) {
    const w = width(i), [cx, cy] = xy[i];
    const oct = [];
    for (let j = 0; j < 8; j++) oct.push(back([cx + w * Math.cos((j * Math.PI) / 4), cy + w * Math.sin((j * Math.PI) / 4)]));
    oct.push(oct[0]);
    corridorParts.push([oct]);
    if (i === 0) continue;
    const [ax, ay] = xy[i - 1], [bx, by] = xy[i];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len, ny = (bx - ax) / len;
    const wa = width(i - 1), wb = w;
    corridorParts.push([[back([ax + nx * wa, ay + ny * wa]), back([bx + nx * wb, by + ny * wb]), back([bx - nx * wb, by - ny * wb]), back([ax - nx * wa, ay - ny * wa]), back([ax + nx * wa, ay + ny * wa])]]);
  }
});
const corridor = polygonClipping.union(...corridorParts);
const spainNE = feature(world, countries.geometries.find((g) => g.id === spainId)).geometry;
const filler = polygonClipping.intersection(spainNE.coordinates.map ? (spainNE.type === "Polygon" ? [spainNE.coordinates] : spainNE.coordinates) : [], corridor);
const othersLand = merge(world, others.geometries);
const landUnion = polygonClipping.union(othersLand.coordinates, filler);
// polygon-clipping devuelve los anillos exteriores en sentido antihorario; d3-geo los espera al revés
const land = enc0({ type: "MultiPolygon", coordinates: landUnion.map((poly) => poly.map((ring) => ring.slice().reverse())) });

// Distancia (grados escalados) de un punto a la frontera terrestre de Natural Earth
function distToBorder([lon, lat]) {
  const k = Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  borderLines.forEach((line) => {
    for (let i = 1; i < line.length; i++) {
      const ax = line[i - 1][0] * k, ay = line[i - 1][1], bx = line[i][0] * k, by = line[i][1];
      const px = lon * k, py = lat;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
    }
  });
  return best;
}
// Arcos exteriores de España: costa o frontera terrestre
const isLandBorder = new Map();
exterior.forEach((i) => {
  const pts = arcsLL[i];
  const sample = pts.length > 2 ? pts.slice(1, -1) : [mid(pts[0], pts[1])];
  isLandBorder.set(i, Math.max(...sample.map(distToBorder)) < 0.03);
});
const exteriorLines = (pred) => meshArcs(es, allMunis, (a, b) => a === b).arcs
  .flat()
  .filter((index) => pred(index < 0 ? ~index : index))
  .map((index) => [index]);
const spainShore = encodeLines(exteriorLines((i) => !isLandBorder.get(i)));
const spainBorder = encodeLines(exteriorLines((i) => isLandBorder.get(i)));
const gironaCoast = encodeLines(exteriorLines((i) => !isLandBorder.get(i) && owners[i].some((id) => id.startsWith("17"))));

// Municipios de Girona
const gironaGeoms = muniGeoms.filter((g) => String(g.id).startsWith("17"));
const munis = gironaGeoms.map((g) => {
  const [cx, cy] = proj(geoCentroid(feature(es, g)));
  return { code: g.id, name: g.properties.name, d: encodeGeometry(g), c: [Math.round(cx * 10) / 10, Math.round(cy * 10) / 10] };
});
const muniBorders = encodeLines(meshArcs(es, { type: "GeometryCollection", geometries: gironaGeoms }, (a, b) => a !== b).arcs);

// Resto de Cataluña: límites municipales (solo líneas), para que la costa no termine en Girona
const catalanGeoms = muniGeoms.filter((g) => CATALONIA.has(g.properties.prov));
const catMuniBorders = encodeLines(meshArcs(es, { type: "GeometryCollection", geometries: catalanGeoms },
  (a, b) => a !== b && !(String(a.id).startsWith("17") && String(b.id).startsWith("17")) && a.properties.prov === b.properties.prov).arcs);

// Mundo completo en baja resolución (fuera de Europa) para que el mapa no se vea cortado
const nearIds = new Set(nearGeoms.map((g) => g.id));
const farGeoms = world110.objects.countries.geometries.filter((g) => !nearIds.has(g.id) && g.id !== "724");
const farLand = enc0(merge(world110, farGeoms));
const farBorders = enc0(mesh(world110, { type: "GeometryCollection", geometries: farGeoms }, (a, b) => a !== b));
const sphereBounds = geoPath(proj).bounds({ type: "Sphere" });
const ocean = [(sphereBounds[0][0] + sphereBounds[1][0]) / 2, (sphereBounds[0][1] + sphereBounds[1][1]) / 2, (sphereBounds[1][0] - sphereBounds[0][0]) / 2].map((v) => Math.round(v));
// Meridianos y paralelos cada 15º, con puntos cada 4º (sin remuestreo, para que pese poco)
const gratLines = [];
for (let lon = -180; lon < 180; lon += 15) {
  const line = [];
  for (let lat = -80; lat <= 80; lat += 4) line.push([lon, lat]);
  gratLines.push(line);
}
for (let lat = -75; lat <= 75; lat += 15) {
  const line = [];
  for (let lon = -180; lon <= 180; lon += 4) line.push([lon, lat]);
  gratLines.push(line);
}
let graticule = "";
gratLines.forEach((line) => {
  let previous = null;
  line.forEach((point) => {
    const projected = proj(point);
    const visible = projected && Number.isFinite(projected[0]) && proj.invert && (() => {
      const r = proj.rotate();
      const toRad = Math.PI / 180;
      const lambda = (point[0] + r[0]) * toRad, phi = point[1] * toRad, phi0 = -r[1] * toRad;
      const cosc = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda);
      return Math.acos(Math.max(-1, Math.min(1, cosc))) < 160 * toRad;
    })();
    if (!visible) { previous = null; return; }
    const [x, y] = projected.map((v) => Math.round(v));
    if (!previous) graticule += `M${x} ${y}`;
    else {
      const dx = x - previous[0], dy = y - previous[1];
      graticule += `l${dx} ${dy}`.replace(/ -/g, "-");
    }
    previous = [x, y];
  });
});

const pt = (lon, lat) => proj([lon, lat]).map((v) => Math.round(v * 10) / 10);
const box = (w, s, e, n) => { const a = proj([w, n]), b = proj([e, s]), c = proj([w, s]), d = proj([e, n]);
  const xs = [a[0], b[0], c[0], d[0]], ys = [a[1], b[1], c[1], d[1]];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => Math.round(v * 10) / 10); };

const out = {
  attribution: "Límites: IGN (es-atlas) y Natural Earth (world-atlas)",
  views: {
    europe: box(-11, 35, 34, 66),
    costa: box(2.6, 41.55, 3.36, 42.5),
    world: sphereBounds.flat().map((v) => Math.round(v)),
    limits: [sphereBounds[0][0] - 400, sphereBounds[0][1] - 400, sphereBounds[1][0] + 400, sphereBounds[1][1] + 400].map((v) => Math.round(v))
  },
  marker: pt(3.0, 41.92),
  ocean, graticule, farLand, farBorders,
  land, spain, countryBorders, regions, provinceBorders, munis, muniBorders, catMuniBorders, spainShore, spainBorder, gironaCoast,
  places: {
    girona: pt(2.8214, 41.9794), figueres: pt(2.9616, 42.2665), sea: pt(3.245, 41.745),
    barcelona: pt(2.1734, 41.3851), madrid: pt(-3.7038, 40.4168), paris: pt(2.3522, 48.8566),
    london: pt(-0.1276, 51.5072), berlin: pt(13.405, 52.52), amsterdam: pt(4.9041, 52.3676),
    brussels: pt(4.3517, 50.8503), bucharest: pt(26.1025, 44.4268), moscow: pt(37.6173, 55.7558)
  }
};
const json = JSON.stringify(out);
writeFileSync("mapa-europa.json", json);
const sizes = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, JSON.stringify(v).length]));
console.log("total", json.length, sizes);
