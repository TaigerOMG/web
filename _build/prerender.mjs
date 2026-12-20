// Genera HTML estático (SEO) de cada página en los 6 idiomas a partir del diseño original.
// Si una página no tiene texto traducido a un idioma (p. ej. servicios solo en es/ca),
// esa versión se genera igualmente para que los enlaces no den 404, pero con "noindex"
// y sin aparecer en hreflang ni en el sitemap.
// Uso:  npm run build        (necesita Node y Edge o Chrome instalados; antes: npm install)
// Antes de generar las páginas:
//   - crea las versiones ligeras de las imágenes y data/images.json (_build/images.mjs)
//   - minimiza script.js y style.css en script.min.js y style.min.css, que son los que cargan las páginas.
//     Se edita siempre script.js / style.css y se vuelve a ejecutar el build.
//       npm run build -- --only=inmuebles/villa-zen-vistas-mar-lloret-mar-immogirona-301/
// El contenido sigue saliendo de data/*.json: script.js vuelve a pintarlo en el navegador,
// así que la web funciona igual aunque no se haya regenerado; lo único que cambia es lo
// que ve Google en el HTML.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://lacostahaus.com";
const LANGS = ["es", "ca", "en", "fr", "de", "ru"];
const DEFAULT = "es";
const SKIP_DIRS = new Set(["node_modules", "_build", "assets", "data", "api", ".git", "masia", "ideas", "ca", "en", "fr", "de", "ru"]);
const SKIP_ROUTES = new Set(["inmuebles/ficha/"]);
const only = (process.argv.find((arg) => arg.startsWith("--only=")) || "").slice(7);

const readJson = async (name) => JSON.parse(await readFile(join(ROOT, "data", name), "utf8"));
const keysOf = (translations) => LANGS.filter((lang) => translations && translations[lang]);

// ---- 0. Imágenes ligeras, artículos repartidos y archivos minimizados -------------------
await import("./images.mjs");
{
  // data/articles.json (todos los artículos en 6 idiomas) pesa mucho: cada página de artículo
  // carga solo su archivo e idioma, y el listado un índice con lo justo para las tarjetas.
  const source = await readJson("articles.json");
  const dir = join(ROOT, "data", "articles");
  await mkdir(dir, { recursive: true });
  for (const file of await readdir(dir)) if (file.endsWith(".json")) await import("node:fs/promises").then((fs) => fs.unlink(join(dir, file)));
  const pick = (translations, lang) => translations[lang] || translations[DEFAULT] || Object.values(translations)[0] || {};
  const index = {
    translations: source.translations,
    articles: source.articles.map(({ translations, ...meta }) => ({
      ...meta,
      translations: Object.fromEntries(Object.entries(translations).map(([lang, text]) => [lang, {
        category: text.category, date: text.date, title: text.title, excerpt: text.excerpt, read_more: text.read_more
      }]))
    }))
  };
  await writeFile(join(dir, "index.json"), JSON.stringify(index));
  for (const article of source.articles) {
    for (const lang of LANGS) {
      const { translations, ...meta } = article;
      await writeFile(join(dir, `${article.id}.${lang}.json`), JSON.stringify({ ...meta, translations: { [lang]: pick(translations, lang) } }));
    }
  }
}
{
  const esbuild = await import("esbuild");
  const js = await esbuild.transform(await readFile(join(ROOT, "script.js"), "utf8"), { loader: "js", minify: true, target: "es2020", legalComments: "none" });
  await writeFile(join(ROOT, "script.min.js"), js.code);
  const css = await esbuild.transform(await readFile(join(ROOT, "style.css"), "utf8"), { loader: "css", minify: true, target: ["chrome100", "safari15", "firefox100"], legalComments: "none" });
  await writeFile(join(ROOT, "style.min.css"), css.code);
  console.log(`Minimizado: script.min.js ${Math.round(js.code.length / 1024)} KB, style.min.css ${Math.round(css.code.length / 1024)} KB`);
}


// ---- 1. Páginas y en qué idiomas existe su contenido -------------------------------
async function findPages(dir = ROOT, rel = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      out.push(...await findPages(join(dir, entry.name), rel + entry.name + "/"));
    } else if (entry.name === "index.html") {
      out.push(rel);
    }
  }
  return out;
}

async function languagesFor(route, html) {
  const pageType = (html.match(/<body[^>]*data-page="([^"]+)"/) || [])[1] || "home";
  const propertyId = (html.match(/<body[^>]*data-property-id="([^"]+)"/) || [])[1];
  switch (pageType) {
    case "property": {
      if (!propertyId) return null;
      const registry = await readJson("properties.json");
      const entry = registry.properties.find((item) => item.id === propertyId);
      if (!entry) return null;
      const detail = await readJson(entry.data.replace(/^data\//, ""));
      return keysOf(detail.translations);
    }
    case "service": {
      const { services } = await readJson("services.json");
      const service = services.find((item) => route.includes(item.id));
      return service ? keysOf(service.translations) : [DEFAULT];
    }
    case "local-landing": {
      const { landings } = await readJson("local-landings.json");
      const landing = landings.find((item) => item.route === route);
      return landing ? keysOf(landing.translations) : [DEFAULT];
    }
    case "article": {
      const { articles } = await readJson("articles.json");
      const article = articles.find((item) => item.route === route);
      return article ? keysOf(article.translations) : [DEFAULT];
    }
    case "privacy": return keysOf((await readJson("privacy-policy.json")).translations);
    case "cookies": return keysOf((await readJson("cookie-policy.json")).translations);
    case "legal": return keysOf((await readJson("legal-notice.json")).translations);
    case "contact": return keysOf((await readJson("contact.json")).translations);
    case "agent": return keysOf((await readJson("agent.json")).translations);
    default: return keysOf((await readJson("home.json")).translations);
  }
}

// ---- 2. Servidor local: /en/..., /fr/... sirven la página española --------------------
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".mp4": "video/mp4", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json" };
const pageLanguages = new Map();

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const match = path.match(/^\/(ca|en|fr|de|ru)(\/.*)?$/);
      if (match) path = match[2] || "/";
      if (path.endsWith("/")) path += "index.html";
      const file = join(ROOT, path);
      if (!file.startsWith(ROOT) || !existsSync(file) || (await stat(file)).isDirectory()) {
        res.writeHead(404).end("not found");
        return;
      }
      let body = await readFile(file);
      const type = TYPES[extname(file).toLowerCase()] || "application/octet-stream";
      if (type.startsWith("text/html")) {
        const route = path.replace(/^\//, "").replace(/index\.html$/, "");
        const langs = pageLanguages.get(route);
        let html = body.toString("utf8").replace(/\s*<meta name="lch-langs"[^>]*>/g, "");
        if (langs) html = html.replace(/<head>/i, `<head>\n  <meta name="lch-langs" content="${langs.join(",")}">`);
        body = Buffer.from(html);
      }
      res.writeHead(200, { "content-type": type, "cache-control": "no-store" }).end(body);
    } catch (error) {
      res.writeHead(500).end(String(error));
    }
  });
  return new Promise((resolveServer) => server.listen(0, "127.0.0.1", () => resolveServer(server)));
}

// ---- 3. Navegador --------------------------------------------------------------------
async function launchBrowser() {
  const { chromium } = await import("playwright-core");
  const attempts = [];
  if (process.env.CHROME_PATH) attempts.push({ executablePath: process.env.CHROME_PATH });
  attempts.push({ channel: "msedge" }, { channel: "chrome" }, { executablePath: "/usr/bin/google-chrome" });
  for (const options of attempts) {
    try {
      return await chromium.launch({ headless: true, ...options });
    } catch (error) {
      // probar el siguiente
    }
  }
  throw new Error("No se encontró Edge ni Chrome. Instala uno o indica la ruta con CHROME_PATH.");
}

function cleanupInPage({ esRoute, lang }) {
  const base = new URL("/" + esRoute, location.origin);
  const banner = document.getElementById("cookieBanner");
  if (banner) banner.hidden = true;
  document.getElementById("staticPropertyStructuredData")?.remove();
  const fix = (value) => {
    if (!value || /^(#|mailto:|tel:|data:|javascript:|blob:)/i.test(value)) return value;
    let url;
    try { url = new URL(value, base); } catch (error) { return value; }
    if (url.origin !== location.origin) return value;
    return url.pathname + url.search + url.hash;
  };
  document.querySelectorAll("[src],[href],[poster],[data-full],[data-poster],[srcset]").forEach((element) => {
    ["src", "href", "poster", "data-full", "data-poster"].forEach((attribute) => {
      if (element.hasAttribute(attribute)) element.setAttribute(attribute, fix(element.getAttribute(attribute)));
    });
    if (element.hasAttribute("srcset")) {
      element.setAttribute("srcset", element.getAttribute("srcset").split(",").map((part) => {
        const [url, size] = part.trim().split(/\s+/);
        return [fix(url), size].filter(Boolean).join(" ");
      }).join(", "));
    }
  });
  document.documentElement.removeAttribute("data-rendered");
  document.documentElement.setAttribute("data-prerendered", lang);
  return "<!DOCTYPE html>\n" + document.documentElement.outerHTML + "\n";
}

async function render(browser, origin, esRoute, lang) {
  const context = await browser.newContext({ locale: lang === "en" ? "en-GB" : lang, viewport: { width: 1366, height: 900 } });
  await context.route("**/*", (route) => {
    const url = route.request().url();
    return url.startsWith(origin) ? route.continue() : route.abort();
  });
  await context.addInitScript(() => { window.__LCH_PRERENDER__ = true; });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const path = "/" + (lang === DEFAULT ? "" : lang + "/") + esRoute;
  await page.goto(origin + path, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.rendered, null, { timeout: 30000 });
  const state = await page.evaluate(() => document.documentElement.dataset.rendered);
  let html = await page.evaluate(cleanupInPage, { esRoute, lang });
  await context.close();
  html = html.split(origin).join("").replace(/\s*<\/body>\s*<\/html>\s*$/, "\n</body>\n</html>\n");
  return { html, ok: state === "true", errors };
}

// ---- 4. Sitemap --------------------------------------------------------------------------
// <lastmod> solo cambia cuando cambia el contenido de la página (no en cada build), para que
// Google pueda fiarse de la fecha.
const today = new Date().toISOString().slice(0, 10);
const pageUrl = (route, lang) => SITE + "/" + (lang === DEFAULT ? "" : lang + "/") + route.replace(/index\.html$/, "");
const previousLastmod = new Map();
try {
  const old = await readFile(join(ROOT, "sitemap.xml"), "utf8");
  for (const [, url, date] of old.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)) previousLastmod.set(url, date);
} catch (error) {
  // primer build
}
const changedPages = new Set();
const comparable = (html) => html.replace(/([?&]v=)[\w.-]+/g, "$1").replace(/\s+/g, " ");

function sitemapXml(entries) {
  const loc = pageUrl;
  const rows = [];
  for (const { route, langs } of entries) {
    for (const lang of langs) {
      const alternates = langs.map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${loc(route, alt)}"/>`);
      if (langs.includes(DEFAULT)) alternates.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${loc(route, DEFAULT)}"/>`);
      const url = loc(route, lang);
      const lastmod = changedPages.has(url) ? today : (previousLastmod.get(url) || today);
      rows.push(`  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates.join("\n")}\n  </url>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join("\n")}\n</urlset>\n`;
}

// ---- 5. Ejecución --------------------------------------------------------------------------
const routes = (await findPages()).filter((route) => !SKIP_ROUTES.has(route));
const entries = [];
for (const route of routes) {
  const html = await readFile(join(ROOT, route, "index.html"), "utf8");
  if (/<meta name="robots" content="noindex/i.test(html)) continue;
  const langs = await languagesFor(route, html);
  if (!langs || !langs.length) continue;
  pageLanguages.set(route, langs);
  entries.push({ route: route || "index.html", dir: route, langs, render: LANGS });
}

const server = await startServer();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await launchBrowser();
const jobs = entries
  .filter((entry) => !only || entry.dir === only)
  .flatMap((entry) => entry.render.map((lang) => ({ ...entry, lang })));
let done = 0;
const problems = [];
async function worker() {
  while (jobs.length) {
    const job = jobs.shift();
    const { html, ok, errors } = await render(browser, origin, job.dir, job.lang);
    if (!ok || errors.length) problems.push(`${job.lang}/${job.dir}: ${errors.join(" | ") || "render error"}`);
    const outDir = join(ROOT, job.lang === DEFAULT ? "" : job.lang, job.dir);
    await mkdir(outDir, { recursive: true });
    const outFile = join(outDir, "index.html");
    const before = existsSync(outFile) ? await readFile(outFile, "utf8") : "";
    if (comparable(before) !== comparable(html)) changedPages.add(pageUrl(job.dir, job.lang));
    await writeFile(outFile, html);
    done += 1;
    if (process.stdout.isTTY) process.stdout.write(`\r${done} páginas generadas`);
  }
}
// El español primero (las demás versiones parten de él), luego el resto en paralelo.
const spanish = jobs.filter((job) => job.lang === DEFAULT);
const others = jobs.filter((job) => job.lang !== DEFAULT);
jobs.length = 0;
jobs.push(...spanish);
await Promise.all([worker(), worker(), worker()]);
jobs.push(...others);
await Promise.all([worker(), worker(), worker()]);
await browser.close();
server.close();

if (!only) {
  await writeFile(join(ROOT, "sitemap.xml"), sitemapXml(entries));
  await writeFile(join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /ideas/\nDisallow: /inmuebles/ficha/\n\nSitemap: ${SITE}/sitemap.xml\n`);
}
console.log(`\nListo: ${done} páginas.${only ? "" : " sitemap.xml y robots.txt actualizados."}`);
if (problems.length) console.log("Avisos:\n" + problems.map((line) => "  - " + line).join("\n"));
