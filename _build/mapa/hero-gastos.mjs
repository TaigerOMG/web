// Imagen del artículo «Gastos e impuestos al comprar una casa en la Costa Brava»:
// silueta completa de España (península, Baleares, Ceuta y Melilla, y Canarias en recuadro),
// Cataluña y Girona resaltadas, la Costa Brava en turquesa y la etiqueta de precio dorada.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoConicConformal, geoPath, geoGraticule, geoContains } from "d3-geo";
import { feature, mesh, merge } from "topojson-client";

const require = createRequire(import.meta.url);
const world = require("world-atlas/countries-50m.json");
const regions = require("es-atlas/es/autonomous_regions.json");
const provinces = require("es-atlas/es/provinces.json");

const W = 1600;
const H = 900;
const r = (n) => Math.round(n * 10) / 10;

const regionGeoms = regions.objects.autonomous_regions.geometries;
const mainGeoms = regionGeoms.filter((g) => !["05", "20"].includes(g.id));
const canaryGeoms = regionGeoms.filter((g) => g.id === "05");
const spainMain = merge(regions, mainGeoms);
const canaries = merge(regions, canaryGeoms);
const catalonia = merge(regions, regionGeoms.filter((g) => g.id === "09"));
const girona = merge(provinces, provinces.objects.provinces.geometries.filter((g) => g.id === "17"));

// Península y Baleares ocupan el centro-derecha; queda sitio a la izquierda para Portugal y el recuadro
const peninsula = { type: "MultiPoint", coordinates: [[-9.4, 43.8], [4.4, 39.9], [-7.5, 36.0], [3.4, 42.5], [-1.9, 35.9]] };
const proj = geoConicConformal().rotate([3.7, 0]).parallels([37, 43]).fitExtent([[430, 54], [1330, 846]], peninsula);
const path = geoPath(proj);
proj.clipExtent([[-20, -20], [W + 20, H + 20]]);

const others = world.objects.countries.geometries.filter((g) => g.id !== "724");
const otherLand = merge(world, others);
const otherBorders = mesh(world, world.objects.countries, (a, b) => a !== b && a.id !== "724" && b.id !== "724");
const regionBorders = mesh(regions, { type: "GeometryCollection", geometries: mainGeoms }, (a, b) => a !== b);
const graticule = geoGraticule().step([2, 2]).extent([[-20, 30], [12, 48]])();

// Costa Brava: costa de la provincia de Girona (sin la frontera con Francia)
const gironaEdge = mesh(provinces, provinces.objects.provinces, (a, b) => a === b && a.id === "17");
const coastParts = [];
for (const line of gironaEdge.coordinates) {
  let current = [];
  for (const [lon, lat] of line) {
    if (lat <= 42.436 && lon >= 2.74) current.push([lon, lat]);
    else if (current.length) {
      coastParts.push(current);
      current = [];
    }
  }
  if (current.length > 1) coastParts.push(current);
}
const costaBrava = { type: "MultiLineString", coordinates: coastParts.filter((part) => part.length > 1) };

// Canarias en un recuadro abajo a la izquierda
const box = { x: 70, y: 676, w: 330, h: 170 };
const canaryProj = geoConicConformal().rotate([15.7, 0]).parallels([27.5, 29.5]).fitExtent([[box.x + 22, box.y + 22], [box.x + box.w - 22, box.y + box.h - 22]], canaries);
const canaryPath = geoPath(canaryProj);

const pin = proj([3.06, 41.82]);
const tagX = 1338;
const tagY = 242;

const svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
<defs>
  <radialGradient id="sea" cx="70%" cy="40%" r="80%"><stop offset="0" stop-color="#0f3346"/><stop offset=".5" stop-color="#0b2236"/><stop offset="1" stop-color="#061020"/></radialGradient>
  <radialGradient id="glow" cx="${r(pin[0] / W * 100)}%" cy="${r(pin[1] / H * 100)}%" r="30%"><stop offset="0" stop-color="#18d2d1" stop-opacity=".22"/><stop offset="1" stop-color="#18d2d1" stop-opacity="0"/></radialGradient>
  <linearGradient id="spain" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#16304b"/><stop offset="1" stop-color="#1d3d5c"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0cf96"/><stop offset="1" stop-color="#b98a45"/></linearGradient>
  <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="line-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity=".45"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#sea)"/>
<path d="${path(graticule)}" fill="none" stroke="#8fd6e0" stroke-opacity=".07" stroke-width="1"/>
<path d="${path(otherLand)}" fill="#11223a" stroke="#8fd6e0" stroke-opacity=".14" stroke-width="1"/>
<path d="${path(otherBorders)}" fill="none" stroke="#8fd6e0" stroke-opacity=".1" stroke-width="1"/>
<path d="${path(spainMain)}" fill="#18d2d1" opacity=".16" filter="url(#soft)"/>
<path d="${path(spainMain)}" fill="url(#spain)"/>
<path d="${path(catalonia)}" fill="#18d2d1" fill-opacity=".07"/>
<path d="${path(girona)}" fill="#18d2d1" fill-opacity=".12"/>
<path d="${path(regionBorders)}" fill="none" stroke="#8fd6e0" stroke-opacity=".2" stroke-width="1" stroke-linejoin="round"/>
<path d="${path(spainMain)}" fill="none" stroke="#9ce3ea" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>
<path d="${path(costaBrava)}" fill="none" stroke="#5fe6e4" stroke-opacity=".7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" filter="url(#line-glow)"/>
<path d="${path(costaBrava)}" fill="none" stroke="#bff6f5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<g>
  <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="14" fill="#0b2034" fill-opacity=".72" stroke="#8fd6e0" stroke-opacity=".32" stroke-width="1.2"/>
  <path d="${canaryPath(canaries)}" fill="#18d2d1" opacity=".14" filter="url(#soft)"/>
  <path d="${canaryPath(canaries)}" fill="url(#spain)" stroke="#9ce3ea" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/>
</g>
<path d="M${r(tagX - 6)} ${r(tagY + 72)} C ${r(tagX - 40)} ${r(tagY + 96)}, ${r(pin[0] + 40)} ${r(pin[1] + 40)}, ${r(pin[0] + 7)} ${r(pin[1] + 4)}" fill="none" stroke="url(#gold)" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<circle cx="${r(pin[0])}" cy="${r(pin[1])}" r="17" fill="#d6ae6f" opacity=".2"/>
<circle cx="${r(pin[0])}" cy="${r(pin[1])}" r="7.5" fill="url(#gold)"/>
<g transform="translate(${r(tagX)} ${r(tagY)}) rotate(-12) scale(.85)" filter="url(#sh)">
  <path d="M0 0 h186 a22 22 0 0 1 22 22 v120 a22 22 0 0 1 -22 22 h-186 l-64 -82 z" fill="rgba(10,24,40,.6)" stroke="url(#gold)" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="-22" cy="82" r="12" fill="none" stroke="url(#gold)" stroke-width="5"/>
  <text x="104" y="116" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="100" fill="url(#gold)">€</text>
</g>
</svg>`;

writeFileSync("/tmp/hero2/hero.html", `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#081423}svg{display:block;width:${W}px;height:${H}px}</style></head><body>${svg}</body></html>`);
console.log("pin", pin.map(Math.round), "svg KB", Math.round(svg.length / 1024));
