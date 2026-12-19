// Genera data/mapa-europa.json (mapa de la portada). Solo hace falta si cambia la geografía.
// Requiere: npm install --no-save d3-geo topojson-client world-atlas es-atlas
// Uso: node _build/mapa/gen-europe.mjs  (crea mapa-europa.json en la carpeta actual)
import { readFileSync, writeFileSync } from "node:fs";
import { geoAzimuthalEqualArea, geoPath, geoCentroid, geoBounds } from "d3-geo";
import { feature, mesh, merge } from "topojson-client";

const world = JSON.parse(readFileSync("node_modules/world-atlas/countries-50m.json"));
const es = JSON.parse(readFileSync("node_modules/es-atlas/es/municipalities.json"));

// Proyección de área igual centrada en Europa (como la cartografía oficial europea).
const proj = geoAzimuthalEqualArea().rotate([-10, -52]);
const europeFit = { type: "MultiPoint", coordinates: [[-11, 35], [34, 35], [-24, 64], [30, 71], [44, 55], [-11, 58]] };
proj.fitSize([10000, 8200], europeFit);
proj.clipExtent([[-4200, -3200], [14200, 14500]]);

// Codificador compacto: coordenadas redondeadas y relativas.
function encoder(decimals) {
  const f = 10 ** decimals;
  return (geometry) => {
    let out = "", px = 0, py = 0, started = false, ring = [];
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
const enc0 = encoder(0), enc1 = encoder(1);

// Países (sin España, que viene del IGN con más detalle)
const countries = world.objects.countries;
const near = (g) => {
  const [[w, s], [e, n]] = geoBounds(feature(world, g));
  return e > -45 && w < 75 && n > 12 && s < 82;
};
const others = { type: "GeometryCollection", geometries: countries.geometries.filter((g) => g.id !== "724" && near(g)) };
const land = enc0(merge(world, others.geometries));
const countryBorders = enc0(mesh(world, others, (a, b) => a !== b));
const worldEdges = enc0(mesh(world, others, (a, b) => a === b));

// España (IGN): tierra, comunidades, provincias, contorno
const provinces = es.objects.provinces;
const spain = enc0(merge(es, provinces.geometries));
const regions = enc0(mesh(es, es.objects.autonomous_regions, (a, b) => a !== b));
const provinceBorders = enc0(mesh(es, provinces, (a, b) => a !== b));
const spainEdge = enc0(mesh(es, provinces, (a, b) => a === b));

// Municipios de la provincia de Girona con detalle
const gironaGeoms = es.objects.municipalities.geometries.filter((g) => String(g.id).startsWith("17"));
const munis = gironaGeoms.map((g) => {
  const f = feature(es, g);
  const [cx, cy] = proj(geoCentroid(f));
  return { code: g.id, name: g.properties.name, d: enc1(f), c: [Math.round(cx * 10) / 10, Math.round(cy * 10) / 10] };
});
const muniBorders = enc1(mesh(es, { type: "GeometryCollection", geometries: gironaGeoms }, (a, b) => a !== b));
// Costa (y frontera con Francia) de Girona: bordes exteriores de España que tocan municipios de Girona
const gironaCoast = enc1(mesh(es, es.objects.municipalities, (a, b) => a === b && String(a.id).startsWith("17")));

const pt = (lon, lat) => proj([lon, lat]).map((v) => Math.round(v * 10) / 10);
const box = (w, s, e, n) => { const a = proj([w, n]), b = proj([e, s]), c = proj([w, s]), d = proj([e, n]);
  const xs = [a[0], b[0], c[0], d[0]], ys = [a[1], b[1], c[1], d[1]];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => Math.round(v * 10) / 10); };

const out = {
  attribution: "Límites: IGN (es-atlas) y Natural Earth (world-atlas)",
  views: {
    europe: box(-11, 35, 34, 66),
    costa: box(2.70, 41.655, 3.33, 42.315),
    limits: box(-26, 30, 50, 72)
  },
  marker: pt(3.0, 41.92),
  land, spain, countryBorders, regions, provinceBorders, munis, muniBorders, gironaCoast,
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
