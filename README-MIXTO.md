# Mixto: diseño original + mejoras de SEO

Esta rama (`mixto`) mantiene el diseño y el funcionamiento de la web original
(style.css + script.js + data/*.json) y añade:

- **HTML estático en 6 idiomas.** Cada página se guarda ya pintada, con su texto,
  título, descripción, canonical y hreflang. Antes Google recibía un esqueleto
  vacío y además veía el idioma de su propio navegador (inglés) en las URL españolas.
- **Idiomas por carpeta:** `/` español, `/ca/`, `/en/`, `/fr/`, `/de/`, `/ru/`.
  Los enlaces antiguos con `?lang=en` siguen funcionando.
- **Fichas con títulos (H1) orientados a búsquedas** («Villa con piscina, sauna y
  vistas al mar en venta en Lloret de Mar»), en los 6 idiomas.
- **Datos limpiados:** notas internas que se veían en las descripciones, «Precio: €»
  vacío, ubicaciones con códigos postales y mayúsculas mal puestas.
- **Contacto directo sin formulario** (WhatsApp, teléfono, email, Telegram) y botón
  «Preguntar por WhatsApp» en cada ficha con el inmueble ya escrito en el mensaje.
- **Pie con franja legal discreta** (Aviso legal · Privacidad · Cookies) y nueva
  página de Aviso legal.
- **Cookies en una franja fina** abajo, sin tapar el contenido.
- **Mapa de municipios** en la portada, con los límites reales (IGN). Los municipios
  con inmuebles se resaltan y llevan al catálogo filtrado.
- Imágenes PNG pesadas pasadas a WebP (≈127 MB menos), QR del pie local.

## Velocidad y SEO técnico

- Las páginas cargan **`script.min.js` y `style.min.css`**, versiones minimizadas que
  genera el build. Se edita siempre `script.js` / `style.css` y después `npm run build`.
- **Imágenes ligeras:** el build crea `.thumb.webp` (480 px) para las fotos que se usan
  y `.medium.webp` (hasta 1280 px) para tarjetas, portadas y fondos, y las anota en
  `data/images.json`. La web elige sola la versión adecuada a cada pantalla
  (miniaturas de galería, tarjetas del catálogo y del carrusel, fondos de procesos y
  servicios). Las fotos originales no se tocan.
- La foto principal de cada ficha y la del contacto se piden primero; las portadas de
  artículos y servicios se anuncian en `<head>`. El PDF y el vídeo de una ficha solo se
  descargan al acercarse o al reproducirlos.
- La consulta de inmuebles a la base de datos de la app sale a la vez que el resto de
  datos, en lugar de esperar a que terminen.
- `sitemap.xml`: la fecha `<lastmod>` de cada página solo cambia cuando cambia su
  contenido.

## Ver la web en local

```
npx serve -l 3001 .
```
y abrir http://localhost:3001

## Después de cambiar inmuebles o textos (data/*.json)

La web se ve bien igualmente, porque script.js vuelve a pintar todo desde data/.
Pero para que Google vea el contenido nuevo hay que regenerar el HTML:

```
npm install        (solo la primera vez)
npm run build
```

Usa Microsoft Edge (o Chrome) en modo invisible. Tarda 1–2 minutos y actualiza
también `sitemap.xml` y `robots.txt`. Para una sola página:
`npm run build -- --only=inmuebles/ID-DEL-INMUEBLE/`

Si se publica un inmueble nuevo y aún no se ha regenerado, su ficha funciona en
español y los otros idiomas se abren con `?lang=` (la página 404 redirige sola).

`_build/github-action-ejemplo.yml` es un ejemplo para que GitHub lo regenere solo
en cada cambio de `data/`. No está activo: habría que copiarlo a
`.github/workflows/` y comprobar antes cómo publica la app de inmuebles.

## Pendiente de datos reales

- `data/legal-notice.json`: NIF, domicilio y número AICAT (los campos vacíos no se muestran).
- Mas Candell: la parcela aparece como 10.860 m² en los detalles y 10.680 m² en la descripción.
- Certificado energético en las fichas que no lo tienen.

## Mapa

Mapa interactivo de la portada: empieza en Europa, vuela hasta la Costa Brava y
se puede mover, acercar/alejar (botones, Ctrl + rueda, doble clic, dos dedos en
el móvil) y ampliar. Lejos solo se ven las zonas coloreadas; de cerca, los
nombres y el número de inmuebles.

- `data/mapa-municipios.json`: qué municipios se enlazan y qué palabras se buscan
  en la ubicación de cada inmueble. Si se publica un inmueble en Begur, Palamós,
  Roses, etc., se resalta solo.
- `data/mapa-europa.json`: geografía (IGN y Natural Earth), generada con
  `_build/mapa/gen-europe.mjs`. No hace falta tocarla.
