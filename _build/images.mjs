// Crea versiones ligeras (WebP) de las imágenes que usa la web y escribe data/images.json.
//   - «.thumb.webp» (480 px de ancho): miniaturas de galería y tarjetas en móvil.
//   - «.medium.webp» (hasta 1280 px): tarjetas, portadas y fondos; solo para imágenes que no son
//     de galería, para no duplicar cientos de fotos grandes en el repositorio.
// script.js lee data/images.json para montar srcset con los anchos reales.
// Uso: node _build/images.mjs   (lo llama también _build/prerender.mjs antes de generar las páginas)
import sharp from "sharp";
import { readFile, writeFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const THUMB = 480;
const MEDIUM = 1280;
const RASTER = /\.(jpe?g|png|webp)$/i;
const VARIANT = /\.(thumb|medium)\.webp$/i;

async function walk(dir, filter, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "_build") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, filter, out);
    else if (filter(entry.name, full)) out.push(full);
  }
  return out;
}

function normalize(path) {
  let clean = decodeURIComponent(path.replace(/&quot;|&amp;/g, "")).replace(/^\/+/, "").split(/[?#]/)[0];
  if (clean.startsWith("images/Inmueble/")) clean = "assets/inmueble-masia/" + clean.split("/").pop();
  else if (clean.startsWith("images/")) clean = "assets/" + clean.split("/").pop();
  return clean;
}

const PATTERN = /(?:assets|images)\/[^"'()\s,]+?\.(?:jpe?g|png|webp)/gi;
function collect(text, target) {
  for (const match of text.match(PATTERN) || []) {
    const path = normalize(match);
    if (!VARIANT.test(path)) target.add(path);
  }
}

// Imágenes de galería: aparecen solo en las fichas detalladas de cada inmueble
const gallery = new Set();
const display = new Set();
const dataFiles = await walk(join(ROOT, "data"), (name) => name.endsWith(".json") && !name.startsWith("mapa-") && name !== "images.json");
for (const file of dataFiles) {
  const text = await readFile(file, "utf8");
  const isDetail = file.includes(join("data", "properties") + sep) || file.endsWith("property-masia.json");
  collect(text, isDetail ? gallery : display);
  // Las portadas de vídeo se ven grandes, como la foto principal
  for (const [, poster] of text.matchAll(/"poster"\s*:\s*"([^"]+)"/g)) collect(poster, display);
}
collect(await readFile(join(ROOT, "style.css"), "utf8"), display);
// En el HTML aparecen también las fotos de galería de las fichas: esas siguen contando como galería
const htmlRefs = new Set();
const htmlFiles = await walk(ROOT, (name) => name === "index.html" || name === "404.html");
for (const file of htmlFiles) collect(await readFile(file, "utf8"), htmlRefs);
htmlRefs.forEach((path) => { if (!gallery.has(path)) display.add(path); });

const all = [...new Set([...display, ...gallery])].filter((path) => RASTER.test(path) && existsSync(join(ROOT, path))).sort();
const manifest = {};
let created = 0;
let savedBytes = 0;

async function variant(source, path, suffix, width, quality) {
  const out = join(ROOT, path.replace(/\.[^.]+$/, `.${suffix}.webp`));
  if (existsSync(out) && (await stat(out)).mtimeMs >= (await stat(source)).mtimeMs) return;
  await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toFile(out);
  created += 1;
}

for (const path of all) {
  const source = join(ROOT, path);
  let meta;
  try {
    meta = await sharp(source).metadata();
  } catch (error) {
    continue;
  }
  const rotated = (meta.orientation || 1) >= 5;
  const width = rotated ? meta.height : meta.width;
  const bytes = (await stat(source)).size;
  let thumb = 0;
  let medium = 0;
  if (width > 700) {
    thumb = THUMB;
    await variant(source, path, "thumb", THUMB, 72);
  }
  if (display.has(path) && (width > 1500 || bytes > 150 * 1024 || (/\.png$/i.test(path) && bytes > 50 * 1024))) {
    medium = Math.min(MEDIUM, width);
    await variant(source, path, "medium", medium, 74);
    const out = join(ROOT, path.replace(/\.[^.]+$/, ".medium.webp"));
    savedBytes += Math.max(0, bytes - (await stat(out)).size);
  }
  if (thumb || medium) manifest[path] = [width, thumb, medium];
}

await writeFile(join(ROOT, "data", "images.json"), JSON.stringify(manifest) + "\n");
console.log(`Imágenes: ${all.length} en uso, ${created} versiones nuevas, ${Object.values(manifest).filter((entry) => entry[2]).length} con versión media (${Math.round(savedBytes / 1024)} KB menos por carga completa).`);
