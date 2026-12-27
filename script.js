(function () {
  const CONSENT_KEY = "lacostahaus_cookie_consent";
  // La decisión sobre cookies caduca a los 12 meses o cuando cambia la política (AEPD: no más de 24 meses)
  const CONSENT_VERSION = "2026-12-28";
  const CONSENT_MAX_AGE = 365 * 24 * 60 * 60 * 1000;
  function readConsent() {
    try {
      const data = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
      if (!data || data.p !== CONSENT_VERSION || !(Date.now() - data.t < CONSENT_MAX_AGE)) return null;
      return data.v === "accepted" || data.v === "rejected" ? data.v : null;
    } catch (error) {
      return null;
    }
  }
  function writeConsent(value) {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: value, t: Date.now(), p: CONSENT_VERSION }));
    } catch (error) {
      // sin almacenamiento: el aviso volverá a salir en la próxima visita
    }
  }
  const LANG_KEY = "lacostahaus_beta_language";
  const SCROLL_RESTORE_KEY = "lacostahaus_restore_scroll";
  const scriptUrl = document.currentScript ? document.currentScript.src : window.location.href;
  const baseUrl = new URL(".", scriptUrl);
  const DATA_VERSION = "20261228-mixto19";
  const page = document.body.dataset.page || "home";

  // Direcciones de la web anterior con ?lang=xx (el idioma se cambiaba así): se llevan a la página
  // nueva de ese idioma (/en/..., /fr/...) para que Google traslade lo que ya tenía indexado.
  (function redirectLegacyLanguageQuery() {
    if (window.__LCH_PRERENDER__) return;
    const params = new URLSearchParams(window.location.search);
    const lang = params.get("lang");
    if (!["es", "ca", "en", "fr", "de", "ru"].includes(lang)) return;
    const basePath = new URL(".", baseUrl).pathname;
    const relative = window.location.pathname.slice(basePath.length);
    // Las fichas antiguas, borradores y páginas sin versión por idioma lo resuelven por su cuenta
    if (/^(ca|en|fr|de|ru)(\/|$)/.test(relative) || /^(inmuebles\/ficha|ideas|masia)(\/|$)/.test(relative)) return;
    params.delete("lang");
    const query = params.toString();
    window.location.replace(basePath + (lang === "es" ? "" : lang + "/") + relative + (query ? "?" + query : "") + window.location.hash);
  })();

  function repairTextValue(value) {
    if (typeof value !== "string" || !value) return value;

    let repaired = value;
    const directReplacements = [
      ["Â¿", "¿"], ["Â¡", "¡"], ["Â·", "·"], ["â‚¬", "€"],
      ["Ã¡", "á"], ["Ã©", "é"], ["Ã­", "í"], ["Ã³", "ó"], ["Ãº", "ú"],
      ["Ã", "Á"], ["Ã‰", "É"], ["Ã", "Í"], ["Ã“", "Ó"], ["Ãš", "Ú"],
      ["Ã±", "ñ"], ["Ã‘", "Ñ"], ["Ã¼", "ü"], ["Ãœ", "Ü"],
      ["Ã ", "à"], ["Ã¨", "è"], ["Ã¬", "ì"], ["Ã²", "ò"], ["Ã¹", "ù"],
      ["Ã¢", "â"], ["Ãª", "ê"], ["Ã®", "î"], ["Ã´", "ô"], ["Ã»", "û"],
      ["Ã¤", "ä"], ["Ã«", "ë"], ["Ã¯", "ï"], ["Ã¶", "ö"], ["Ã„", "Ä"],
      ["Ã–", "Ö"], ["ÃŸ", "ß"], ["â€œ", "\""], ["â€", "\""], ["â€™", "'"],
      ["â€“", "-"], ["â€”", "-"], ["â€¦", "..."]
    ];

    directReplacements.forEach(([source, target]) => {
      repaired = repaired.split(source).join(target);
    });

    const wordReplacements = [
      ["Gu?as", "Guías"], ["gu?as", "guías"], ["gu?a", "guía"], ["Gu?a", "Guía"],
      ["Art?culos", "Artículos"], ["art?culos", "artículos"], ["art?culo", "artículo"],
      ["Tasaci?n", "Tasación"], ["tasaci?n", "tasación"], ["valoraci?n", "valoración"],
      ["negociaci?n", "negociación"], ["presentaci?n", "presentación"], ["preparaci?n", "preparación"],
      ["documentaci?n", "documentación"], ["medici?n", "medición"], ["ubicaci?n", "ubicación"],
      ["qu?", "qué"], ["Qu?", "Qué"], ["c?mo", "cómo"], ["C?mo", "Cómo"],
      ["m?s", "más"], ["M?s", "Más"], ["peque?as", "pequeñas"], ["Peque?as", "Pequeñas"],
      ["campa?as", "campañas"], ["org?nico", "orgánico"], ["org?nica", "orgánica"],
      ["percepci?n", "percepción"], ["descripci?n", "descripción"], ["cat?logo", "catálogo"],
      ["pol?tica", "política"], ["t?cnicas", "técnicas"], ["men?", "menú"],
      ["pr?ctico", "práctico"], ["pr?ctica", "práctica"], ["m?todo", "método"],
      ["d?as", "días"], ["m?tricas", "métricas"], ["energ?tico", "energético"],
      ["r?pida", "rápida"], ["r?pido", "rápido"], ["m?ximo", "máximo"],
      ["?til", "útil"], ["?tiles", "útiles"], ["?nico", "único"], ["?nica", "única"],
      ["fricci?n", "fricción"], ["atenci?n", "atención"], ["internaci?n", "internación"],
      ["v?deo", "vídeo"], ["v?deo", "vídeo"], ["plazos de venta", "plazos de venta"],
      ["Mis ? jour", "Mis à jour"], ["r?f?rencement", "référencement"], ["n?gociation", "négociation"],
      ["pr?parer", "préparer"], ["pr?sentation", "présentation"], ["d?tails", "détails"],
      ["propri?taires", "propriétaires"], ["v?rifier", "vérifier"], ["d?lais", "délais"],
      ["acc?l?rent", "accélèrent"], ["s?rieuses", "sérieuses"], ["s?rieux", "sérieux"],
      ["?viter", "éviter"], ["sur?valu?e", "surévaluée"], ["march?", "marché"],
      ["K?ufer", "Käufer"], ["k?nnen", "können"], ["f?r", "für"], ["?ber", "über"],
      ["Ver?ffentlichung", "Veröffentlichung"], ["Pr?fung", "Prüfung"], ["K?uferfilterung", "Käuferfilterung"],
      ["Stra?e", "Straße"]
    ];

    wordReplacements.forEach(([source, target]) => {
      repaired = repaired.split(source).join(target);
    });

    return repaired;
  }

  function repairContent(value) {
    if (Array.isArray(value)) {
      return value.map((item) => repairContent(item));
    }
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, repairContent(item)])
      );
    }
    return repairTextValue(value);
  }

  let site = null;
  let homeData = null;
  let propertiesData = null;
  // Versiones ligeras de las imágenes (data/images.json): ruta → [ancho, ancho miniatura, ancho medio]
  let imageManifest = {};
  let currentLanguage = "es";
  let currentText = null;
  let propertyGalleryItems = [];
  let propertyGalleryIndex = 0;

  const propertyMapLabels = {
    es: "Abrir ubicación en Google Maps",
    ca: "Obrir la ubicació a Google Maps",
    en: "Open location in Google Maps",
    fr: "Ouvrir l'emplacement dans Google Maps",
    de: "Standort in Google Maps öffnen",
    ru: "Открыть местоположение в Google Maps"
  };

  const mapConsentLabels = {
      "es": {
          "text": "Este mapa es de Google Maps. Al mostrarlo, Google instala sus propias cookies.",
          "show": "Mostrar mapa"
      },
      "ca": {
          "text": "Aquest mapa és de Google Maps. En mostrar-lo, Google instal·la les seves pròpies cookies.",
          "show": "Mostrar el mapa"
      },
      "en": {
          "text": "This map is from Google Maps. When it loads, Google sets its own cookies.",
          "show": "Show map"
      },
      "fr": {
          "text": "Cette carte provient de Google Maps. En l'affichant, Google dépose ses propres cookies.",
          "show": "Afficher la carte"
      },
      "de": {
          "text": "Diese Karte stammt von Google Maps. Beim Anzeigen setzt Google eigene Cookies.",
          "show": "Karte anzeigen"
      },
      "ru": {
          "text": "Эта карта загружается из Google Maps. При её показе Google устанавливает собственные cookie.",
          "show": "Показать карту"
      }
  };

  const videoLoadingLabels = {
    es: "Cargando video...",
    ca: "Carregant video...",
    en: "Loading video...",
    fr: "Chargement de la video...",
    de: "Video wird geladen...",
    ru: "Loading video..."
  };

  const propertyContactLabels = {
    es: "Contactar por este inmueble",
    ca: "Contactar per aquest immoble",
    en: "Contact us about this property",
    fr: "Nous contacter pour ce bien",
    de: "Kontakt zu dieser Immobilie",
    ru: "Связаться по этому объекту"
  };

  const contactFormStatusLabels = {
    es: {
      sending: "Enviando mensaje…",
      success: "Mensaje enviado correctamente. Te contactaremos pronto.",
      error: "No se ha podido enviar ahora. Puedes abrir Telegram y enviarlo manualmente.",
      fallback: "Abrir Telegram"
    },
    ca: {
      sending: "Enviant el missatge…",
      success: "Missatge enviat correctament. Et contactarem aviat.",
      error: "No s'ha pogut enviar ara. Pots obrir Telegram i enviar-lo manualment.",
      fallback: "Obrir Telegram"
    },
    en: {
      sending: "Sending message…",
      success: "Message sent successfully. We will contact you soon.",
      error: "The message could not be sent now. You can open Telegram and send it manually.",
      fallback: "Open Telegram"
    },
    fr: {
      sending: "Envoi du message…",
      success: "Message envoyé. Nous vous contacterons bientôt.",
      error: "Le message n'a pas pu être envoyé. Vous pouvez ouvrir Telegram et l'envoyer manuellement.",
      fallback: "Ouvrir Telegram"
    },
    de: {
      sending: "Nachricht wird gesendet…",
      success: "Nachricht erfolgreich gesendet. Wir melden uns bald.",
      error: "Die Nachricht konnte nicht gesendet werden. Sie können Telegram öffnen und sie manuell senden.",
      fallback: "Telegram öffnen"
    },
    ru: {
      sending: "Сообщение отправляется…",
      success: "Сообщение отправлено. Мы скоро свяжемся с вами.",
      error: "Сообщение не удалось отправить. Можно открыть Telegram и отправить его вручную.",
      fallback: "Открыть Telegram"
    }
  };

  const contactPropertyLabels = {
    es: "Consulta sobre",
    ca: "Consulta sobre",
    en: "Enquiry about",
    fr: "Demande sur",
    de: "Anfrage zu",
    ru: "Запрос по объекту"
  };

  const propertyDetailsToggleLabels = {
    es: { more: "Ver más detalles", less: "Mostrar menos" },
    ca: { more: "Veure mes detalls", less: "Mostrar menys" },
    en: { more: "View more details", less: "Show less" },
    fr: { more: "Voir plus de détails", less: "Afficher moins" },
    de: { more: "Mehr Details anzeigen", less: "Weniger anzeigen" },
    ru: { more: "Показать больше деталей", less: "Показать меньше" }
  };

  const currencyLabels = {
    es: "Cambio aproximado",
    ca: "Canvi aproximat",
    en: "Approximate exchange",
    fr: "Change approximatif",
    de: "Ungefährer Wechselkurs",
    ru: "Примерный курс"
  };

  const catalogFilterLabels = {
    es: {
      price: "Precio",
      search: "Buscar",
      searchPlaceholder: "Nombre o localidad",
      location: "Localidad",
      allLocations: "Todas las localidades",
      sort: "Orden",
      recommended: "Orden recomendado",
      lowHigh: "Precio: de menos a más",
      highLow: "Precio: de más a menos",
      name: "Nombre A-Z",
      min: "Precio mín.",
      max: "Precio máx.",
      noResults: "No hay inmuebles que coincidan con la búsqueda."
    },
    ca: {
      price: "Preu",
      search: "Cercar",
      searchPlaceholder: "Nom o localitat",
      location: "Localitat",
      allLocations: "Totes les localitats",
      sort: "Ordre",
      recommended: "Ordre recomanat",
      lowHigh: "Preu: de menys a més",
      highLow: "Preu: de més a menys",
      name: "Nom A-Z",
      min: "Preu mín.",
      max: "Preu màx.",
      noResults: "No hi ha immobles que coincideixin amb la cerca."
    },
    en: {
      price: "Price",
      search: "Search",
      searchPlaceholder: "Name or location",
      location: "Location",
      allLocations: "All locations",
      sort: "Order",
      recommended: "Recommended order",
      lowHigh: "Price: low to high",
      highLow: "Price: high to low",
      name: "Name A-Z",
      min: "Min. price",
      max: "Max. price",
      noResults: "No properties match the search."
    },
    fr: {
      price: "Prix",
      search: "Rechercher",
      searchPlaceholder: "Nom ou localité",
      location: "Localité",
      allLocations: "Toutes les localités",
      sort: "Ordre",
      recommended: "Ordre recommandé",
      lowHigh: "Prix : du plus bas au plus haut",
      highLow: "Prix : du plus haut au plus bas",
      name: "Nom A-Z",
      min: "Prix min.",
      max: "Prix max.",
      noResults: "Aucun bien ne correspond à la recherche."
    },
    de: {
      price: "Preis",
      search: "Suchen",
      searchPlaceholder: "Name oder Ort",
      location: "Ort",
      allLocations: "Alle Orte",
      sort: "Sortierung",
      recommended: "Empfohlene Reihenfolge",
      lowHigh: "Preis: niedrig bis hoch",
      highLow: "Preis: hoch bis niedrig",
      name: "Name A-Z",
      min: "Preis min.",
      max: "Preis max.",
      noResults: "Keine Immobilien entsprechen der Suche."
    },
    ru: {
      price: "\u0426\u0435\u043d\u0430",
      search: "\u041f\u043e\u0438\u0441\u043a",
      searchPlaceholder: "\u041d\u0430\u0437\u0432\u0430\u043d\u0438\u0435 \u0438\u043b\u0438 \u043c\u0435\u0441\u0442\u043e",
      location: "\u041c\u0435\u0441\u0442\u043e",
      allLocations: "\u0412\u0441\u0435 \u043c\u0435\u0441\u0442\u0430",
      sort: "\u041f\u043e\u0440\u044f\u0434\u043e\u043a",
      recommended: "\u0420\u0435\u043a\u043e\u043c\u0435\u043d\u0434\u0443\u0435\u043c\u044b\u0439 \u043f\u043e\u0440\u044f\u0434\u043e\u043a",
      lowHigh: "\u0426\u0435\u043d\u0430: \u043e\u0442 \u043d\u0438\u0437\u043a\u043e\u0439 \u043a \u0432\u044b\u0441\u043e\u043a\u043e\u0439",
      highLow: "\u0426\u0435\u043d\u0430: \u043e\u0442 \u0432\u044b\u0441\u043e\u043a\u043e\u0439 \u043a \u043d\u0438\u0437\u043a\u043e\u0439",
      name: "\u0418\u043c\u044f A-Z",
      min: "\u0426\u0435\u043d\u0430 \u043c\u0438\u043d.",
      max: "\u0426\u0435\u043d\u0430 \u043c\u0430\u043a\u0441.",
      noResults: "\u041d\u0435\u0442 \u043e\u0431\u044a\u0435\u043a\u0442\u043e\u0432 \u043f\u043e \u044d\u0442\u043e\u043c\u0443 \u043f\u043e\u0438\u0441\u043a\u0443."
    }
  };

  const currencyFallbackRates = {
    USD: 1.08,
    RUB: 95,
    GBP: 0.84,
    CHF: 0.93
  };

  const footerUtilityLabels = {
    es: { articles: "Guías", doubts: "Preguntas" },
    ca: { articles: "Guies", doubts: "Preguntes" },
    en: { articles: "Guides", doubts: "Seller FAQ" },
    fr: { articles: "Guides", doubts: "Questions" },
    de: { articles: "Ratgeber", doubts: "Fragen" },
    ru: { articles: "Статьи", doubts: "Вопросы" }
  };

  const doubtsNavLabels = {
    es: {
      title: "Guías",
      items: [
        { label: "Vender sin malvender", route: "articulos/vender-casa-lujo-costa-brava/" },
        { label: "Precio alto", route: "articulos/tasacion-vivienda-costa-brava/" },
        { label: "Meses sin ofertas", route: "articulos/casa-meses-en-venta-sin-ofertas/" },
        { label: "Documentación", route: "articulos/documentacion-vender-casa-costa-brava/" },
        { label: "Inmobiliaria o particular", route: "articulos/vender-con-inmobiliaria-o-particular/" }
      ]
    },
    ca: {
      title: "Guies",
      items: [
        { label: "Vendre sense malvendre", route: "articulos/vender-casa-lujo-costa-brava/" },
        { label: "Preu massa alt", route: "articulos/tasacion-vivienda-costa-brava/" },
        { label: "Mesos sense ofertes", route: "articulos/casa-meses-en-venta-sin-ofertas/" },
        { label: "Documentacio", route: "articulos/documentacion-vender-casa-costa-brava/" },
        { label: "Immobiliaria o particular", route: "articulos/vender-con-inmobiliaria-o-particular/" }
      ]
    },
    en: {
      title: "Guides",
      items: [
        { label: "Sell without losing value", route: "articulos/vender-casa-lujo-costa-brava/" },
        { label: "Price too high", route: "articulos/tasacion-vivienda-costa-brava/" },
        { label: "Months without offers", route: "articulos/casa-meses-en-venta-sin-ofertas/" },
        { label: "Documents", route: "articulos/documentacion-vender-casa-costa-brava/" },
        { label: "Agency or private", route: "articulos/vender-con-inmobiliaria-o-particular/" }
      ]
    },
    fr: {
      title: "Guides",
      items: [
        { label: "Vendre sans brader", route: "articulos/vender-casa-lujo-costa-brava/" },
        { label: "Prix trop élevé", route: "articulos/tasacion-vivienda-costa-brava/" },
        { label: "Mois sans offres", route: "articulos/casa-meses-en-venta-sin-ofertas/" },
        { label: "Documents", route: "articulos/documentacion-vender-casa-costa-brava/" },
        { label: "Agence ou seul", route: "articulos/vender-con-inmobiliaria-o-particular/" }
      ]
    },
    de: {
      title: "Ratgeber",
      items: [
        { label: "Ohne Wertverlust verkaufen", route: "articulos/vender-casa-lujo-costa-brava/" },
        { label: "Zu hoher Preis", route: "articulos/tasacion-vivienda-costa-brava/" },
        { label: "Monate ohne Angebote", route: "articulos/casa-meses-en-venta-sin-ofertas/" },
        { label: "Unterlagen", route: "articulos/documentacion-vender-casa-costa-brava/" },
        { label: "Makler oder privat", route: "articulos/vender-con-inmobiliaria-o-particular/" }
      ]
    },
    ru: {
      title: "Статьи",
      items: [
        { label: "Продать без потери цены", route: "articulos/vender-casa-lujo-costa-brava/" },
        { label: "Завышенная цена", route: "articulos/tasacion-vivienda-costa-brava/" },
        { label: "Месяцы без оферт", route: "articulos/casa-meses-en-venta-sin-ofertas/" },
        { label: "Документы", route: "articulos/documentacion-vender-casa-costa-brava/" },
        { label: "Агентство или самому", route: "articulos/vender-con-inmobiliaria-o-particular/" }
      ]
    }
  };

  const ideaPoolStateKey = "lacostahaus_idea_pool_state";

  const serviceClassById = {
    "personal-shopper": "service-card-home--personal-shopper",
    "tasacion-estrategica": "service-card-home--tasacion",
    "venta-internacional": "service-card-home--venta-internacional"
  };

  const serviceHeroImages = {
    "personal-shopper": "assets/servicio-personal-shopper.webp",
    "tasacion-estrategica": "assets/servicio-tasacion-estrategica.webp",
    "venta-internacional": "assets/venta-internacional-hero.webp"
  };

  const articleHeroImages = {
    "comprar-casa-costa-brava": "assets/articulo-compra-costa-brava-hero.webp",
    "vender-inmueble-clientes-internacionales": "assets/articulo-venta-internacional-hero.webp",
    "tasacion-vivienda-costa-brava": "assets/articulo-tasacion-costa-brava-hero.webp",
    "vender-casa-lujo-costa-brava": "assets/articulo-vender-casa-lujo-hero.webp",
    "casa-meses-en-venta-sin-ofertas": "assets/articulo-casa-meses-venta-hero-v2.webp",
    "documentacion-vender-casa-costa-brava": "assets/articulo-documentacion-vender-casa-hero.webp",
    "gastos-impuestos-comprar-casa-costa-brava": "assets/articulo-gastos-comprar-casa-hero.webp",
    "vender-con-inmobiliaria-o-particular": "assets/articulo-inmobiliaria-o-particular-hero.webp"
  };

  const serviceSectionImages = {
    "personal-shopper": [
      {
        src: "assets/personal-shopper-busqueda-criterio.webp",
        alt: "Selección de propiedades en Costa Brava con mapa y criterios de búsqueda"
      },
      {
        src: "assets/personal-shopper-para-quien.webp",
        alt: "Comparativa de zonas y propiedades para compradores internacionales e inversores"
      },
      {
        src: "assets/personal-shopper-como-trabajamos.webp",
        alt: "Dossier de inmuebles preseleccionados, agenda de visitas y análisis de compra"
      }
    ],
    "tasacion-estrategica": [
      {
        src: "assets/tasacion-mas-que-precio.webp",
        alt: "Dossier de valoración inmobiliaria con fotos, planos y datos de mercado"
      },
      {
        src: "assets/tasacion-que-analizamos.webp",
        alt: "Análisis de precio, planos y factores clave para valorar una vivienda"
      },
      {
        src: "assets/tasacion-para-propietarios.webp",
        alt: "Estrategia de valoración para propietarios con fotos y datos de mercado"
      }
    ],
    "venta-internacional": [
      {
        src: "assets/venta-internacional-presentacion.webp",
        alt: "Dossier premium y presentación visual para comprador internacional"
      },
      {
        src: "assets/venta-internacional-multilingue.webp",
        alt: "Asesoría inmobiliaria multilingüe para clientes internacionales"
      },
      {
        src: "assets/venta-internacional-canales.webp",
        alt: "Estrategia digital y análisis de canales inmobiliarios internacionales"
      }
    ]
  };

  const articleSectionImages = {
    "comprar-casa-costa-brava": [
      {
        src: "assets/articulo-compra-zona-costa-brava.webp",
        alt: "Mapa de la Costa Brava con zonas, privacidad y acceso al mar"
      },
      {
        src: "assets/articulo-compra-revisar-antes-visitar.webp",
        alt: "Checklist y dossier para filtrar inmuebles antes de visitar"
      },
      {
        src: "assets/articulo-compra-encaje-uso.webp",
        alt: "Comparativa visual de inmuebles según uso, costes y potencial"
      }
    ],
    "vender-inmueble-clientes-internacionales": [
      {
        src: "assets/articulo-claridad-comprador-internacional.webp",
        alt: "Ficha inmobiliaria clara con planos, fotos y documentación"
      },
      {
        src: "assets/articulo-idiomas-confianza.webp",
        alt: "Comunicación multilingüe y confianza con compradores internacionales"
      },
      {
        src: "assets/articulo-medicion-contactos.webp",
        alt: "Medición de contactos y canales de marketing inmobiliario"
      }
    ],
    "tasacion-vivienda-costa-brava": [
      {
        src: "assets/articulo-tasacion-precio-no-aislado.webp",
        alt: "Valoración de vivienda premium con datos de mercado y Costa Brava al fondo"
      },
      null,
      {
        src: "assets/articulo-casa-sobrevalorada-estrategia-v2.webp",
        alt: "Valoración estratégica para ajustar el precio antes de publicar"
      },
      {
        src: "assets/articulo-tasacion-datos-preparar.webp",
        alt: "Documentación, planos, llaves y fotografías para preparar una tasación"
      },
      {
        src: "assets/articulo-casa-sobrevalorada-senales-v2.webp",
        alt: "Señales de sobrevaloración en el precio de una vivienda premium"
      },
      {
        src: "assets/articulo-casa-sobrevalorada-presentacion-v2.webp",
        alt: "Presentación premium para defender el valor real de una propiedad"
      }
    ],
    "vender-casa-lujo-costa-brava": [
      {
        src: "assets/articulo-vender-casa-lujo-precio.webp",
        alt: "Análisis de precio y posicionamiento para vender una vivienda de lujo"
      },
      {
        src: "assets/articulo-preparar-no-reformar-todo.webp",
        alt: "Preparacion selectiva de una villa premium sin necesidad de reformarlo todo"
      },
      {
        src: "assets/articulo-preparar-sesion-fotos.webp",
        alt: "Villa mediterranea preparada para una sesion de fotografia inmobiliaria"
      },
      {
        src: "assets/articulo-vender-casa-lujo-presentacion.webp",
        alt: "Dossier premium para presentar una villa o masía antes de vender"
      },
      {
        src: "assets/articulo-vender-casa-lujo-estrategia.webp",
        alt: "Estrategia comercial y valoración para evitar quemar una propiedad premium"
      },
      {
        src: "assets/articulo-tiempo-factores.webp",
        alt: "Factores de precio, ubicacion, presentacion y demanda que aceleran o frenan una venta premium"
      },
      {
        src: "assets/articulo-tiempo-revisar-estrategia.webp",
        alt: "Revision de estrategia inmobiliaria con calendario, analitica y dossier LacostaHaus"
      },
      {
        src: "assets/articulo-vender-casa-lujo-inmobiliaria.webp",
        alt: "Estrategia inmobiliaria para compradores cualificados en Costa Brava"
      }
    ],
    "casa-meses-en-venta-sin-ofertas": [
      {
        src: "assets/articulo-casa-meses-venta-diagnostico-v2.webp",
        alt: "Diagnostico comercial de una vivienda premium que lleva meses en venta"
      },
      {
        src: "assets/articulo-casa-meses-venta-precio-v2.webp",
        alt: "Revision de precio, demanda y posicionamiento antes de relanzar una propiedad"
      },
      {
        src: "assets/articulo-casa-meses-venta-relanzar-v2.webp",
        alt: "Relanzamiento profesional de una propiedad premium hacia compradores cualificados"
      }
    ],
    "documentacion-vender-casa-costa-brava": [
      {
        src: "assets/articulo-documentacion-tambien-vende.webp",
        alt: "Dossier inmobiliario con fotos, planos y checklist para vender con confianza"
      },
      {
        src: "assets/articulo-documentacion-preparar.webp",
        alt: "Documentos, certificado energetico, planos y llaves preparados para vender una casa"
      },
      {
        src: "assets/articulo-documentacion-vender-mejor.webp",
        alt: "Dossier LacostaHaus, tablet con galeria y llaves para una venta inmobiliaria ordenada"
      }
    ],
    "vender-con-inmobiliaria-o-particular": [
      {
        src: "assets/articulo-inmobiliaria-comision.webp",
        alt: "Analisis de comision, valor y estrategia para vender una vivienda premium"
      },
      {
        src: "assets/articulo-inmobiliaria-especializada.webp",
        alt: "Dossier boutique, mapa internacional y seguimiento de compradores cualificados"
      },
      {
        src: "assets/articulo-inmobiliaria-vender-solo-caro.webp",
        alt: "Comparativa entre gestion desordenada y venta inmobiliaria profesional"
      }
    ]
  };

  const serviceFallbackCopy = {
    es: {
      kicker: "Servicio boutique",
      section_title: "Servicio inmobiliario con criterio",
      aside_title: "Incluye",
      cta: "Solicitar información",
      benefits: ["Análisis personalizado.", "Selección de oportunidades.", "Acompañamiento cercano.", "Comunicación clara.", "Seguimiento del proceso."],
      sections: [
        { title: "Enfoque personalizado", paragraphs: ["Adaptamos el servicio al objetivo real del cliente, al tipo de inmueble y a la zona de interés en Costa Brava."] },
        { title: "Decisiones mejor filtradas", paragraphs: ["Trabajamos con criterios claros para reducir ruido, priorizar oportunidades útiles y facilitar una decisión más segura."] }
      ]
    },
    ca: {
      kicker: "Servei boutique",
      section_title: "Servei immobiliari amb criteri",
      aside_title: "Inclou",
      cta: "Sol·licitar informació",
      benefits: ["Anàlisi personalitzada.", "Selecció d'oportunitats.", "Acompanyament proper.", "Comunicació clara.", "Seguiment del procés."],
      sections: [
        { title: "Enfocament personalitzat", paragraphs: ["Adaptem el servei a l'objectiu real del client, al tipus d'immoble i a la zona d'interès a la Costa Brava."] },
        { title: "Decisions millor filtrades", paragraphs: ["Treballem amb criteris clars per reduir soroll, prioritzar oportunitats útils i facilitar una decisió més segura."] }
      ]
    },
    en: {
      kicker: "Boutique service",
      section_title: "Real estate guidance with clear criteria",
      aside_title: "Includes",
      cta: "Request information",
      benefits: ["Personal analysis.", "Opportunity filtering.", "Close guidance.", "Clear communication.", "Process follow-up."],
      sections: [
        { title: "Personal approach", paragraphs: ["We adapt the service to the client's real objective, property type and preferred area on the Costa Brava."] },
        { title: "Better filtered decisions", paragraphs: ["We use clear criteria to reduce noise, prioritise useful opportunities and support a more confident decision."] }
      ]
    },
    fr: {
      kicker: "Service boutique",
      section_title: "Accompagnement immobilier avec critères clairs",
      aside_title: "Inclus",
      cta: "Demander des informations",
      benefits: ["Analyse personnalisée.", "Filtrage des opportunités.", "Accompagnement proche.", "Communication claire.", "Suivi du processus."],
      sections: [
        { title: "Approche personnalisée", paragraphs: ["Nous adaptons le service à l'objectif réel du client, au type de bien et à la zone souhaitée sur la Costa Brava."] },
        { title: "Décisions mieux filtrées", paragraphs: ["Nous travaillons avec des critères clairs pour réduire le bruit, prioriser les opportunités utiles et faciliter une décision plus sûre."] }
      ]
    },
    de: {
      kicker: "Boutique-Service",
      section_title: "Immobilienberatung mit klaren Kriterien",
      aside_title: "Enthält",
      cta: "Information anfragen",
      benefits: ["Persönliche Analyse.", "Filterung von Chancen.", "Enge Begleitung.", "Klare Kommunikation.", "Begleitung des Prozesses."],
      sections: [
        { title: "Persönlicher Ansatz", paragraphs: ["Wir passen den Service an das tatsächliche Ziel, den Immobilientyp und die gewünschte Lage an der Costa Brava an."] },
        { title: "Besser gefilterte Entscheidungen", paragraphs: ["Wir arbeiten mit klaren Kriterien, reduzieren unnötige Optionen und priorisieren sinnvolle Möglichkeiten."] }
      ]
    },
    ru: {
      kicker: "Бутик-сервис",
      section_title: "Недвижимость с понятными критериями",
      aside_title: "Включает",
      cta: "Запросить информацию",
      benefits: ["Персональный анализ.", "Отбор возможностей.", "Близкое сопровождение.", "Понятная коммуникация.", "Контроль процесса."],
      sections: [
        { title: "Персональный подход", paragraphs: ["Мы адаптируем услугу под реальную цель клиента, тип объекта и желаемую зону на Коста-Брава."] },
        { title: "Лучше отфильтрованные решения", paragraphs: ["Мы используем понятные критерии, чтобы убрать лишний шум, выделить полезные возможности и облегчить решение."] }
      ]
    }
  };

  const articleShareLabels = {
    es: { title: "Compartir guía", whatsapp: "WhatsApp", telegram: "Telegram", copy: "Copiar enlace", copied: "Enlace copiado", ctaTitle: "¿Quieres vender con más criterio?", ctaText: "Podemos revisar tu caso, detectar bloqueos y preparar una salida al mercado más cuidada.", ctaButton: "Solicitar valoración" },
    ca: { title: "Compartir guia", whatsapp: "WhatsApp", telegram: "Telegram", copy: "Copiar enllaç", copied: "Enllaç copiat", ctaTitle: "Vols vendre amb més criteri?", ctaText: "Podem revisar el teu cas, detectar bloquejos i preparar una sortida al mercat més cuidada.", ctaButton: "Sol·licitar valoració" },
    en: { title: "Share guide", whatsapp: "WhatsApp", telegram: "Telegram", copy: "Copy link", copied: "Link copied", ctaTitle: "Want to sell with clearer criteria?", ctaText: "We can review your case, identify blockers and prepare a more careful market launch.", ctaButton: "Request valuation" },
    fr: { title: "Partager le guide", whatsapp: "WhatsApp", telegram: "Telegram", copy: "Copier le lien", copied: "Lien copié", ctaTitle: "Vous voulez vendre avec plus de méthode ?", ctaText: "Nous pouvons étudier votre cas, identifier les freins et préparer une mise sur le marché plus soignée.", ctaButton: "Demander une estimation" },
    de: { title: "Ratgeber teilen", whatsapp: "WhatsApp", telegram: "Telegram", copy: "Link kopieren", copied: "Link kopiert", ctaTitle: "Möchten Sie strukturierter verkaufen?", ctaText: "Wir können Ihren Fall prüfen, Hindernisse erkennen und einen sorgfältigeren Marktstart vorbereiten.", ctaButton: "Bewertung anfragen" },
    ru: { title: "Поделиться гидом", whatsapp: "WhatsApp", telegram: "Telegram", copy: "Скопировать ссылку", copied: "Ссылка скопирована", ctaTitle: "Хотите продавать более продуманно?", ctaText: "Мы можем разобрать ваш объект, найти слабые места и подготовить более сильный выход на рынок.", ctaButton: "Запросить оценку" }
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    analytics_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    functionality_storage: "granted",
    security_storage: "granted",
    wait_for_update: 500
  });

  function jsonUrl(name) {
    const url = new URL("data/" + name, baseUrl);
    url.searchParams.set("v", DATA_VERSION);
    return url.href;
  }

  async function loadJson(name) {
    const response = await fetch(jsonUrl(name));
    if (!response.ok) throw new Error("No se pudo cargar " + name);
    return repairContent(await response.json());
  }

  async function loadJsonPath(path) {
    const url = new URL(path, baseUrl);
    url.searchParams.set("v", DATA_VERSION);
    const response = await fetch(url.href);
    if (!response.ok) throw new Error("No se pudo cargar " + path);
    return repairContent(await response.json());
  }

  async function loadOptionalJson(name) {
    try {
      return await loadJson(name);
    } catch (error) {
      return null;
    }
  }

  function backendIsReady(config) {
    return Boolean(config?.enabled && config.supabaseUrl && config.anonKey);
  }

  function normalizeSupabaseUrl(url) {
    return String(url || "").replace(/\/+$/, "");
  }

  function backendHeaders(config) {
    return {
      apikey: config.anonKey,
      Authorization: "Bearer " + config.anonKey,
      Accept: "application/json"
    };
  }

  function onlinePropertyRoute(row) {
    return row.route || `inmuebles/ficha/?id=${encodeURIComponent(row.id)}`;
  }

  function onlinePropertyToRegistry(row) {
    return {
      id: row.id,
      route: onlinePropertyRoute(row),
      image: row.image_url || row.image || "",
      types: row.types || [],
      translations: row.card_translations || {},
      propertyData: row.property_data || null,
      isOnlineProperty: true,
      showHome: row.show_home !== false,
      homeHero: row.home_hero === true,
      sortOrder: row.sort_order || 0
    };
  }

  function mergeOnlineProperties(localData, onlineItems, sourceMode) {
    const onlineProperties = (onlineItems || []).map(onlinePropertyToRegistry);
    if (!onlineProperties.length) return localData;

    if (sourceMode === "online") {
      return {
        ...localData,
        homeHeroProperty: onlineProperties.find((property) => property.homeHero)?.id || onlineProperties[0].id,
        homeFeatured: onlineProperties.filter((property) => property.showHome).map((property) => property.id),
        catalog: onlineProperties.map((property) => property.id),
        properties: onlineProperties
      };
    }

    const byId = new Map((localData.properties || []).map((property) => [property.id, property]));
    onlineProperties.forEach((property) => byId.set(property.id, property));
    const onlineIds = onlineProperties.map((property) => property.id);
    const catalog = [...onlineIds, ...(localData.catalog || []).filter((id) => !onlineIds.includes(id))];
    const homeFeatured = [
      ...onlineProperties.filter((property) => property.showHome).map((property) => property.id),
      ...(localData.homeFeatured || []).filter((id) => !onlineIds.includes(id))
    ];

    return {
      ...localData,
      homeHeroProperty: onlineProperties.find((property) => property.homeHero)?.id || localData.homeHeroProperty,
      homeFeatured,
      catalog,
      properties: Array.from(byId.values())
    };
  }

  // Pide los inmuebles publicados desde la app; se lanza a la vez que los JSON locales
  async function fetchBackendProperties() {
    const config = await loadOptionalJson("backend-config.json");
    if (!backendIsReady(config)) return null;

    const url = new URL("/rest/v1/properties", normalizeSupabaseUrl(config.supabaseUrl));
    url.searchParams.set("select", "*");
    url.searchParams.set("status", "eq.published");
    url.searchParams.set("order", "sort_order.asc.nullslast,created_at.desc");

    try {
      const response = await fetch(url.href, {
        headers: backendHeaders(config),
        signal: AbortSignal.timeout(3500),
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Supabase properties " + response.status);
      return { rows: await response.json(), sourceMode: config.sourceMode || "merge" };
    } catch (error) {
      console.warn("No se pudieron cargar inmuebles online. Se usa JSON local.", error);
      return null;
    }
  }

  async function loadBackendProperties(localData, onlinePromise = fetchBackendProperties()) {
    const online = await onlinePromise;
    return online ? mergeOnlineProperties(localData, online.rows, online.sourceMode) : localData;
  }

  function getByPath(source, path) {
    return path.split(".").reduce((value, part) => {
      if (value && Object.prototype.hasOwnProperty.call(value, part)) return value[part];
      return undefined;
    }, source);
  }

  function pickTranslation(translations, lang) {
    return translations[lang] || translations.es || Object.values(translations)[0] || {};
  }

  const LANG_PREFIX_RE = /^(ca|en|fr|de|ru)(\/|$)/;

  function pathLanguage() {
    const basePath = new URL(".", baseUrl).pathname;
    const relative = window.location.pathname.replace(basePath, "").replace(/^\/+/, "");
    const match = relative.match(LANG_PREFIX_RE);
    return match ? match[1] : "";
  }

  // El idioma sale de la URL (/en/, /fr/...). Sin prefijo = español.
  // ?lang= se mantiene solo como respaldo para enlaces antiguos y borradores.
  function detectLanguage() {
    const supported = new Set(site.languages.map((lang) => lang.code));
    const fromPath = pathLanguage();
    if (fromPath && supported.has(fromPath)) return fromPath;
    const queryLang = new URLSearchParams(window.location.search).get("lang");
    if (queryLang && supported.has(queryLang)) return queryLang;
    return site.defaultLanguage || "es";
  }

  function cleanRoutePath(route) {
    return String(route || "").replace(/^\/+/, "").replace(/(^|\/)index\.html$/, "$1");
  }

  function languagePrefix(lang) {
    return lang && lang !== (site.defaultLanguage || "es") ? lang + "/" : "";
  }

  function urlForPath(route, lang = currentLanguage) {
    return new URL(languagePrefix(lang) + cleanRoutePath(route), baseUrl).href;
  }

  function absoluteRoute(routeName, lang = currentLanguage) {
    return urlForPath(site.routes[routeName] || site.routes.home, lang);
  }

  function mapOpenUrl(embedUrl) {
    if (!embedUrl) return "";
    try {
      const target = new URL(embedUrl);
      target.searchParams.delete("output");
      return target.href;
    } catch (error) {
      return embedUrl;
    }
  }

  function propertyById(id) {
    if (!propertiesData || !Array.isArray(propertiesData.properties)) return null;
    return propertiesData.properties.find((property) => property.id === id) || null;
  }

  function propertyTranslation(property) {
    if (!property) return {};
    return pickTranslation(property.translations || {}, currentLanguage);
  }

  function propertyUrl(property, lang = currentLanguage) {
    return urlForPath((property && property.route) || site.routes.properties, lang);
  }

  function propertyHasExternalBranding(property) {
    return Boolean(
      property?.otherAgency === true ||
      property?.other_agency === true ||
      property?.propertyData?.media?.other_agency === true
    );
  }

  // Fichas de la web anterior (/inmuebles/ficha/?id=...&lang=...): si el inmueble ya tiene su
  // página propia, se lleva allí, en el idioma que pedía el enlace. Los inmuebles sin página propia
  // (por ejemplo, recién publicados desde la app) se siguen mostrando en la ficha.
  const LEGACY_PROPERTY_IDS = { "masia-port-daro": "mas-candell-hotel-4-estrellas-platja-daro" };

  function redirectLegacyPropertyPage() {
    if (window.__LCH_PRERENDER__ || page !== "property") return false;
    const params = new URLSearchParams(window.location.search);
    const rawId = params.get("id");
    if (!rawId) return false;
    const property = propertyById(LEGACY_PROPERTY_IDS[rawId] || rawId);
    if (!property || !property.route || /(^|\/)ficha\//.test(property.route)) return false;
    params.delete("id");
    params.delete("lang");
    const target = new URL(propertyUrl(property, currentLanguage));
    params.forEach((value, key) => target.searchParams.set(key, value));
    target.hash = window.location.hash;
    if (target.href === window.location.href) return false;
    window.location.replace(target.href);
    return true;
  }

  function agencyEntityId() {
    return (site.siteUrl || "https://lacostahaus.com").replace(/\/+$/, "") + "/#agencia";
  }

  function currentPropertyId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id") || document.body.dataset.propertyId || propertiesData?.homeHeroProperty || "";
  }

  function routeForCurrentPage() {
    if (page === "catalog") return "properties";
    if (page === "contact") return "contact";
    if (page === "cookies") return "cookies";
    if (page === "privacy") return "privacy";
    if (page === "agent") return "agent";
    return "home";
  }

  function currentPathRoute() {
    const basePath = new URL(".", baseUrl).pathname;
    const relative = window.location.pathname.replace(basePath, "").replace(/^\/+/, "").replace(LANG_PREFIX_RE, "");
    return relative || site.routes.home;
  }

  function currentPageUrl(lang = currentLanguage) {
    if (page === "catalog") {
      return urlForPath(site.routes.properties || "inmuebles/", lang);
    }
    if (page === "property") {
      const property = propertyById(currentPropertyId());
      return propertyUrl(property, lang);
    }
    if (page === "service" || page === "article" || page === "articles" || page === "local-landing" || page === "ideas" || page === "legal") {
      return urlForPath(currentPathRoute(), lang);
    }
    if (page === "contact") {
      const target = new URL(absoluteRoute("contact", lang));
      const selectedProperty = new URLSearchParams(window.location.search).get("property");
      if (selectedProperty) target.searchParams.set("property", selectedProperty);
      return target.href;
    }
    return absoluteRoute(routeForCurrentPage(), lang);
  }

  function productionUrlForPath(route, lang = currentLanguage) {
    const origin = (site.siteUrl || window.location.origin).replace(/\/+$/, "");
    return new URL(languagePrefix(lang) + cleanRoutePath(route || site.routes.home), origin + "/").href;
  }

  function productionAssetUrl(assetPath) {
    const origin = (site.siteUrl || window.location.origin).replace(/\/+$/, "");
    return new URL((assetPath || "").replace(/^\/+/, ""), origin + "/").href;
  }

  function ensureMeta(selector, create, update) {
    let element = document.querySelector(selector);
    if (!element) {
      element = create();
      document.head.appendChild(element);
    }
    update(element);
  }

  function ensureLink(rel, hreflang, href) {
    const selector = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
    ensureMeta(selector, () => {
      const link = document.createElement("link");
      link.rel = rel;
      if (hreflang) link.hreflang = hreflang;
      return link;
    }, (link) => {
      link.href = href;
    });
  }

  function availablePageLanguages() {
    const meta = document.querySelector('meta[name="lch-langs"]');
    if (!meta) return null;
    return meta.getAttribute("content").split(",").map((code) => code.trim()).filter(Boolean);
  }

  function setSeo(title, description, imagePath = "assets/og-lacostahaus.jpg") {
    if (title) document.title = title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && description) meta.setAttribute("content", description);

    const route = page === "property"
      ? ((propertyById(currentPropertyId()) || {}).route || site.routes.properties)
      : (page === "service" || page === "article" || page === "articles" || page === "local-landing" || page === "ideas" || page === "legal" ? currentPathRoute() : site.routes[routeForCurrentPage()]);
    const canonical = productionUrlForPath(route, currentLanguage);
    ensureLink("canonical", null, canonical);
    const builtLanguages = availablePageLanguages();
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((link) => {
      const code = link.getAttribute("hreflang");
      if (code !== "x-default" && builtLanguages && !builtLanguages.includes(code)) link.remove();
    });
    (site.languages || []).forEach((language) => {
      if (builtLanguages && !builtLanguages.includes(language.code)) return;
      ensureLink("alternate", language.htmlLang || language.code, productionUrlForPath(route, language.code));
    });
    ensureLink("alternate", "x-default", productionUrlForPath(route, site.defaultLanguage || "es"));
    let robots = document.querySelector('meta[name="robots"]');
    if (builtLanguages && !builtLanguages.includes(currentLanguage)) {
      if (!robots) {
        robots = document.createElement("meta");
        robots.name = "robots";
        document.head.appendChild(robots);
      }
      robots.setAttribute("content", "noindex, follow");
    }
    ensureMeta('meta[property="og:title"]', () => {
      const tag = document.createElement("meta");
      tag.setAttribute("property", "og:title");
      return tag;
    }, (tag) => tag.setAttribute("content", title || document.title));
    ensureMeta('meta[property="og:description"]', () => {
      const tag = document.createElement("meta");
      tag.setAttribute("property", "og:description");
      return tag;
    }, (tag) => tag.setAttribute("content", description || ""));
    ensureMeta('meta[property="og:url"]', () => {
      const tag = document.createElement("meta");
      tag.setAttribute("property", "og:url");
      return tag;
    }, (tag) => tag.setAttribute("content", canonical));
    ensureMeta('meta[property="og:type"]', () => {
      const tag = document.createElement("meta");
      tag.setAttribute("property", "og:type");
      return tag;
    }, (tag) => tag.setAttribute("content", page === "article" ? "article" : "website"));
    ensureMeta('meta[name="twitter:title"]', () => {
      const tag = document.createElement("meta");
      tag.name = "twitter:title";
      return tag;
    }, (tag) => tag.setAttribute("content", title || document.title));
    ensureMeta('meta[name="twitter:description"]', () => {
      const tag = document.createElement("meta");
      tag.name = "twitter:description";
      return tag;
    }, (tag) => tag.setAttribute("content", description || ""));
    ensureMeta('meta[name="twitter:card"]', () => {
      const tag = document.createElement("meta");
      tag.name = "twitter:card";
      return tag;
    }, (tag) => tag.setAttribute("content", "summary_large_image"));
    ensureMeta('meta[property="og:image"]', () => {
      const tag = document.createElement("meta");
      tag.setAttribute("property", "og:image");
      return tag;
    }, (tag) => tag.setAttribute("content", productionAssetUrl(imagePath)));
    ensureMeta('meta[name="twitter:image"]', () => {
      const tag = document.createElement("meta");
      tag.name = "twitter:image";
      return tag;
    }, (tag) => tag.setAttribute("content", productionAssetUrl(imagePath)));
  }

  function setJsonLd(id, data) {
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = id;
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }

  function setGlobalStructuredData() {
    const siteUrl = (site.siteUrl || window.location.origin).replace(/\/+$/, "") + "/";
    const logoUrl = productionAssetUrl(site.searchLogo || site.logo || "assets/google-logo-144x144.png");
    const phone = site.contact?.phone || "+34 722 279 795";
    const email = site.contact?.email || "lacostahaus@gmail.com";

    setJsonLd("lacostaOrganizationStructuredData", {
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      "@id": agencyEntityId(),
      name: site.brand || "LacostaHaus",
      url: siteUrl,
      logo: logoUrl,
      image: logoUrl,
      telephone: phone,
      email,
      sameAs: [site.contact?.telegram, ...Object.values(site.social || {})].filter(Boolean),
      areaServed: ["Costa Brava", "Platja d'Aro", "S'Agaró", "Begur", "Sant Feliu de Guíxols", "Baix Empordà"],
      availableLanguage: ["es", "ca", "ro", "fr", "de", "ru"],
      address: {
        "@type": "PostalAddress",
        addressRegion: "Girona",
        addressCountry: "ES"
      }
    });

    setJsonLd("lacostaWebsiteStructuredData", {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.brand || "LacostaHaus",
      url: siteUrl,
      inLanguage: (site.languages || []).map((language) => language.htmlLang || language.code)
    });
  }

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function detailValue(details, labels) {
    const normalizedLabels = labels.map((label) => normalizeText(label));
    const pair = (details || []).find((item) => normalizedLabels.includes(normalizeText(item?.[0] || "")));
    return pair ? String(pair[1] || "").trim() : "";
  }

  function parseEuroPrice(priceText) {
    const digits = String(priceText || "").replace(/[^\d]/g, "");
    return digits ? Number(digits) : null;
  }

  function propertySchemaType(property, propertyText) {
    const combined = normalizeText([...(property?.types || []), propertyText?.title || ""].join(" "));
    if (combined.includes("piso") || combined.includes("apartamento") || combined.includes("apartment")) return "Apartment";
    if (combined.includes("villa") || combined.includes("casa") || combined.includes("house")) return "House";
    return "Residence";
  }

  function setPropertyStructuredData(registryProperty, propertyData, propertyText, media) {
    const route = registryProperty?.route || `${site.routes.property}?id=${registryProperty?.id || currentPropertyId()}`;
    const canonical = productionUrlForPath(route, currentLanguage);
    const imageUrls = [
      media?.poster || registryProperty?.image,
      ...((media?.images || []).map((image) => image.src))
    ].filter(Boolean).map(productionAssetUrl).filter((url, index, list) => list.indexOf(url) === index).slice(0, 12);
    const details = propertyText.details || [];
    const price = parseEuroPrice(propertyText.price);
    const livingArea = detailValue(details, ["Superficie", "Built", "Surface", "Construidos", "Utile", "Wohnflache"]);
    const bedrooms = detailValue(details, ["Dormitorios", "Habitaciones", "Bedrooms", "Chambres", "Schlafzimmer"]);
    const bathrooms = detailValue(details, ["Banos", "Bathrooms", "Salles de bain", "Badezimmer"]);
    const propertyType = propertySchemaType(registryProperty, propertyText);
    const numericValue = (value) => {
      const parsed = euroAmountFromText(value);
      return parsed > 0 ? parsed : null;
    };
    const locality = String(propertyText.location_text || "").split(/[·|,]/)[0].trim() || "Costa Brava";

    const itemOffered = {
      "@type": propertyType,
      name: propertyText.title,
      description: propertyText.seo_description || (propertyText.description || []).join(" "),
      url: canonical,
      image: imageUrls,
      address: {
        "@type": "PostalAddress",
        addressLocality: locality,
        addressRegion: "Girona",
        addressCountry: "ES"
      }
    };
    const livingAreaValue = numericValue(livingArea);
    const bedroomValue = numericValue(bedrooms);
    const bathroomValue = numericValue(bathrooms);
    if (livingAreaValue !== null) itemOffered.floorSize = { "@type": "QuantitativeValue", value: livingAreaValue, unitCode: "MTK" };
    if (bedroomValue !== null) itemOffered.numberOfBedrooms = bedroomValue;
    if (bathroomValue !== null) itemOffered.numberOfBathroomsTotal = bathroomValue;

    const offer = {
      "@context": "https://schema.org",
      "@type": "Offer",
      name: propertyText.title,
      url: canonical,
      availability: "https://schema.org/InStock",
      priceCurrency: "EUR",
      // La agencia ya está descrita en la página: aquí solo se enlaza (evita una segunda ficha incompleta)
      seller: { "@id": agencyEntityId() },
      itemOffered
    };
    if (price) offer.price = price;
    setJsonLd("propertyStructuredData", offer);

    setJsonLd("propertyBreadcrumbStructuredData", {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.brand || "LacostaHaus", item: productionUrlForPath(site.routes.home, currentLanguage) },
        { "@type": "ListItem", position: 2, name: "Inmuebles", item: productionUrlForPath(site.routes.properties, currentLanguage) },
        { "@type": "ListItem", position: 3, name: propertyText.title, item: canonical }
      ]
    });
  }

  function updateLanguageState() {
    const languageInfo = site.languages.find((lang) => lang.code === currentLanguage) || site.languages[0];
    document.documentElement.lang = languageInfo.htmlLang || currentLanguage;
    localStorage.setItem(LANG_KEY, currentLanguage);
  }

  function updateRoutes() {
    document.querySelectorAll("[data-route]").forEach((element) => {
      element.setAttribute("href", absoluteRoute(element.dataset.route));
    });
  }

  function renderDoubtsMenu() {
    const navList = document.querySelector(".site-nav > ul");
    if (!navList) return;
    navList.querySelector("[data-doubts-menu-item]")?.remove();

    const labels = doubtsNavLabels[currentLanguage] || doubtsNavLabels.es;
    const contactItem = navList.querySelector('[data-route="contact"]')?.closest("li");
    const item = document.createElement("li");
    item.className = "dropdown doubts-dropdown";
    item.dataset.doubtsMenuItem = "";
    item.innerHTML = `
      <a href="${urlForPath("articulos/")}">${labels.title}</a>
      <ul class="dropdown-menu doubts-menu">
        ${labels.items.map((entry) => `<li><a href="${urlForPath(entry.route)}">${entry.label}</a></li>`).join("")}
      </ul>
    `;

    if (contactItem) navList.insertBefore(item, contactItem);
    else navList.appendChild(item);
  }

  function renderLanguageMenu() {
    document.querySelectorAll("[data-language-menu]").forEach((menu) => {
      menu.innerHTML = "";
      site.languages.forEach((language) => {
        const item = document.createElement("li");
        const button = document.createElement("a");
        const href = currentPageUrl(language.code);
        button.className = "language-option";
        button.href = href;
        button.hreflang = language.htmlLang || language.code;
        button.lang = language.htmlLang || language.code;
        button.textContent = language.label;
        button.dataset.lang = language.code;
        if (language.code === currentLanguage) {
          button.classList.add("is-active");
          button.setAttribute("aria-current", "true");
        }
        button.addEventListener("click", () => {
          sessionStorage.setItem(SCROLL_RESTORE_KEY, String(window.scrollY));
        });
        item.appendChild(button);
        menu.appendChild(item);
      });
    });
  }

  function applyStaticTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const value = getByPath(currentText, element.dataset.i18n);
      if (value !== undefined) element.textContent = value;
    });
  }

  function resolveAsset(path) {
    if (!path) return "";
    if (/^(https?:|mailto:|tel:|#)/i.test(path)) return path;
    const siteRootUrl = window.location.origin && window.location.origin !== "null"
      ? new URL("/", window.location.origin + "/")
      : baseUrl;
    const cleanPath = String(path).replace(/^\/+/, "");

    if (path.startsWith("/images/Inmueble/")) {
      return new URL("assets/inmueble-masia/" + path.split("/").pop(), siteRootUrl).href;
    }

    if (path.startsWith("/images/")) {
      return new URL("assets/" + path.split("/").pop(), siteRootUrl).href;
    }

    if (cleanPath.startsWith("assets/")) {
      return new URL(cleanPath, siteRootUrl).href;
    }

    return new URL(cleanPath, baseUrl).href;
  }

  function escapeAttribute(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isVideoSource(src) {
    return /\.mp4(\?|#|$)/i.test(src || "");
  }

  function imageInfo(src) {
    if (!src) return null;
    try {
      const url = new URL(src, window.location.href);
      if (url.origin !== window.location.origin) return null;
      const key = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      const entry = imageManifest[key];
      return entry ? { key, width: entry[0], thumb: entry[1], medium: entry[2] } : null;
    } catch (error) {
      return null;
    }
  }

  function localImageVariant(src, variant) {
    const info = imageInfo(resolveAsset(src));
    if (!info || !info[variant]) return "";
    return resolveAsset(info.key.replace(/\.[^.]+$/, `.${variant}.webp`));
  }

  function imageSrcset(src, includeFull = false) {
    const full = resolveAsset(src);
    if (!full) return "";
    const info = imageInfo(full);
    if (!info) return `${full} 1800w`;
    const sources = [];
    if (info.thumb) sources.push(`${localImageVariant(full, "thumb")} ${info.thumb}w`);
    if (info.medium) sources.push(`${localImageVariant(full, "medium")} ${info.medium}w`);
    if (!info.medium || info.width > info.medium || (includeFull && !sources.length)) sources.push(`${full} ${info.width}w`);
    return sources.join(", ");
  }

  function responsiveImageMarkup(src, alt, sizes, className = "") {
    const full = resolveAsset(src);
    if (!full) return "";
    const preferred = localImageVariant(full, "medium") || full;
    const classAttr = className ? ` class="${escapeAttribute(className)}"` : "";
    return `<img src="${escapeAttribute(preferred)}" srcset="${escapeAttribute(imageSrcset(full))}" sizes="${escapeAttribute(sizes || "100vw")}" alt="${escapeAttribute(alt || "")}"${classAttr} loading="lazy" decoding="async">`;
  }

  function fullImageMarkup(src, alt, className = "") {
    const full = resolveAsset(src);
    if (!full) return "";
    const classAttr = className ? ` class="${escapeAttribute(className)}"` : "";
    return `<img src="${escapeAttribute(full)}" alt="${escapeAttribute(alt || "")}"${classAttr} loading="lazy" decoding="async">`;
  }

  // Ejecuta una acción cuando el elemento está cerca de la pantalla (nunca al generar el HTML)
  function whenNearViewport(element, action) {
    if (window.__LCH_PRERENDER__) return;
    if (!("IntersectionObserver" in window)) {
      action();
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      action();
    }, { rootMargin: "400px 0px" });
    observer.observe(element);
  }

  // La imagen principal de algunas páginas es un fondo CSS o la portada de un vídeo: se anuncia en
  // <head> para que el navegador la pida junto a la hoja de estilos y no después (mejora el LCP).
  function preloadHeroImage() {
    document.head.querySelectorAll("link[data-hero-preload]").forEach((link) => link.remove());
    const cssUrl = (value) => {
      const urls = String(value || "").match(/url\(["']?[^"')]+["']?\)/g) || [];
      return urls.length ? urls[urls.length - 1].replace(/^url\(["']?|["']?\)$/g, "") : "";
    };
    let last = "";
    const hero = document.querySelector("main .article-hero, main .service-detail-hero, main .articles-hero");
    const catalog = document.querySelector("main.catalog-main");
    const video = document.querySelector("[data-property-main] video[poster], .property-media-main video[poster]");
    if (hero) last = cssUrl(getComputedStyle(hero).backgroundImage);
    else if (catalog) last = cssUrl(getComputedStyle(catalog, "::before").backgroundImage);
    else if (video) last = video.getAttribute("poster");
    if (!last || (/\.svg(\?|#|$)/i.test(last) && !catalog)) return;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = last;
    link.setAttribute("fetchpriority", "high");
    link.setAttribute("data-hero-preload", "");
    document.head.insertBefore(link, document.head.querySelector('link[rel="stylesheet"]'));
  }

  function renderFooter() {
    const footer = document.querySelector("[data-site-footer]");
    if (!footer) return;

    const contact = site.contact;
    const footerLabels = footerUtilityLabels[currentLanguage] || footerUtilityLabels.es;
    const legalBarLabels = mixtoLabels("legalBar");
    const socialLinks = [
      {
        label: "Facebook",
        href: site.social?.facebook || "",
        svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#6f8cff" d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.92 3.77-3.92 1.09 0 2.23.2 2.23.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22C18.34 21.24 22 17.08 22 12.06Z"/></svg>'
      },
      {
        label: "Instagram",
        href: site.social?.instagram || "",
        svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ig" x1="4" y1="20" x2="20" y2="4"><stop stop-color="#feda75"/><stop offset=".35" stop-color="#d62976"/><stop offset=".7" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><path fill="url(#ig)" d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm4.5 3.35A4.65 4.65 0 1 1 12 16.65a4.65 4.65 0 0 1 0-9.3Zm0 2A2.65 2.65 0 1 0 12 14.65a2.65 2.65 0 0 0 0-5.3Zm5.15-2.52a1.05 1.05 0 1 1-1.05 1.05 1.05 1.05 0 0 1 1.05-1.05Z"/></svg>'
      },
      {
        label: "X",
        href: site.social?.x || "",
        svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f4f7fb" d="M13.74 10.62 21.02 2h-1.73l-6.32 7.48L7.92 2H2.1l7.64 11.32L2.1 22h1.73l6.68-7.56L15.84 22h5.82l-7.92-11.38Zm-2.36 2.67-.78-1.13L4.45 3.32h2.64l4.97 7.14.77 1.13 6.45 9.18h-2.64l-5.26-7.48Z"/></svg>'
      },
      {
        label: "Telegram",
        href: site.contact?.telegram || "",
        svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#2aabee" d="M21.93 4.18 18.6 19.86c-.25 1.11-.9 1.38-1.82.86l-5.03-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.12 9.32-8.42c.4-.36-.09-.56-.63-.2L5.83 13.36.87 11.81c-1.08-.34-1.1-1.08.23-1.6L20.5 2.72c.9-.34 1.69.2 1.43 1.46Z"/></svg>'
      }
    ];
    footer.innerHTML = `
      <div class="container-custom footer-home-v2__grid">
        <div class="footer-brand-home">
          <img src="${resolveAsset(site.logo)}" alt="LacostaHaus logo" class="footer-home-v2__logo">
          <p>${currentText.footer.text}</p>
          <a href="mailto:${contact.email}">${contact.email}</a>
          <a href="tel:${contact.phone.replace(/\s/g, "")}">${contact.phone}</a>
        </div>
        <div>
          <h2>${currentText.footer.agencyTitle || currentText.footer.quickTitle}</h2>
          <ul>
            <li><a href="${absoluteRoute("home")}">${currentText.nav.home}</a></li>
            <li><a href="${absoluteRoute("agent")}">${currentText.footer.about}</a></li>
            <li><a href="${absoluteRoute("home")}#servicios">${currentText.footer.services}</a></li>
            <li><a href="${absoluteRoute("home")}#proceso">${currentText.footer.process}</a></li>
            <li><a href="${absoluteRoute("contact")}">${currentText.nav.contact}</a></li>
          </ul>
        </div>
        <div>
          <h2>${currentText.footer.propertiesTitle || currentText.nav.properties}</h2>
          <ul>
            <li><a href="${absoluteRoute("properties")}">${currentText.nav.properties}</a></li>
            <li><a href="${absoluteRoute("home")}#destacados">${currentText.footer.featured}</a></li>
            <li><a href="${absoluteRoute("contact")}">${currentText.nav.valuation}</a></li>
          </ul>
        </div>
        <div>
          <h2>${currentText.footer.areasTitle || currentText.footer.usefulTitle}</h2>
          <ul>
            <li><a href="${urlForPath("inmobiliaria-costa-brava/")}">Costa Brava</a></li>
            <li><a href="${urlForPath("inmobiliaria-platja-daro-sagaro/")}">Platja d'Aro · S'Agaró</a></li>
            <li><a href="${urlForPath("inmobiliaria-calonge-torre-valentina/")}">Calonge · Torre Valentina</a></li>
            <li><a href="${urlForPath("articulos/")}">${footerLabels.articles}</a></li>
          </ul>
        </div>
        <div>
          <h2>${currentText.footer.socialTitle}</h2>
          <div class="footer-social-home">
            ${socialLinks.filter((item) => item.href).map((item) => `<a href="${item.href}" aria-label="${item.label}" title="${item.label}">${item.svg}</a>`).join("")}
          </div>
          <a class="footer-agent-qr" href="${absoluteRoute("agent")}" aria-label="Agente inmobiliario Sergiu Crudu">
            ${AGENT_QR_SVG}
            <span>Sergiu Crudu</span>
          </a>
        </div>
      </div>
      <div class="footer-legal-bar">
        <div class="container-custom footer-legal-bar__inner">
          <span>© ${new Date().getFullYear()} LacostaHaus</span>
          <nav aria-label="${legalBarLabels.aria}">
            <a href="${urlForPath("aviso-legal/")}">${legalBarLabels.notice}</a>
            <a href="${absoluteRoute("privacy")}">${legalBarLabels.privacy}</a>
            <a href="${absoluteRoute("cookies")}">${legalBarLabels.cookies}</a>
            <button type="button" class="footer-cookie-settings" data-cookie-settings>${legalBarLabels.settings}</button>
          </nav>
        </div>
      </div>
    `;
  }

  function renderStats() {
    const container = document.querySelector("[data-home-stats]");
    if (!container) return;
    container.innerHTML = currentText.stats.map((stat) => stat.popover === "languages" ? `
      <div class="stat-languages" data-stat-languages>
        <button type="button" class="stat-card-home stat-card-home--languages" aria-expanded="false" aria-controls="statLanguagesPopover">
          <strong>${stat.value}</strong>
          <span>${stat.label}</span>
        </button>
        <div class="stat-popover" id="statLanguagesPopover" data-stat-languages-popover></div>
      </div>
    ` : `
      <div class="stat-card-home">
        <strong>${stat.value}</strong>
        <span>${stat.label}</span>
      </div>
    `).join("");
  }

  async function enhanceLanguageStat() {
    const wrap = document.querySelector("[data-stat-languages]");
    if (!wrap) return;
    const popover = wrap.querySelector("[data-stat-languages-popover]");
    const button = wrap.querySelector("button");
    const { data: agentData } = await loadAgentData();
    const spoken = String(site.contact?.spokenLanguages || "").split(/\s*-\s*/).filter(Boolean);
    const languages = (agentData.languages || []).slice().sort((a, b) => {
      const ia = spoken.indexOf(a.label);
      const ib = spoken.indexOf(b.label);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    popover.innerHTML = `
      <p class="stat-popover__title">${mixtoLabels("contact").languages}</p>
      <ul>${languages.map((language) => `<li lang="${language.flag === "cat" ? "ca" : language.flag}"><span class="agent-language-flag agent-language-flag--${language.flag}" aria-hidden="true"></span>${language.label}</li>`).join("")}</ul>
    `;
    if (wrap.dataset.bound) return;
    wrap.dataset.bound = "true";
    const setOpen = (open) => {
      wrap.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
    };
    button.addEventListener("click", () => setOpen(!wrap.classList.contains("is-open")));
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) setOpen(true);
    });
    button.addEventListener("blur", () => setOpen(false));
    wrap.addEventListener("mouseenter", () => button.setAttribute("aria-expanded", "true"));
    wrap.addEventListener("mouseleave", () => setOpen(false));
    document.addEventListener("click", (event) => {
      if (!wrap.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        if (wrap.contains(document.activeElement)) button.blur();
      }
    });
  }

  function renderServices() {
    const container = document.querySelector("[data-home-services]");
    if (!container) return;
    const serviceRoutes = {
      "service-card-home--personal-shopper": "servicios/personal-shopper/",
      "service-card-home--tasacion": "servicios/tasacion-estrategica/",
      "service-card-home--venta-internacional": "servicios/venta-internacional/"
    };
    container.innerHTML = currentText.services.items.map((item) => `
      <a class="service-card-home ${item.className}" href="${urlForPath(serviceRoutes[item.className] || "contacto/")}">
        <h3>${item.title}</h3>
        <p>${item.text}</p>
        <span class="service-card-home__cta">${currentText.services.cta || "Ver servicio"}</span>
      </a>
    `).join("");
  }

  function euroAmountFromText(text) {
    const raw = String(text || "").replace(/[^\d.,]/g, "");
    if (!raw) return 0;

    const lastDot = raw.lastIndexOf(".");
    const lastComma = raw.lastIndexOf(",");
    const lastSeparator = Math.max(lastDot, lastComma);
    const decimalLike = lastSeparator >= 0 && raw.length - lastSeparator - 1 !== 3;

    const normalized = decimalLike
      ? `${raw.slice(0, lastSeparator).replace(/[.,]/g, "")}.${raw.slice(lastSeparator + 1).replace(/[.,]/g, "")}`
      : raw.replace(/[.,]/g, "");
    const value = Number.parseFloat(normalized);
    return Number.isFinite(value) ? value : 0;
  }

  function formatCurrencyValue(value, currency) {
    try {
      return new Intl.NumberFormat(currentLanguage === "en" ? "en-US" : currentLanguage, {
        maximumFractionDigits: 0
      }).format(value) + " " + currency;
    } catch {
      return Math.round(value).toLocaleString("es-ES") + " " + currency;
    }
  }

  function formatInteger(value) {
    try {
      return new Intl.NumberFormat("es-ES", {
        maximumFractionDigits: 0
      }).format(Number(value) || 0);
    } catch {
      return String(Math.round(Number(value) || 0));
    }
  }

  async function hydrateCurrencyMenu(priceElement, euroValue) {
    const menu = priceElement.querySelector("[data-currency-menu]");
    if (!menu || !euroValue) return;
    function paint(rates) {
      menu.innerHTML = `
        <span>${currencyLabels[currentLanguage] || currencyLabels.es}</span>
        ${Object.entries(rates).map(([currency, rate]) => `
          <strong>${currency} <em>${formatCurrencyValue(euroValue * rate, currency)}</em></strong>
        `).join("")}
      `;
    }
    paint(currencyFallbackRates);
    try {
      const response = await fetch("https://api.frankfurter.app/latest?from=EUR&to=USD,RUB,GBP,CHF", { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        if (data && data.rates) paint({ ...currencyFallbackRates, ...data.rates });
      }
    } catch {}
  }

  function renderPropertyPrice(priceText) {
    const priceElement = document.querySelector("[data-property-price]");
    if (!priceElement) return;
    const euroValue = euroAmountFromText(priceText);
    priceElement.classList.add("property-price-pill");
    priceElement.innerHTML = `
      <span class="property-price-pill__value">${priceText}</span>
      <span class="property-currency-menu" data-currency-menu aria-hidden="true"></span>
    `;
    hydrateCurrencyMenu(priceElement, euroValue);
  }

  function initPropertyDetailsToggle() {
    const panel = document.querySelector(".property-details-panel");
    const list = document.querySelector("[data-property-details]");
    if (!panel || !list) return;
    const labels = propertyDetailsToggleLabels[currentLanguage] || propertyDetailsToggleLabels.es;
    list.classList.add("property-details-list");
    panel.classList.add("property-details-panel--collapsed");

    let toggle = panel.querySelector("[data-property-details-toggle]");
    if (!toggle) {
      toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "property-details-toggle";
      toggle.dataset.propertyDetailsToggle = "";
      list.insertAdjacentElement("afterend", toggle);
    }

    function sync() {
      const expanded = panel.classList.contains("is-expanded");
      toggle.textContent = expanded ? labels.less : labels.more;
      toggle.setAttribute("aria-expanded", String(expanded));
    }

    toggle.addEventListener("click", () => {
      panel.classList.toggle("is-expanded");
      sync();
    });
    sync();
  }

  function orderedProperties(ids) {
    const seen = new Set();
    return (ids || [])
      .filter((id) => {
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .map((id) => propertyById(id))
      .filter(Boolean);
  }

  function renderHeroPropertyCard() {
    const property = propertyById(propertiesData.homeHeroProperty);
    const text = propertyTranslation(property);
    if (!property || !text.title) return;

    const image = document.querySelector(".visual-card-main__image");
    const title = document.querySelector(".visual-card-main__overlay-text .visual-card-main__title");
    const subtitle = document.querySelector(".visual-card-main__overlay-text p");
    const footerTitle = document.querySelector(".visual-card-main__footer .visual-card-main__price");
    const footerText = document.querySelector(".visual-card-main__footer p");
    const link = document.querySelector(".visual-card-main__footer a");
    const imageLink = document.querySelector("[data-hero-property-link]");

    if (image) {
      image.style.backgroundImage = `url("${localImageVariant(property.image, "medium") || resolveAsset(property.image)}")`;
      image.classList.toggle("is-other-agency", propertyHasExternalBranding(property));
    }
    if (title) title.textContent = text.title;
    if (subtitle) subtitle.textContent = text.location || "";
    if (footerTitle) footerTitle.textContent = text.price || currentText.visual.footerTitle;
    if (footerText) footerText.textContent = text.excerpt || currentText.visual.footerText;
    if (imageLink) {
      imageLink.href = propertyUrl(property);
      imageLink.removeAttribute("aria-label");
    }
    if (link) {
      link.href = absoluteRoute("properties");
      link.textContent = currentText.visual.link;
    }
  }

  function renderFeaturedCoverflow() {
    const track = document.querySelector("[data-featured-coverflow]");
    if (!track) return;
    const featuredProperties = orderedProperties(propertiesData.homeFeatured)
      .sort((a, b) => {
        const priceA = euroAmountFromText(propertyTranslation(a).price || "");
        const priceB = euroAmountFromText(propertyTranslation(b).price || "");
        return priceB - priceA;
      });
    track.classList.toggle("is-single-card", featuredProperties.length === 1);
    track.classList.toggle("is-two-cards", featuredProperties.length === 2);
    if (!featuredProperties.length) {
      track.innerHTML = "";
      return;
    }
    track.innerHTML = featuredProperties.map((property) => {
      const text = propertyTranslation(property);
      const price = text.price || "";
      const cta = text.cta || currentText.featured.all || "Ver inmueble";
      const coverflowTitle = shortenCoverflowTitle(text.title || "");
      const coverflowExcerpt = shortenCoverflowExcerpt(text.excerpt || "");
      const externalBrandingClass = propertyHasExternalBranding(property) ? " coverflow-card--other-agency" : "";
      return `
        <a href="${propertyUrl(property)}" class="coverflow-card${externalBrandingClass}">
          <div class="coverflow-card__media">
            ${responsiveImageMarkup(property.image, text.title || "", "(max-width: 860px) 82vw, 460px")}
          </div>
          <div class="coverflow-info">
            <div class="coverflow-info__top">
              <span class="coverflow-info__tag">${text.tag || ""}</span>
              ${price ? `<strong class="coverflow-info__price">${price}</strong>` : ""}
            </div>
            <h3>${coverflowTitle}</h3>
            <p class="coverflow-info__location">${text.location || ""}</p>
            <p class="coverflow-info__excerpt">${coverflowExcerpt}</p>
            <span class="coverflow-info__cta">${cta}</span>
          </div>
        </a>
      `;
    }).join("");
  }

  function shortenCoverflowTitle(title) {
    const clean = String(title || "").replace(/\s+/g, " ").trim();
    const limit = 82;
    if (clean.length <= limit) return clean;
    const slice = clean.slice(0, limit + 1);
    const lastSpace = slice.lastIndexOf(" ");
    const trimmed = slice.slice(0, lastSpace > 52 ? lastSpace : limit).trim();
    return trimmed.replace(/[.,;:!?-]+$/, "") + "...";
  }

  function shortenCoverflowExcerpt(excerpt) {
    const clean = String(excerpt || "").replace(/\s+/g, " ").trim();
    const limit = 118;
    if (clean.length <= limit) return clean;
    const slice = clean.slice(0, limit + 1);
    const lastSpace = slice.lastIndexOf(" ");
    const trimmed = slice.slice(0, lastSpace > 72 ? lastSpace : limit).trim();
    return trimmed.replace(/[.,;:!?-]+$/, "") + "...";
  }

  function renderProcess() {
    const container = document.querySelector("[data-home-process]");
    if (!container) return;
    container.innerHTML = currentText.process.items.map((item) => `
      <article class="process-step-home ${item.className}">
        <span>${item.number}</span>
        <h3>${item.title}</h3>
        <p>${item.text}</p>
      </article>
    `).join("");
  }

  function agentContactIcons() {
    return {
      phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1C10.61 21 3 13.39 3 4c0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.24.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2Z"/></svg>',
      whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.52 3.48A11.84 11.84 0 0 0 12.08 0C5.52 0 .19 5.33.19 11.88c0 2.1.55 4.15 1.6 5.96L0 24l6.3-1.65a11.9 11.9 0 0 0 5.78 1.47h.01c6.55 0 11.88-5.33 11.88-11.88 0-3.18-1.24-6.16-3.45-8.46Zm-8.43 18.34h-.01a9.86 9.86 0 0 1-5.02-1.37l-.36-.21-3.74.98 1-3.65-.23-.37a9.83 9.83 0 0 1-1.51-5.32C2.22 6.45 6.65 2.02 12.09 2.02c2.63 0 5.1 1.03 6.96 2.89a9.78 9.78 0 0 1 2.9 6.97c0 5.44-4.43 9.94-9.86 9.94Zm5.4-7.39c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.91-2.2-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.75-.71 2-1.4.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"/></svg>',
      telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.93 4.18 18.6 19.86c-.25 1.11-.9 1.38-1.82.86l-5.03-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.12 9.32-8.42c.4-.36-.09-.56-.63-.2L5.83 13.36.87 11.81c-1.08-.34-1.1-1.08.23-1.6L20.5 2.72c.9-.34 1.69.2 1.43 1.46Z"/></svg>',
      mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z"/></svg>'
    };
  }

  // QR del agente incrustado: no depende de cargar un archivo aparte
  const AGENT_QR_SVG = '<svg class="footer-agent-qr__code" viewBox="0 0 41 41" width="150" height="150" role="img" aria-label="QR agente inmobiliario Sergiu Crudu" shape-rendering="crispEdges"><rect width="41" height="41" fill="#fff"/><path fill="#0b1a2d" d="M4 4h7v1H4zM16 4h2v1H16zM20 4h5v1H20zM26 4h2v1H26zM30 4h7v1H30zM4 5h1v1H4zM10 5h1v1H10zM13 5h2v1H13zM17 5h3v1H17zM21 5h1v1H21zM24 5h1v1H24zM26 5h1v1H26zM30 5h1v1H30zM36 5h1v1H36zM4 6h1v1H4zM6 6h3v1H6zM10 6h1v1H10zM12 6h6v1H12zM19 6h5v1H19zM27 6h2v1H27zM30 6h1v1H30zM32 6h3v1H32zM36 6h1v1H36zM4 7h1v1H4zM6 7h3v1H6zM10 7h1v1H10zM12 7h1v1H12zM14 7h1v1H14zM16 7h1v1H16zM18 7h3v1H18zM24 7h3v1H24zM28 7h1v1H28zM30 7h1v1H30zM32 7h3v1H32zM36 7h1v1H36zM4 8h1v1H4zM6 8h3v1H6zM10 8h1v1H10zM12 8h5v1H12zM19 8h1v1H19zM21 8h2v1H21zM25 8h1v1H25zM28 8h1v1H28zM30 8h1v1H30zM32 8h3v1H32zM36 8h1v1H36zM4 9h1v1H4zM10 9h1v1H10zM12 9h1v1H12zM14 9h3v1H14zM18 9h4v1H18zM24 9h3v1H24zM30 9h1v1H30zM36 9h1v1H36zM4 10h7v1H4zM12 10h1v1H12zM14 10h1v1H14zM16 10h1v1H16zM18 10h1v1H18zM20 10h1v1H20zM22 10h1v1H22zM24 10h1v1H24zM26 10h1v1H26zM28 10h1v1H28zM30 10h7v1H30zM12 11h1v1H12zM14 11h1v1H14zM18 11h2v1H18zM25 11h1v1H25zM27 11h1v1H27zM4 12h1v1H4zM6 12h5v1H6zM13 12h1v1H13zM16 12h2v1H16zM19 12h3v1H19zM26 12h2v1H26zM30 12h5v1H30zM6 13h4v1H6zM11 13h1v1H11zM15 13h2v1H15zM20 13h1v1H20zM22 13h4v1H22zM27 13h1v1H27zM30 13h2v1H30zM33 13h2v1H33zM36 13h1v1H36zM4 14h2v1H4zM9 14h2v1H9zM12 14h1v1H12zM14 14h1v1H14zM19 14h1v1H19zM22 14h1v1H22zM25 14h1v1H25zM30 14h1v1H30zM32 14h1v1H32zM34 14h2v1H34zM4 15h3v1H4zM9 15h1v1H9zM13 15h1v1H13zM15 15h2v1H15zM18 15h1v1H18zM20 15h1v1H20zM23 15h5v1H23zM29 15h1v1H29zM32 15h3v1H32zM36 15h1v1H36zM4 16h3v1H4zM9 16h4v1H9zM14 16h1v1H14zM22 16h2v1H22zM25 16h1v1H25zM27 16h3v1H27zM31 16h3v1H31zM35 16h2v1H35zM5 17h2v1H5zM9 17h1v1H9zM14 17h8v1H14zM24 17h5v1H24zM30 17h1v1H30zM33 17h1v1H33zM35 17h2v1H35zM4 18h1v1H4zM7 18h1v1H7zM10 18h1v1H10zM18 18h1v1H18zM23 18h1v1H23zM25 18h1v1H25zM29 18h3v1H29zM33 18h3v1H33zM9 19h1v1H9zM11 19h1v1H11zM13 19h1v1H13zM17 19h1v1H17zM20 19h1v1H20zM23 19h5v1H23zM29 19h2v1H29zM32 19h3v1H32zM4 20h1v1H4zM6 20h1v1H6zM10 20h1v1H10zM12 20h2v1H12zM17 20h2v1H17zM21 20h3v1H21zM26 20h4v1H26zM31 20h2v1H31zM36 20h1v1H36zM4 21h3v1H4zM8 21h2v1H8zM12 21h4v1H12zM20 21h4v1H20zM27 21h1v1H27zM30 21h2v1H30zM33 21h2v1H33zM36 21h1v1H36zM4 22h2v1H4zM7 22h1v1H7zM9 22h2v1H9zM12 22h2v1H12zM15 22h3v1H15zM19 22h3v1H19zM24 22h1v1H24zM26 22h1v1H26zM31 22h2v1H31zM34 22h2v1H34zM6 23h1v1H6zM8 23h1v1H8zM13 23h2v1H13zM16 23h1v1H16zM18 23h6v1H18zM27 23h3v1H27zM31 23h5v1H31zM4 24h1v1H4zM8 24h1v1H8zM10 24h2v1H10zM14 24h2v1H14zM17 24h4v1H17zM24 24h3v1H24zM28 24h2v1H28zM31 24h3v1H31zM36 24h1v1H36zM4 25h1v1H4zM6 25h2v1H6zM13 25h1v1H13zM16 25h1v1H16zM18 25h2v1H18zM21 25h2v1H21zM27 25h1v1H27zM29 25h2v1H29zM33 25h1v1H33zM36 25h1v1H36zM4 26h1v1H4zM10 26h2v1H10zM14 26h3v1H14zM19 26h3v1H19zM24 26h2v1H24zM29 26h2v1H29zM33 26h1v1H33zM35 26h1v1H35zM4 27h1v1H4zM12 27h1v1H12zM14 27h2v1H14zM17 27h1v1H17zM19 27h1v1H19zM25 27h1v1H25zM28 27h1v1H28zM31 27h4v1H31zM4 28h1v1H4zM8 28h1v1H8zM10 28h1v1H10zM12 28h2v1H12zM15 28h3v1H15zM19 28h1v1H19zM21 28h1v1H21zM24 28h1v1H24zM26 28h7v1H26zM35 28h2v1H35zM12 29h2v1H12zM16 29h3v1H16zM20 29h1v1H20zM22 29h4v1H22zM28 29h1v1H28zM32 29h1v1H32zM34 29h1v1H34zM36 29h1v1H36zM4 30h7v1H4zM13 30h1v1H13zM15 30h1v1H15zM17 30h1v1H17zM19 30h2v1H19zM22 30h1v1H22zM24 30h2v1H24zM27 30h2v1H27zM30 30h1v1H30zM32 30h1v1H32zM34 30h2v1H34zM4 31h1v1H4zM10 31h1v1H10zM12 31h1v1H12zM15 31h2v1H15zM18 31h1v1H18zM20 31h1v1H20zM24 31h5v1H24zM32 31h4v1H32zM4 32h1v1H4zM6 32h3v1H6zM10 32h1v1H10zM12 32h3v1H12zM16 32h1v1H16zM18 32h2v1H18zM22 32h1v1H22zM25 32h1v1H25zM28 32h6v1H28zM35 32h2v1H35zM4 33h1v1H4zM6 33h3v1H6zM10 33h1v1H10zM12 33h2v1H12zM16 33h1v1H16zM19 33h2v1H19zM24 33h6v1H24zM32 33h1v1H32zM34 33h1v1H34zM36 33h1v1H36zM4 34h1v1H4zM6 34h3v1H6zM10 34h1v1H10zM12 34h4v1H12zM18 34h1v1H18zM22 34h2v1H22zM25 34h1v1H25zM28 34h1v1H28zM30 34h2v1H30zM4 35h1v1H4zM10 35h1v1H10zM13 35h2v1H13zM16 35h3v1H16zM20 35h1v1H20zM23 35h4v1H23zM32 35h3v1H32zM4 36h7v1H4zM12 36h1v1H12zM16 36h3v1H16zM21 36h1v1H21zM23 36h2v1H23zM26 36h3v1H26zM30 36h2v1H30zM35 36h1v1H35z"/></svg>';

  function renderAgentLanguages(container, languages) {
    if (!container) return;
    const withLabels = container.classList.contains("agent-language-list--labels");
    container.innerHTML = (languages || []).map((language) => `
      <span class="agent-language-flag-card" title="${language.label}"${withLabels ? "" : ` aria-label="${language.label}"`}>
        <span class="agent-language-flag agent-language-flag--${language.flag}" aria-hidden="true"></span>${withLabels ? `<span class="agent-language-name">${language.label}</span>` : ""}
      </span>
    `).join("");
  }

  function renderAgentContacts(container, agentText, contact) {
    if (!container) return;
    const icons = agentContactIcons();
    const items = [
      { icon: "phone", label: agentText.phone, href: contact.phone_href },
      { icon: "whatsapp", label: agentText.whatsapp, href: contact.whatsapp },
      { icon: "telegram", label: agentText.telegram, href: contact.telegram },
      { icon: "mail", label: agentText.email, href: contact.email }
    ];
    container.innerHTML = items.map((item) => `
      <a class="agent-contact-link agent-contact-link--${item.icon}" href="${item.href}" target="_blank" rel="noopener">
        ${icons[item.icon]}
        <span>${item.label}</span>
      </a>
    `).join("");
  }

  async function loadAgentData() {
    const agentData = await loadJson("agent.json");
    return {
      data: agentData,
      text: pickTranslation(agentData.translations, currentLanguage)
    };
  }

  function renderHomeValuation() {
    const valuation = currentText.valuation || {};
    const list = document.querySelector("[data-home-valuation-includes]");
    if (list) list.innerHTML = (valuation.includes || []).map((item) => `<li>${item}</li>`).join("");
    const title = document.querySelector("[data-home-valuation-includes-title]");
    if (title && valuation.includes_title) title.textContent = valuation.includes_title;
    const more = document.querySelector("[data-home-valuation-more]");
    if (more) {
      if (valuation.more) {
        more.textContent = valuation.more;
        more.href = urlForPath("servicios/tasacion-estrategica/");
      } else {
        more.remove();
      }
    }
  }

  async function renderHomeAgentSection() {
    const section = document.querySelector("[data-home-agent-section]");
    if (!section) return;
    const { data, text } = await loadAgentData();
    const contact = data.contact || {};

    section.querySelector("[data-home-agent-kicker]").textContent = text.kicker;
    section.querySelector("[data-home-agent-title]").textContent = text.title;
    section.querySelector("[data-home-agent-role]").textContent = text.role;
    section.querySelector("[data-home-agent-intro]").textContent = text.intro;
    section.querySelector("[data-home-agent-languages-title]").textContent = text.languages_title;
    section.querySelector("[data-home-agent-contact-title]").textContent = text.contact_title;
    const profileLink = section.querySelector("[data-home-agent-profile]");
    if (profileLink) profileLink.textContent = text.back;
    renderAgentLanguages(section.querySelector("[data-home-agent-languages]"), data.languages);
    renderAgentContacts(section.querySelector("[data-home-agent-contact-list]"), text, contact);
  }

  function catalogFilterText() {
    return catalogFilterLabels[currentLanguage] || catalogFilterLabels.es;
  }

  function catalogPriceAmount(priceText) {
    const source = String(priceText || "").trim();
    if (!/\d/.test(source)) return null;
    let value = euroAmountFromText(source);
    if (!value) return null;
    if (/\b(m|mill|million|millones|mio)\b/i.test(source)) value *= 1000000;
    if (/\bk\b/i.test(source)) value *= 1000;
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  function catalogLocationSegments(locationText) {
    const ignored = /^(girona|spain|españa|catalunya|catalonia)$/i;
    const streetLike = /(^|\s)(carrer|calle|avenida|av\.?|plaça|plaza|passeig|paseo|carretera|camí|camino|street|road|rue|straße)\b/i;
    return String(locationText || "")
      .split(/[·|,]/)
      .map((item) => item.trim().replace(/^Barrio\s+/i, "").replace(/\s+area$/i, ""))
      .filter((item) => item.length > 1 && !/^\d{4,5}$/.test(item) && !ignored.test(item) && !streetLike.test(item) && !/\d/.test(item));
  }

  function catalogLocationKey(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function catalogCardMarkup(property, text) {
    const mediaClass = propertyHasExternalBranding(property) ? "catalog-card__media catalog-card__media--other-agency" : "catalog-card__media";
    return `
      <a class="catalog-card" href="${propertyUrl(property)}">
        <div class="${mediaClass}">
          ${responsiveImageMarkup(property.image, text.title || "", "(max-width: 860px) 92vw, 380px")}
        </div>
        <div class="catalog-card__body">
          <span>${text.tag || ""}</span>
          <h2>${text.title || ""}</h2>
          <p>${text.location || ""}</p>
          <p>${text.excerpt || ""}</p>
          <strong>${text.price || ""}</strong>
        </div>
      </a>
    `;
  }

  function renderCatalogFilters(container, enrichedProperties) {
    if (!container) return null;
    const labels = catalogFilterText();
    const priceValues = enrichedProperties.map((item) => item.price).filter((value) => value !== null);
    const hasPrices = priceValues.length > 0;
    const showPriceFilter = priceValues.length > 1 && Math.min(...priceValues) < Math.max(...priceValues);
    container.classList.toggle("catalog-filters--compact", !showPriceFilter);
    const minPrice = hasPrices ? Math.floor(Math.min(...priceValues)) : "";
    const maxPrice = hasPrices ? Math.ceil(Math.max(...priceValues)) : "";
    const locationsByKey = new Map();
    enrichedProperties.flatMap((item) => item.locations).forEach((location) => {
      const key = catalogLocationKey(location);
      if (key && !locationsByKey.has(key)) locationsByKey.set(key, location);
    });
    const locations = Array.from(locationsByKey, ([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, currentLanguage));

    container.innerHTML = `
      <div class="catalog-filter-field catalog-filter-field--search">
        <label for="catalogSearch">${labels.search}</label>
        <input id="catalogSearch" type="search" data-catalog-search placeholder="${escapeAttribute(labels.searchPlaceholder)}" autocomplete="off">
      </div>
      <div class="catalog-filter-field">
        <label for="catalogLocation">${labels.location}</label>
        <select id="catalogLocation" data-catalog-location>
          <option value="">${labels.allLocations}</option>
          ${locations.map(({ value, label: location }) => `<option value="${escapeAttribute(value)}">${escapeAttribute(location)}</option>`).join("")}
        </select>
      </div>
      <div class="catalog-filter-field">
        <label for="catalogSort">${labels.sort}</label>
        <select id="catalogSort" data-catalog-sort>
          <option value="recommended">${labels.recommended}</option>
          <option value="price-asc">${labels.lowHigh}</option>
          <option value="price-desc">${labels.highLow}</option>
          <option value="name">${labels.name}</option>
        </select>
      </div>
      ${showPriceFilter ? `
      <div class="catalog-filter-field catalog-filter-field--price-range${hasPrices ? "" : " is-disabled"}">
        <div class="catalog-price-range__labels">
          <span>${labels.min}</span>
          <span>${labels.max}</span>
        </div>
        <div class="catalog-price-range" data-catalog-price-range>
          <div class="catalog-price-range__line"></div>
          <div class="catalog-price-range__active" data-catalog-price-active></div>
          <input id="catalogMinPrice" class="catalog-price-range__input catalog-price-range__input--min" type="range" data-catalog-min min="${minPrice}" max="${maxPrice}" value="${minPrice}" step="1000" aria-label="${escapeAttribute(labels.min)}" ${hasPrices ? "" : "disabled"}>
          <input id="catalogMaxPrice" class="catalog-price-range__input catalog-price-range__input--max" type="range" data-catalog-max min="${minPrice}" max="${maxPrice}" value="${maxPrice}" step="1000" aria-label="${escapeAttribute(labels.max)}" ${hasPrices ? "" : "disabled"}>
        </div>
        <div class="catalog-price-range__values">
          <label class="catalog-price-range__field">
            <input type="text" inputmode="numeric" autocomplete="off" data-catalog-min-field value="${hasPrices ? formatInteger(minPrice) : ""}" placeholder="0" ${hasPrices ? "" : "disabled"}>
            <span aria-hidden="true">\u20AC</span>
          </label>
          <div class="catalog-price-range__separator" aria-hidden="true">-</div>
          <label class="catalog-price-range__field">
            <input type="text" inputmode="numeric" autocomplete="off" data-catalog-max-field value="${hasPrices ? formatInteger(maxPrice) : ""}" placeholder="0" ${hasPrices ? "" : "disabled"}>
            <span aria-hidden="true">\u20AC</span>
          </label>
        </div>
      </div>
      ` : ""}
    `;

    return {
      search: container.querySelector("[data-catalog-search]"),
      location: container.querySelector("[data-catalog-location]"),
      sort: container.querySelector("[data-catalog-sort]"),
      min: container.querySelector("[data-catalog-min]"),
      max: container.querySelector("[data-catalog-max]"),
      active: container.querySelector("[data-catalog-price-active]"),
      range: container.querySelector("[data-catalog-price-range]"),
      minField: container.querySelector("[data-catalog-min-field]"),
      maxField: container.querySelector("[data-catalog-max-field]")
    };
  }

  function renderCatalog() {
    const grid = document.querySelector("[data-catalog-grid]");
    const filters = document.querySelector("[data-catalog-filters]");
    if (!grid) return;
    setSeo(currentText.catalog.title + " | LacostaHaus", currentText.catalog.text);
    const properties = orderedProperties(propertiesData.catalog);
    setJsonLd("catalogStructuredData", {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: currentText.catalog.title || "Inmuebles LacostaHaus",
      url: productionUrlForPath(site.routes.properties, currentLanguage),
      numberOfItems: properties.length,
      itemListElement: properties.map((property, index) => {
        const text = propertyTranslation(property);
        const location = String(text.location || text.location_text || "Costa Brava").split(/[·|,]/)[0].trim() || "Costa Brava";
        return {
          "@type": "ListItem",
          position: index + 1,
          url: productionUrlForPath(property.route || site.routes.properties, currentLanguage),
          name: text.title || property.id,
          image: property.image ? [productionAssetUrl(property.image)] : [],
          item: {
            "@type": propertySchemaType(property, text),
            name: text.title || property.id,
            description: text.excerpt || text.seo_description || "",
            url: productionUrlForPath(property.route || site.routes.properties, currentLanguage),
            image: property.image ? [productionAssetUrl(property.image)] : [],
            address: {
              "@type": "PostalAddress",
              addressLocality: location,
              addressRegion: "Girona",
              addressCountry: "ES"
            }
          }
        };
      })
    });
    if (!properties.length) {
      if (filters) filters.innerHTML = "";
      grid.innerHTML = '<p class="catalog-empty">No hay inmuebles publicados todavia.</p>';
      return;
    }

    const enriched = properties.map((property, index) => {
      const text = propertyTranslation(property);
      const locations = catalogLocationSegments(text.location);
      return {
        property,
        text,
        index,
        price: catalogPriceAmount(text.price),
        locations,
        haystack: normalizeSearch([text.title, text.location, text.tag, text.excerpt].filter(Boolean).join(" "))
      };
    });

    const controls = renderCatalogFilters(filters, enriched);
    const minLimit = Number.parseFloat(controls?.min?.min || "0");
    const maxLimit = Number.parseFloat(controls?.max?.max || "0");
    const minGap = Math.max(1, Number.parseFloat(controls?.min?.step || "1000"));
    const parsePriceField = (value, fallback) => {
      const digits = String(value || "").replace(/[^\d]/g, "");
      const parsed = Number.parseInt(digits, 10);
      return Number.isFinite(parsed) ? parsed : fallback;
    };
    const clampPriceValue = (value) => Math.min(Math.max(value, minLimit), maxLimit);
    const syncPriceFromUrl = () => {
      if (!controls?.min || !controls?.max || !Number.isFinite(minLimit) || !Number.isFinite(maxLimit) || minLimit >= maxLimit) return;
      const params = new URLSearchParams(window.location.search);
      const urlMin = clampPriceValue(parsePriceField(params.get("price_from"), minLimit));
      const urlMax = clampPriceValue(parsePriceField(params.get("price_to"), maxLimit));
      controls.min.value = String(Math.min(urlMin, urlMax));
      controls.max.value = String(Math.max(urlMin, urlMax));
    };
    const syncPriceFields = (minCurrent, maxCurrent) => {
      if (controls?.minField && document.activeElement !== controls.minField) controls.minField.value = formatInteger(minCurrent);
      if (controls?.maxField && document.activeElement !== controls.maxField) controls.maxField.value = formatInteger(maxCurrent);
    };
    const updatePriceRangeUi = () => {
      if (!controls?.min || !controls?.max || !controls?.active || !controls?.range) return;
      let minCurrent = clampPriceValue(Number.parseFloat(controls.min.value || String(minLimit)));
      let maxCurrent = clampPriceValue(Number.parseFloat(controls.max.value || String(maxLimit)));
      if (!Number.isFinite(minCurrent)) minCurrent = minLimit;
      if (!Number.isFinite(maxCurrent)) maxCurrent = maxLimit;
      if ((maxCurrent - minCurrent) < minGap) {
        if (document.activeElement === controls.min) minCurrent = maxCurrent - minGap;
        else maxCurrent = minCurrent + minGap;
      }
      minCurrent = clampPriceValue(minCurrent);
      maxCurrent = clampPriceValue(maxCurrent);
      if (minCurrent > maxCurrent) [minCurrent, maxCurrent] = [maxCurrent, minCurrent];
      controls.min.value = String(minCurrent);
      controls.max.value = String(maxCurrent);
      controls.min.setAttribute("aria-valuenow", String(minCurrent));
      controls.max.setAttribute("aria-valuenow", String(maxCurrent));

      const total = Math.max(1, maxLimit - minLimit);
      const start = ((minCurrent - minLimit) / total) * 100;
      const end = ((maxCurrent - minLimit) / total) * 100;
      controls.range.style.setProperty("--catalog-min-pos", `${start}%`);
      controls.range.style.setProperty("--catalog-max-pos", `${end}%`);
      controls.active.style.left = `calc(18px + (${start} / 100) * (100% - 36px))`;
      controls.active.style.width = `calc((${Math.max(0, end - start)} / 100) * (100% - 36px))`;
      syncPriceFields(minCurrent, maxCurrent);
    };

    const updateCatalogUrl = (minCurrent, maxCurrent) => {
      if (!controls?.min || !controls?.max) return;
      const params = new URLSearchParams(window.location.search);
      const searchValue = (controls?.search?.value || "").trim();
      if (searchValue) params.set("q", searchValue);
      else params.delete("q");
      if (minCurrent <= minLimit && maxCurrent >= maxLimit) {
        params.delete("price_from");
        params.delete("price_to");
      } else {
        params.set("price_from", String(minCurrent));
        params.set("price_to", String(maxCurrent));
      }
      const query = params.toString();
      const target = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash || ""}`;
      history.replaceState({}, "", target);
    };

    const applyFilters = () => {
      const labels = catalogFilterText();
      const query = normalizeSearch(controls?.search?.value || "");
      const selectedLocation = controls?.location?.value || "";
      const minValue = Number.parseFloat(controls?.min?.value || "");
      const maxValue = Number.parseFloat(controls?.max?.value || "");
      const min = Number.isFinite(minValue) ? minValue : -Infinity;
      const max = Number.isFinite(maxValue) ? maxValue : Infinity;
      updatePriceRangeUi();
      updateCatalogUrl(Number.parseFloat(controls?.min?.value || String(minLimit)), Number.parseFloat(controls?.max?.value || String(maxLimit)));

      let results = enriched.filter((item) => {
        const matchesQuery = !query || item.haystack.includes(query) || item.haystack.replace(/ /g, "").includes(query.replace(/ /g, ""));
        const matchesLocation = !selectedLocation || item.locations.some((location) => catalogLocationKey(location) === selectedLocation);
        const matchesPrice = item.price === null || (item.price >= min && item.price <= max);
        return matchesQuery && matchesLocation && matchesPrice;
      });

      const sortMode = controls?.sort?.value || "recommended";
      if (sortMode === "price-asc") {
        results = results.slice().sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      } else if (sortMode === "price-desc") {
        results = results.slice().sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
      } else if (sortMode === "name") {
        results = results.slice().sort((a, b) => (a.text.title || "").localeCompare(b.text.title || "", currentLanguage));
      } else {
        results = results.slice().sort((a, b) => a.index - b.index);
      }

      grid.innerHTML = results.length
        ? results.map((item) => catalogCardMarkup(item.property, item.text)).join("")
        : `<p class="catalog-empty">${labels.noResults}</p>`;
    };

    syncPriceFromUrl();
    const urlQuery = new URLSearchParams(window.location.search).get("q");
    if (urlQuery && controls?.search) controls.search.value = urlQuery;
    if (urlQuery) scrollCatalogToResults();
    controls?.minField?.addEventListener("input", () => {
      if (!controls?.min) return;
      controls.min.value = String(clampPriceValue(parsePriceField(controls.minField.value, minLimit)));
      updatePriceRangeUi();
      applyFilters();
    });
    controls?.maxField?.addEventListener("input", () => {
      if (!controls?.max) return;
      controls.max.value = String(clampPriceValue(parsePriceField(controls.maxField.value, maxLimit)));
      updatePriceRangeUi();
      applyFilters();
    });
    if (controls?.search) controls.search.addEventListener("input", applyFilters);
    if (controls?.location) controls.location.addEventListener("change", applyFilters);
    if (controls?.sort) controls.sort.addEventListener("change", applyFilters);
    if (controls?.min) {
      controls.min.draggable = false;
      controls.min.addEventListener("dragstart", (event) => event.preventDefault());
      controls.min.addEventListener("input", applyFilters);
      controls.min.addEventListener("change", applyFilters);
    }
    if (controls?.max) {
      controls.max.draggable = false;
      controls.max.addEventListener("dragstart", (event) => event.preventDefault());
      controls.max.addEventListener("input", applyFilters);
      controls.max.addEventListener("change", applyFilters);
    }
    window.addEventListener("resize", updatePriceRangeUi);
    updatePriceRangeUi();
    applyFilters();
  }

  function telegramShareUrl(text) {
    const target = new URL("https://t.me/share/url");
    target.searchParams.set("url", window.location.href);
    target.searchParams.set("text", text);
    return target.href;
  }

  function setContactStatus(form, message, tone = "") {
    const status = form?.querySelector("[data-contact-status]");
    if (!status) return;
    status.textContent = message;
    status.className = `contact-form-status${tone ? ` contact-form-status--${tone}` : ""}`;
    status.hidden = !message;
  }

  // ---- Rueda del ratón para pasar fotos o tarjetas ----------------------------
  // Solo se activa si el ratón se ha movido de verdad sobre el elemento (así no
  // atrapa a quien simplemente está bajando por la página) y, al llegar al final,
  // deja que la página siga desplazándose.
  function pointerIntent(element) {
    const state = { armed: false };
    let lastMove = 0;
    element.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || !(event.movementX || event.movementY)) return;
      state.armed = true;
      lastMove = performance.now();
    });
    element.addEventListener("pointerleave", () => { state.armed = false; });
    // Si la página se desplaza con el ratón quieto, el elemento ha llegado bajo el cursor: no se activa
    window.addEventListener("scroll", () => {
      if (performance.now() - lastMove > 150) state.armed = false;
    }, { passive: true });
    return state;
  }

  function attachWheelStepper(element, { step, canStep, intent = null, accept = null, threshold = 40, interval = 70 }) {
    let accumulated = 0;
    let lastWheel = 0;
    let lastStep = 0;
    let handling = false;
    element.addEventListener("wheel", (event) => {
      if (event.ctrlKey || event.metaKey) return;
      if (intent && !intent.armed) return;
      // Solo empieza donde se acepta (p. ej. encima de la tarjeta central); un gesto ya empezado sigue
      if (accept && !accept(event) && !(handling && performance.now() - lastWheel < 260)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const raw = (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * unit;
      if (!raw) return;
      const now = performance.now();
      const direction = raw > 0 ? 1 : -1;
      const continuing = handling && now - lastWheel < 260;
      lastWheel = now;
      if (!canStep(direction) && !continuing) {
        handling = false;
        accumulated = 0;
        return;
      }
      event.preventDefault();
      handling = true;
      if (Math.sign(accumulated) !== direction) accumulated = 0;
      accumulated += raw;
      if (Math.abs(accumulated) >= threshold && now - lastStep >= interval && canStep(direction)) {
        accumulated = 0;
        lastStep = now;
        step(direction);
      }
    }, { passive: false });
  }

  const COVERFLOW_LABELS = {
    es: { prev: "Anterior", next: "Siguiente" },
    ca: { prev: "Anterior", next: "Següent" },
    en: { prev: "Previous", next: "Next" },
    fr: { prev: "Précédent", next: "Suivant" },
    de: { prev: "Zurück", next: "Weiter" },
    ru: { prev: "Назад", next: "Далее" }
  };

  // Móvil: carrusel en bucle con la tarjeta centrada y la anterior y la siguiente asomando por igual.
  // Arrastrar en horizontal cambia de inmueble; en vertical la página se desplaza con normalidad.
  function setupMobileCoverflow({ slider, track, cards, labels, step, getCurrent }) {
    if (window.__LCH_PRERENDER__) return () => {};
    let nav = slider.parentElement.querySelector(".coverflow-mobile-nav");
    if (!nav) {
      nav = document.createElement("div");
      nav.className = "coverflow-mobile-nav";
      nav.innerHTML = `<button type="button" class="coverflow-mobile-nav__btn" data-step="-1" aria-label="${labels.prev}"><span aria-hidden="true"></span></button>`
        + `<span class="coverflow-mobile-nav__count"><strong>1</strong> / ${cards.length}</span>`
        + `<span class="coverflow-mobile-nav__bar" aria-hidden="true"><span></span></span>`
        + `<button type="button" class="coverflow-mobile-nav__btn coverflow-mobile-nav__btn--next" data-step="1" aria-label="${labels.next}"><span aria-hidden="true"></span></button>`;
      slider.after(nav);
    }
    const count = nav.querySelector(".coverflow-mobile-nav__count strong");
    const bar = nav.querySelector(".coverflow-mobile-nav__bar span");
    nav.addEventListener("click", (event) => {
      const button = event.target.closest("[data-step]");
      if (button) step(Number(button.dataset.step));
    });

    const isMobile = () => window.matchMedia("(max-width: 850px)").matches;
    let drag = null;
    let dragged = false;
    slider.addEventListener("pointerdown", (event) => {
      if (!isMobile() || event.button > 0 || event.target.closest(".coverflow-controls")) return;
      drag = { x: event.clientX, y: event.clientY, t: performance.now(), id: event.pointerId, axis: null };
      dragged = false;
    });
    slider.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (drag.axis === "x") {
          track.classList.add("is-dragging");
          try { slider.setPointerCapture(event.pointerId); } catch (error) { /* sin captura */ }
        }
      }
      if (drag.axis !== "x") return;
      dragged = true;
      track.style.setProperty("--cf-drag", `${dx}px`);
    });
    const endDrag = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const horizontal = drag.axis === "x";
      const dx = event.clientX - drag.x;
      const fast = Math.abs(dx) / Math.max(performance.now() - drag.t, 1) > 0.4;
      drag = null;
      track.classList.remove("is-dragging");
      track.style.removeProperty("--cf-drag");
      if (!horizontal || event.type === "pointercancel") return;
      if (dx < -50 || (fast && dx < -20)) step(1);
      else if (dx > 50 || (fast && dx > 20)) step(-1);
    };
    slider.addEventListener("pointerup", endDrag);
    slider.addEventListener("pointercancel", endDrag);
    // Si se ha arrastrado, soltar encima de una tarjeta no abre el inmueble
    slider.addEventListener("click", (event) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      dragged = false;
    }, true);

    return () => {
      const index = getCurrent();
      count.textContent = String(index + 1);
      bar.style.width = `${((index + 1) / cards.length) * 100}%`;
    };
  }

  function initCoverflow() {
    const track = document.querySelector(".coverflow-track");
    const cards = Array.from(document.querySelectorAll(".coverflow-card"));
    const prevBtn = document.getElementById("coverflowPrev");
    const nextBtn = document.getElementById("coverflowNext");
    if (!track || !cards.length || !prevBtn || !nextBtn) return;
    const labels = COVERFLOW_LABELS[currentLanguage] || COVERFLOW_LABELS.es;
    prevBtn.setAttribute("aria-label", labels.prev);
    nextBtn.setAttribute("aria-label", labels.next);
    track.classList.toggle("is-single-card", cards.length === 1);
    track.classList.toggle("is-two-cards", cards.length === 2);

    const isMobileCoverflow = () => window.matchMedia("(max-width: 850px)").matches;
    const stateClasses = ["is-active", "is-prev", "is-next", "is-prev-2", "is-next-2", "is-single", "is-far-prev", "is-far-next"];
    const clearCoverflowState = () => {
      cards.forEach((card) => {
        card.classList.remove(...stateClasses);
      });
    };

    if (cards.length === 1) {
      clearCoverflowState();
      cards[0].classList.add("is-active", "is-single");
      prevBtn.hidden = true;
      nextBtn.hidden = true;
      return;
    }

    if (cards.length === 2) {
      clearCoverflowState();
      cards[0].classList.add("is-active");
      cards[1].classList.add("is-next");
      prevBtn.hidden = true;
      nextBtn.hidden = true;
      return;
    }

    prevBtn.hidden = false;
    nextBtn.hidden = false;
    const slider = track.closest(".coverflow-property-slider");
    if (slider) slider.classList.add("is-loop");

    let current = 0;
    let movingTimer = 0;
    let refreshMobileNav = () => {};
    function updateCoverflow() {
      // Durante el movimiento se apaga el realce de hover para que no se mezcle con el desplazamiento
      if (!window.__LCH_PRERENDER__) {
        track.classList.add("is-moving");
        clearTimeout(movingTimer);
        movingTimer = setTimeout(() => track.classList.remove("is-moving"), 650);
      }
      clearCoverflowState();
      const total = cards.length;
      // Cada tarjeta sabe a qué lado queda: las ocultas esperan fuera de escena por su lado
      // y entran deslizándose, en vez de cruzar por el centro.
      cards.forEach((card, index) => {
        let offset = index - current;
        if (offset > total / 2) offset -= total;
        if (offset < -total / 2) offset += total;
        let state = offset < 0 ? "is-far-prev" : "is-far-next";
        if (offset === 0) state = "is-active";
        else if (offset === -1) state = "is-prev";
        else if (offset === 1) state = "is-next";
        else if (total > 3 && offset === -2) state = "is-prev-2";
        else if (total > 3 && offset === 2) state = "is-next-2";
        card.classList.add(state);
      });
      refreshMobileNav();
    }
    const stepCoverflow = (direction) => {
      current = (current + direction + cards.length) % cards.length;
      updateCoverflow();
    };

    prevBtn.addEventListener("click", () => {
      current = (current - 1 + cards.length) % cards.length;
      updateCoverflow();
    });
    nextBtn.addEventListener("click", () => {
      current = (current + 1) % cards.length;
      updateCoverflow();
    });
    cards.forEach((card, index) => {
      card.addEventListener("click", (event) => {
        if (index !== current) {
          event.preventDefault();
          current = index;
          updateCoverflow();
        }
      });
    });
    // La rueda solo pasa de inmueble con el cursor sobre la tarjeta central; en el resto, la página baja
    const overActiveCard = (event) => {
      const card = cards[current];
      if (!card) return false;
      const box = track.getBoundingClientRect();
      const half = card.offsetWidth / 2;
      const centerX = box.left + box.width / 2;
      const top = box.top + card.offsetTop;
      return Math.abs(event.clientX - centerX) <= half && event.clientY >= top && event.clientY <= top + card.offsetHeight;
    };
    if (slider) {
      refreshMobileNav = setupMobileCoverflow({ slider, track, cards, labels, step: stepCoverflow, getCurrent: () => current });
    }
    attachWheelStepper(track, {
      intent: pointerIntent(track),
      accept: overActiveCard,
      interval: 340,
      canStep: (direction) => !isMobileCoverflow() && current + direction >= 0 && current + direction < cards.length,
      step: (direction) => {
        current += direction;
        updateCoverflow();
      }
    });
    updateCoverflow();
  }

  function setMainMedia(src, poster, altText) {
    const mainContainer = document.getElementById("mainContainer");
    if (!mainContainer) return;
    mainContainer.innerHTML = "";
    mainContainer.classList.remove("is-video-loading");
    mainContainer.classList.remove("is-image-openable");
    const isVideo = isVideoSource(src);

    if (isVideo) {
      const video = document.createElement("video");
      video.className = "media-content";
      video.controls = true;
      // Solo se descargan los datos básicos; el vídeo entero, al darle a reproducir
      video.preload = "metadata";
      video.playsInline = true;
      video.setAttribute("preload", "metadata");
      video.setAttribute("playsinline", "");
      if (poster) video.poster = localImageVariant(poster, "medium") || poster;
      const source = document.createElement("source");
      source.src = src;
      source.type = "video/mp4";
      video.appendChild(source);

      const loader = document.createElement("div");
      loader.className = "video-loading-indicator";
      loader.setAttribute("aria-hidden", "true");
      loader.innerHTML = `
        <span></span>
        <strong>${videoLoadingLabels[currentLanguage] || videoLoadingLabels.es}</strong>
      `;

      const showLoading = () => mainContainer.classList.add("is-video-loading");
      const hideLoading = () => mainContainer.classList.remove("is-video-loading");
      ["loadstart", "waiting", "seeking", "stalled"].forEach((eventName) => {
        video.addEventListener(eventName, showLoading);
      });
      ["loadedmetadata", "loadeddata", "canplay", "canplaythrough", "playing", "seeked", "error"].forEach((eventName) => {
        video.addEventListener(eventName, hideLoading);
      });

      mainContainer.appendChild(video);
      mainContainer.appendChild(loader);
      showLoading();
      window.setTimeout(hideLoading, 1800);
      return;
    }

    const image = document.createElement("img");
    image.className = "media-content";
    const full = resolveAsset(src);
    image.src = localImageVariant(full, "medium") || full;
    image.srcset = imageSrcset(full);
    image.sizes = "(max-width: 860px) 100vw, 68vw";
    image.alt = altText || "LacostaHaus";
    image.loading = "eager";
    image.fetchPriority = "high";
    image.decoding = "async";
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", "Abrir imagen en pantalla completa");
    mainContainer.classList.add("is-image-openable");
    image.addEventListener("click", () => {
      const index = Number(image.dataset.galleryIndex || 0);
      openPropertyLightbox(index);
    });
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const index = Number(image.dataset.galleryIndex || 0);
        openPropertyLightbox(index);
      }
    });
    mainContainer.appendChild(image);
  }

  function ensurePropertyLightbox() {
    let lightbox = document.querySelector("[data-property-lightbox]");
    if (lightbox) return lightbox;

    lightbox = document.createElement("div");
    lightbox.className = "property-lightbox";
    lightbox.dataset.propertyLightbox = "";
    lightbox.hidden = true;
    lightbox.innerHTML = `
      <button class="property-lightbox__close" type="button" data-lightbox-close aria-label="Cerrar imagen">&times;</button>
      <button class="property-lightbox__nav property-lightbox__nav--prev" type="button" data-lightbox-prev aria-label="Imagen anterior">&lsaquo;</button>
      <figure class="property-lightbox__figure">
        <img data-lightbox-image alt="">
        <figcaption data-lightbox-counter></figcaption>
      </figure>
      <button class="property-lightbox__nav property-lightbox__nav--next" type="button" data-lightbox-next aria-label="Imagen siguiente">&rsaquo;</button>
    `;
    document.body.appendChild(lightbox);

    lightbox.querySelector("[data-lightbox-close]").addEventListener("click", closePropertyLightbox);
    lightbox.querySelector("[data-lightbox-prev]").addEventListener("click", () => stepPropertyLightbox(-1));
    lightbox.querySelector("[data-lightbox-next]").addEventListener("click", () => stepPropertyLightbox(1));
    attachWheelStepper(lightbox, {
      interval: 110,
      canStep: () => propertyGalleryItems.length > 1,
      step: (direction) => stepPropertyLightbox(direction)
    });
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closePropertyLightbox();
    });
    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;
      if (event.key === "Escape") closePropertyLightbox();
      if (event.key === "ArrowLeft") stepPropertyLightbox(-1);
      if (event.key === "ArrowRight") stepPropertyLightbox(1);
    });

    return lightbox;
  }

  function updatePropertyLightbox() {
    const lightbox = ensurePropertyLightbox();
    const item = propertyGalleryItems[propertyGalleryIndex];
    if (!item) return;
    const image = lightbox.querySelector("[data-lightbox-image]");
    const counter = lightbox.querySelector("[data-lightbox-counter]");
    image.src = item.full;
    image.alt = item.alt || "LacostaHaus";
    counter.textContent = `${propertyGalleryIndex + 1}/${propertyGalleryItems.length}`;
    lightbox.querySelector("[data-lightbox-prev]").disabled = propertyGalleryItems.length < 2;
    lightbox.querySelector("[data-lightbox-next]").disabled = propertyGalleryItems.length < 2;
  }

  function openPropertyLightbox(index) {
    if (!propertyGalleryItems.length) return;
    propertyGalleryIndex = Math.max(0, Math.min(index || 0, propertyGalleryItems.length - 1));
    const lightbox = ensurePropertyLightbox();
    updatePropertyLightbox();
    lightbox.hidden = false;
    document.documentElement.classList.add("is-property-lightbox-open");
  }

  function closePropertyLightbox() {
    const lightbox = ensurePropertyLightbox();
    lightbox.hidden = true;
    document.documentElement.classList.remove("is-property-lightbox-open");
  }

  function stepPropertyLightbox(direction) {
    if (!propertyGalleryItems.length) return;
    propertyGalleryIndex = (propertyGalleryIndex + direction + propertyGalleryItems.length) % propertyGalleryItems.length;
    updatePropertyLightbox();
  }

  function initPropertyGallery() {
    const thumbs = Array.from(document.querySelectorAll(".thumbnail-container img"));
    if (!thumbs.length) return;
    const thumbStrip = document.querySelector(".thumbnail-container");
    let pendingThumb = null;
    let wheelCommitTimer = 0;

    const mainContainer = document.getElementById("mainContainer");
    const mainSizes = "(max-width: 860px) 100vw, 68vw";

    function showCounter(index) {
      if (!mainContainer || thumbs.length < 2) return;
      let counter = mainContainer.querySelector(".media-counter");
      if (!counter) {
        counter = document.createElement("span");
        counter.className = "media-counter";
        counter.setAttribute("aria-hidden", "true");
        mainContainer.appendChild(counter);
      }
      counter.textContent = `${index + 1} / ${thumbs.length}`;
    }

    function preloadAround(index) {
      [index + 1, index - 1].forEach((neighbour) => {
        const thumb = thumbs[neighbour];
        if (!thumb) return;
        const src = thumb.dataset.full || thumb.src;
        if (isVideoSource(src)) return;
        const full = resolveAsset(src);
        const image = new Image();
        image.sizes = mainSizes;
        image.srcset = imageSrcset(full);
        image.src = localImageVariant(full, "medium") || full;
      });
    }

    function setActive(thumb, updateMainMedia = true) {
      thumbs.forEach((item) => item.classList.remove("active"));
      thumb.classList.add("active");
      pendingThumb = thumb;
      // Solo desplaza la tira de miniaturas, nunca la página entera.
      if (thumbStrip) {
        const stripBox = thumbStrip.getBoundingClientRect();
        const thumbBox = thumb.getBoundingClientRect();
        thumbStrip.scrollBy({ left: thumbBox.left - stripBox.left - (stripBox.width - thumbBox.width) / 2, behavior: "smooth" });
      }
      if (!updateMainMedia) return;
      const galleryIndex = thumb.dataset.galleryIndex || "";
      setMainMedia(thumb.dataset.full || thumb.src, thumb.dataset.poster || "", thumb.alt);
      const mainImage = document.querySelector("#mainContainer img.media-content");
      if (mainImage && galleryIndex !== "") mainImage.dataset.galleryIndex = galleryIndex;
      const index = thumbs.indexOf(thumb);
      showCounter(index);
      preloadAround(index);
    }

    const activeIndex = () => Math.max(0, thumbs.findIndex((item) => item.classList.contains("active")));

    function commitPendingThumb() {
      if (!pendingThumb) return;
      setActive(pendingThumb, true);
    }

    function queueThumbCommit() {
      if (wheelCommitTimer) window.clearTimeout(wheelCommitTimer);
      wheelCommitTimer = window.setTimeout(() => {
        wheelCommitTimer = 0;
        commitPendingThumb();
      }, 180);
    }

    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => setActive(thumb));
      thumb.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setActive(thumb);
        }
      });
      thumb.tabIndex = 0;
      thumb.setAttribute("role", "button");
      thumb.setAttribute("aria-label", isVideoSource(thumb.dataset.full || thumb.src) ? "Ver video del inmueble" : "Cambiar imagen principal");
    });

    setActive(thumbs[0]);

    // La rueda sobre la foto grande también pasa las fotos
    if (mainContainer && thumbs.length > 1) {
      attachWheelStepper(mainContainer, {
        intent: pointerIntent(mainContainer),
        canStep: (direction) => {
          const next = activeIndex() + direction;
          return next >= 0 && next < thumbs.length;
        },
        step: (direction) => setActive(thumbs[activeIndex() + direction])
      });
    }

    if (thumbStrip) {
      thumbStrip.addEventListener("mouseenter", () => {
        const active = thumbStrip.querySelector("img.active");
        const fallback = active || thumbs[0];
        if (fallback) {
          pendingThumb = fallback;
          setActive(fallback, false);
        }
      });

      thumbStrip.addEventListener("mouseleave", () => {
        if (wheelCommitTimer) {
          window.clearTimeout(wheelCommitTimer);
          wheelCommitTimer = 0;
        }
        commitPendingThumb();
      });

      thumbStrip.addEventListener("wheel", (event) => {
        if (!thumbs.length) return;
        event.preventDefault();

        const currentThumb = pendingThumb || thumbStrip.querySelector("img.active") || thumbs[0];
        const currentIndex = Math.max(0, thumbs.indexOf(currentThumb));
        const direction = event.deltaY > 0 ? 1 : -1;
        const nextIndex = Math.min(thumbs.length - 1, Math.max(0, currentIndex + direction));
        const nextThumb = thumbs[nextIndex];
        if (!nextThumb) return;

        pendingThumb = nextThumb;
        setActive(nextThumb, false);
        queueThumbCommit();
      }, { passive: false });
    }
  }

  async function renderPropertyPage() {
    if (page !== "property") return;
    const registryProperty = propertyById(currentPropertyId());
    if (!registryProperty) {
      setSeo("Inmueble no disponible | LacostaHaus", "Este inmueble no esta publicado.");
      document.querySelector("[data-property-title]").textContent = "Inmueble no disponible";
      document.querySelector("[data-property-location]").textContent = "";
      document.querySelector("[data-property-details]").innerHTML = "";
      document.querySelector("[data-property-description]").innerHTML = "<p>Este inmueble se ha quitado del catalogo.</p>";
      return;
    }
    const propertyData = registryProperty.propertyData || await loadJsonPath(registryProperty.data);
    const propertyText = pickTranslation(propertyData.translations, currentLanguage);
    const media = propertyData.media || {};
    propertyGalleryItems = [];
    const poster = resolveAsset(media.poster || registryProperty?.image || "");
    const video = resolveAsset(media.video || "");
    const pdf = resolveAsset(media.pdf || "");

    const mainContainer = document.getElementById("mainContainer");
    if (mainContainer) {
      mainContainer.classList.toggle("is-other-agency", Boolean(media.other_agency));
    }

    setSeo(propertyText.seo_title, propertyText.seo_description, media.poster || registryProperty?.image || "assets/hero-principal.webp");
    setPropertyStructuredData(registryProperty, propertyData, propertyText, media);
    trackEvent("view_item", {
      item_id: registryProperty.id,
      item_name: propertyText.title || registryProperty.id,
      price: parseEuroPrice(propertyText.price || ""),
      currency: "EUR"
    });
    renderPropertyPrice(propertyText.price);
    document.querySelector("[data-property-title]").textContent = propertyText.title;
    document.querySelector("[data-property-location]").textContent = propertyText.location_text;
    document.querySelector("[data-property-details-title]").textContent = propertyText.details_title;
    document.querySelector("[data-property-project-title]").textContent = propertyText.project_title;
    document.querySelector("[data-property-description-title]").textContent = propertyText.description_title;
    document.querySelector("[data-property-location-title]").textContent = propertyText.location_title;
    document.querySelector("[data-property-location-text]").textContent = propertyText.location_text;

    document.querySelector("[data-property-details]").innerHTML = (propertyText.details || []).map(([label, value]) => `
      <li><strong>${label}:</strong> ${value}</li>
    `).join("");
    initPropertyDetailsToggle();

    document.querySelector("[data-property-description]").innerHTML = (propertyText.description || []).map((paragraph) => `
      <p>${paragraph}</p>
    `).join("");

    const pdfFrame = document.querySelector("[data-property-pdf]");
    const projectSection = document.querySelector("[data-property-project-section]");
    if (pdfFrame) {
      // El visor de PDF es pesado: se abre solo cuando la sección está a punto de verse
      pdfFrame.title = propertyText.pdf_title || propertyText.project_title || "PDF";
      pdfFrame.removeAttribute("src");
      if (pdf) {
        pdfFrame.dataset.src = pdf;
        whenNearViewport(pdfFrame, () => { pdfFrame.src = pdfFrame.dataset.src; });
      } else {
        delete pdfFrame.dataset.src;
      }
    }

    const pdfDownload = document.querySelector("[data-property-pdf-download]");
    if (pdfDownload) {
      pdfDownload.href = pdf;
      pdfDownload.textContent = propertyText.download_pdf;
    }
    if (projectSection && !pdf) projectSection.hidden = true;

    const plotSection = document.querySelector("[data-property-plot-section]");
    const plotImage = document.querySelector("[data-property-plot-image]");
    const plotTitle = document.querySelector("[data-property-plot-title]");
    const plotGraphic = resolveAsset(media.plot_graphic || "");
    if (plotSection) plotSection.hidden = !plotGraphic;
    if (plotImage && plotGraphic) {
      plotImage.src = plotGraphic;
      plotImage.alt = propertyText.plot_title || "Gráfico parcela del inmueble";
      plotImage.loading = "lazy";
      plotImage.decoding = "async";
    } else if (plotImage) {
      plotImage.remove();
    }
    if (plotTitle) plotTitle.textContent = propertyText.plot_title || "Gráfico parcela";

    const mapFrame = document.querySelector("[data-property-map]");
    const mapSection = document.querySelector("[data-property-map-section]");
    const mapLink = document.querySelector("[data-property-map-link]");
    const mapLinkLabel = document.querySelector("[data-property-map-link-label]");
    const mapAddress = document.querySelector("[data-property-map-address]");
    if (mapFrame && media.map_embed) {
      setupConsentMap(mapFrame, media.map_embed, media.map_url || mapOpenUrl(media.map_embed));
      mapFrame.title = `${propertyText.location_title || propertyMapLabels[currentLanguage] || propertyMapLabels.es}: ${propertyText.location_text || ""}`.trim();
    }
    if (mapSection && !media.map_embed) mapSection.hidden = true;
    if (mapLink && media.map_embed) mapLink.href = media.map_url || mapOpenUrl(media.map_embed);
    if (mapLinkLabel) mapLinkLabel.textContent = propertyMapLabels[currentLanguage] || propertyMapLabels.es;
    if (mapAddress) mapAddress.textContent = propertyText.location_text || "";

    const contactLink = document.querySelector("[data-property-contact-link]");
    if (contactLink) {
      const labels = mixtoLabels("contact");
      const propertyPage = productionUrlForPath(registryProperty?.route || currentPathRoute(), currentLanguage);
      contactLink.href = whatsappUrl(`${labels.waHello} ${labels.waAbout}: ${propertyText.title} (${propertyPage})`);
      contactLink.target = "_blank";
      contactLink.rel = "noopener";
      contactLink.dataset.contactChannel = "whatsapp";
      contactLink.innerHTML = `${contactIcons.whatsapp}<span>${labels.askWhatsapp}</span>`;
      contactLink.classList.add("property-contact-whatsapp");
      const panel = contactLink.parentElement;
      panel?.querySelector("[data-property-contact-more]")?.remove();
      const more = document.createElement("p");
      more.className = "property-contact-more";
      more.dataset.propertyContactMore = "";
      const otherWays = new URL(absoluteRoute("contact"));
      otherWays.searchParams.set("property", registryProperty?.id || currentPropertyId());
      more.innerHTML = `<a href="tel:${site.contact.phone.replace(/\s/g, "")}" data-contact-channel="phone">${labels.call} ${site.contact.phone}</a><a href="${otherWays.href}">${labels.otherWays}</a>`;
      contactLink.insertAdjacentElement("afterend", more);
    }

    const thumbs = document.querySelector("[data-property-thumbs]");
    if (thumbs) {
      propertyGalleryItems = (media.images || []).map((image) => {
        const full = resolveAsset(image.src);
        const alt = image["alt_" + currentLanguage] || image.alt_es || propertyText.title;
        return { full, alt };
      }).filter((item) => item.full && !isVideoSource(item.full));

      const videoThumb = video ? `
        <img src="${escapeAttribute(localImageVariant(poster, "thumb") || poster)}" srcset="${escapeAttribute(imageSrcset(poster))}" sizes="112px" data-full="${escapeAttribute(video)}" data-poster="${escapeAttribute(poster)}" alt="${escapeAttribute(propertyText.title)}" class="active" loading="lazy" decoding="async">
      ` : "";
      const imageThumbs = propertyGalleryItems.map((image, index) => {
        const thumbSrc = localImageVariant(image.full, "thumb") || image.full;
        return `<img src="${escapeAttribute(thumbSrc)}" srcset="${escapeAttribute(imageSrcset(image.full))}" sizes="112px" data-full="${escapeAttribute(image.full)}" data-gallery-index="${index}" alt="${escapeAttribute(image.alt)}" loading="lazy" decoding="async">`;
      }).join("");
      if (!videoThumb && !imageThumbs && poster && !isVideoSource(poster)) {
        propertyGalleryItems = [{ full: poster, alt: propertyText.title }];
      }
      const fallbackThumb = !videoThumb && !imageThumbs && poster ? `<img src="${escapeAttribute(localImageVariant(poster, "thumb") || poster)}" srcset="${escapeAttribute(imageSrcset(poster))}" sizes="112px" data-full="${escapeAttribute(poster)}" data-gallery-index="0" alt="${escapeAttribute(propertyText.title)}" class="active" loading="lazy" decoding="async">` : "";
      thumbs.innerHTML = videoThumb + imageThumbs + fallbackThumb;
    }

    initPropertyGallery();
  }

  async function renderContactPage() {
    if (page !== "contact") return;
    const contactData = await loadJson("contact.json");
    const contactText = pickTranslation(contactData.translations, currentLanguage);
    const labels = mixtoLabels("contact");
    const contact = site.contact;
    const phoneHref = "tel:" + contact.phone.replace(/\s/g, "");

    setSeo(labels.seoTitle, labels.seoDescription);
    const setText = (selector, value) => {
      const element = document.querySelector(selector);
      if (element && value) element.textContent = value;
    };
    setText("[data-contact-title]", contactText.title);
    setText("[data-contact-subtitle]", labels.subtitle);
    setText("[data-contact-lead]", labels.lead);
    setText("[data-contact-back]", contactText.back_home);
    setText("[data-contact-languages-label]", labels.languages);

    let message = labels.waHello;
    const selectedProperty = propertyById(new URLSearchParams(window.location.search).get("property"));
    const topic = document.querySelector("[data-contact-topic]");
    if (selectedProperty) {
      const selectedText = propertyTranslation(selectedProperty);
      const title = selectedText.title || selectedProperty.id;
      const label = contactPropertyLabels[currentLanguage] || contactPropertyLabels.es;
      message = `${labels.waHello} ${labels.waAbout}: ${title} (${productionUrlForPath(selectedProperty.route, currentLanguage)})`;
      if (topic) {
        topic.hidden = false;
        topic.innerHTML = `<span>${label}</span><a href="${propertyUrl(selectedProperty)}">${title}</a>`;
      }
    } else if (topic) {
      topic.hidden = true;
    }

    const channels = document.querySelector("[data-contact-channels]");
    if (channels) {
      const items = [
        { key: "whatsapp", href: whatsappUrl(message), title: "WhatsApp", detail: labels.whatsappDetail, external: true },
        { key: "phone", href: phoneHref, title: labels.call, detail: contact.phone },
        { key: "email", href: `mailto:${contact.email}?subject=${encodeURIComponent(labels.emailSubject)}&body=${encodeURIComponent(message)}`, title: labels.email, detail: contact.email },
        { key: "telegram", href: site.telegram || contact.telegram || "", title: "Telegram", detail: labels.telegramDetail, external: true }
      ].filter((item) => item.href);
      channels.innerHTML = items.map((item) => `
        <a class="contact-channel contact-channel--${item.key}" href="${escapeAttribute(item.href)}" data-contact-channel="${item.key}"${item.external ? ' target="_blank" rel="noopener"' : ""}>
          <span class="contact-channel__icon">${contactIcons[item.key]}</span>
          <span class="contact-channel__text"><strong>${item.title}</strong><small>${item.detail}</small></span>
        </a>`).join("");
    }
    const spoken = document.querySelector("[data-contact-languages]");
    if (spoken && contact.spokenLanguages) spoken.textContent = contact.spokenLanguages.split(/\s*-\s*/).join(" · ");
  }

  function renderParagraphs(items) {
    return items.map((item) => `<p>${item}</p>`).join("");
  }

  function sectionImageMarkup(image, className) {
    if (!image || !image.src) return "";
    return `
      <figure class="${className}">
        ${responsiveImageMarkup(image.src, image.alt || "", "(max-width: 860px) 100vw, 760px")}
      </figure>
    `;
  }

  function serviceFallbackText(service) {
    const base = serviceFallbackCopy[currentLanguage] || serviceFallbackCopy.es;
    const className = serviceClassById[service.id];
    const homeService = (currentText.services.items || []).find((item) => item.className === className) || {};
    const spanishText = pickTranslation(service.translations || {}, "es");
    const title = homeService.title || spanishText.title || "";
    const intro = homeService.text || spanishText.intro || "";
    return {
      seo_title: `${title} | LacostaHaus`,
      seo_description: intro,
      kicker: base.kicker,
      title,
      intro,
      section_title: base.section_title,
      sections: base.sections,
      aside_title: base.aside_title,
      benefits: base.benefits,
      cta: base.cta
    };
  }

  // Los mapas de Google instalan cookies de Google: no se cargan sin consentimiento
  function loadConsentFrame(frame) {
    const src = frame?.dataset.consentSrc;
    if (!src) return;
    frame.src = src;
    const wrap = frame.closest(".map-wrap");
    wrap?.classList.remove("is-map-blocked");
    wrap?.querySelector(".map-consent")?.remove();
  }

  function setupConsentMap(frame, src, openUrl) {
    const wrap = frame.closest(".map-wrap");
    frame.dataset.consentSrc = src;
    frame.removeAttribute("src");
    wrap?.querySelector(".map-consent")?.remove();
    wrap?.classList.remove("is-map-blocked");
    if (!window.__LCH_PRERENDER__ && readConsent() === "accepted") {
      loadConsentFrame(frame);
      return;
    }
    if (!wrap) return;
    const labels = mapConsentLabels[currentLanguage] || mapConsentLabels.es;
    const box = document.createElement("div");
    box.className = "map-consent";
    box.innerHTML = `
      <p>${labels.text}</p>
      <div class="map-consent__actions">
        <button type="button" class="map-consent__show">${labels.show}</button>
        <a href="${escapeAttribute(openUrl)}" target="_blank" rel="noopener">${propertyMapLabels[currentLanguage] || propertyMapLabels.es}</a>
      </div>`;
    box.querySelector("button").addEventListener("click", () => loadConsentFrame(frame));
    wrap.classList.add("is-map-blocked");
    wrap.appendChild(box);
  }

  async function renderCookiePolicyPage() {
    if (page !== "cookies") return;
    const cookieData = await loadJson("cookie-policy.json");
    const cookieText = pickTranslation(cookieData.translations, currentLanguage);
    const content = document.querySelector("[data-cookie-policy-content]");

    setSeo(cookieText.seo_title, cookieText.seo_description);
    document.querySelector("[data-cookie-title]").textContent = cookieText.title;
    document.querySelector("[data-cookie-updated]").textContent = cookieText.updated;
    document.querySelector("[data-cookie-back]").textContent = cookieText.back_home;

    if (!content) return;
    const table = (data) => `
      <div class="legal-table-wrap">
        <table class="legal-table legal-table--stack">
          <thead><tr>${data.headers.map((header) => `<th scope="col">${header}</th>`).join("")}</tr></thead>
          <tbody>${data.rows.map((row) => `<tr>${row.map((cell, index) => `<td data-label="${escapeAttribute(data.headers[index] || "")}">${cell}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>`;
    content.innerHTML = (cookieText.sections || []).map((section) => `
      <h2>${section.title}</h2>
      ${renderParagraphs(section.paragraphs || [])}
      ${section.table ? table(section.table) : ""}
      ${renderParagraphs(section.after || [])}
    `).join("");
  }

  async function renderPrivacyPolicyPage() {
    if (page !== "privacy") return;
    const privacyData = await loadJson("privacy-policy.json");
    const privacyText = pickTranslation(privacyData.translations, currentLanguage);
    const content = document.querySelector("[data-privacy-policy-content]");

    setSeo(privacyText.seo_title, privacyText.seo_description);
    document.querySelector("[data-privacy-title]").textContent = privacyText.title;
    document.querySelector("[data-privacy-updated]").textContent = privacyText.updated;
    document.querySelector("[data-privacy-back]").textContent = privacyText.back_home;
    content.innerHTML = `
      <h2>${privacyText.identity_title}</h2>
      ${renderParagraphs(privacyText.identity)}
      <h2>${privacyText.data_title}</h2>
      ${renderParagraphs(privacyText.data)}
      <h2>${privacyText.purpose_title}</h2>
      ${renderParagraphs(privacyText.purpose)}
      <h2>${privacyText.legal_title}</h2>
      ${renderParagraphs(privacyText.legal)}
      <h2>${privacyText.rights_title}</h2>
      ${renderParagraphs(privacyText.rights)}
      <h2>${privacyText.retention_title}</h2>
      ${renderParagraphs(privacyText.retention)}
      <h2>${privacyText.third_title}</h2>
      ${renderParagraphs(privacyText.third)}
    `;
  }

  async function renderAgentPage() {
    if (page !== "agent") return;
    const { data: agentData, text: agentText } = await loadAgentData();
    const contact = agentData.contact || {};

    setSeo(agentText.seo_title, agentText.seo_description, "assets/contacto-asesor.webp");
    document.querySelector("[data-agent-kicker]").textContent = agentText.kicker;
    document.querySelector("[data-agent-title]").textContent = agentText.title;
    document.querySelector("[data-agent-role]").textContent = agentText.role;
    document.querySelector("[data-agent-intro]").textContent = agentText.intro;
    document.querySelector("[data-agent-languages-title]").textContent = agentText.languages_title;
    document.querySelector("[data-agent-contact-title]").textContent = agentText.contact_title;
    document.querySelector("[data-agent-back]").textContent = agentText.back;

    renderAgentLanguages(document.querySelector("[data-agent-languages]"), agentData.languages);
    renderAgentContacts(document.querySelector("[data-agent-contact-list]"), agentText, contact);
  }

  async function renderServicePage() {
    if (page !== "service") return;
    const servicesData = await loadJson("services.json");
    const service = (servicesData.services || []).find((item) => item.id === document.body.dataset.serviceId);
    if (!service) return;
    const text = service.translations?.[currentLanguage] || serviceFallbackText(service);

    setSeo(text.seo_title, text.seo_description, serviceHeroImages[service.id] || "assets/hero-principal.webp");
    document.querySelector("[data-service-kicker]").textContent = text.kicker;
    document.querySelector("[data-service-title]").textContent = text.title;
    document.querySelector("[data-service-intro]").textContent = text.intro;
    document.querySelector("[data-service-section-title]").textContent = text.section_title;
    document.querySelector("[data-service-aside-title]").textContent = text.aside_title;
    document.querySelector("[data-service-cta]").textContent = text.cta;

    const sections = document.querySelector("[data-service-sections]");
    if (sections) {
      const images = serviceSectionImages[service.id] || [];
      sections.innerHTML = (text.sections || []).map((section, index) => `
        <section>
          <h3>${section.title}</h3>
          ${sectionImageMarkup(images[index], "content-section-image service-section-image")}
          ${renderParagraphs(section.paragraphs || [])}
        </section>
      `).join("");
    }

    const benefits = document.querySelector("[data-service-benefits]");
    if (benefits) {
      benefits.innerHTML = (text.benefits || []).map((benefit) => `<li>${benefit}</li>`).join("");
    }
  }

  async function renderLocalLandingPage() {
    if (page !== "local-landing") return;
    const data = await loadJson("local-landings.json");
    const landing = (data.landings || []).find((item) => item.id === document.body.dataset.landingId);
    if (!landing) return;
    const text = pickTranslation(landing.translations || {}, currentLanguage);
    const heroImage = landing.hero_image || "assets/hero-principal.webp";

    setSeo(text.seo_title, text.seo_description, heroImage);

    const kicker = document.querySelector("[data-local-kicker]");
    const title = document.querySelector("[data-local-title]");
    const intro = document.querySelector("[data-local-intro]");
    const content = document.querySelector("[data-local-content]");
    const cta = document.querySelector("[data-local-cta]");

    if (kicker) kicker.textContent = text.kicker || "";
    if (title) title.textContent = text.title || "";
    if (intro) intro.textContent = text.intro || "";
    if (cta) {
      cta.textContent = text.cta || "Contactar";
      cta.href = urlForPath("contacto/?utm_source=landing_zona&utm_medium=organic&utm_campaign=" + encodeURIComponent(landing.id));
    }

    if (content) {
      content.innerHTML = (text.sections || []).map((section) => `
        <section>
          <h2>${section.title}</h2>
          ${renderParagraphs(section.paragraphs || [])}
        </section>
      `).join("");
    }

    setJsonLd("localLandingStructuredData", {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: text.title,
      description: text.seo_description || text.intro,
      url: productionUrlForPath(landing.route, currentLanguage),
      inLanguage: document.documentElement.lang || currentLanguage,
      isPartOf: {
        "@type": "WebSite",
        name: site.brand || "LacostaHaus",
        url: productionUrlForPath(site.routes.home, currentLanguage)
      },
      about: { "@id": agencyEntityId() }
    });
  }

  // El build reparte data/articles.json en un índice ligero y un archivo por artículo e idioma;
  // si aún no existen (artículo nuevo sin build), se usa el archivo completo.
  async function articlesData() {
    return (await loadOptionalJson("articles/index.json")) || loadJson("articles.json");
  }

  async function articleData(id) {
    const single = await loadOptionalJson(`articles/${id}.${currentLanguage}.json`);
    if (single) return single;
    const data = await loadJson("articles.json");
    return (data.articles || []).find((item) => item.id === id) || null;
  }

  function articleText(article) {
    return pickTranslation(article.translations || {}, currentLanguage);
  }

  function articleShareMarkup(article, text) {
    const defaults = articleShareLabels[currentLanguage] || articleShareLabels.es;
    // Cada guía puede llevar su propia llamada a la acción (p. ej. compradores en vez de vendedores)
    const labels = text.cta
      ? { ...defaults, ctaTitle: text.cta.title || defaults.ctaTitle, ctaText: text.cta.text || defaults.ctaText, ctaButton: text.cta.button || defaults.ctaButton }
      : defaults;
    const shareUrl = productionUrlForPath(article.route, currentLanguage);
    const shareText = encodeURIComponent(`${text.title} | LacostaHaus`);
    const encodedUrl = encodeURIComponent(shareUrl);
    const contactUrl = new URL(absoluteRoute("contact", currentLanguage));
    contactUrl.searchParams.set("utm_source", "articulo");
    contactUrl.searchParams.set("utm_medium", "cta");
    contactUrl.searchParams.set("utm_campaign", article.id);

    return `
      <aside class="article-action-panel" aria-label="${labels.title}">
        <div class="article-share-row">
          <strong>${labels.title}</strong>
          <div class="article-share-actions">
            <a href="https://api.whatsapp.com/send?text=${shareText}%20${encodedUrl}" target="_blank" rel="noopener" data-share-action="whatsapp">${labels.whatsapp}</a>
            <a href="https://t.me/share/url?url=${encodedUrl}&text=${shareText}" target="_blank" rel="noopener" data-share-action="telegram">${labels.telegram}</a>
            <button type="button" data-copy-link="${shareUrl}">${labels.copy}</button>
          </div>
        </div>
        <div class="article-contact-cta">
          <div>
            <h2>${labels.ctaTitle}</h2>
            <p>${labels.ctaText}</p>
          </div>
          <a class="btn-primary-home btn-hover-effect" href="${contactUrl.href}">${labels.ctaButton}</a>
        </div>
      </aside>
    `;
  }

  function initArticleInteractions() {
    document.querySelectorAll("[data-share-action]").forEach((item) => {
      item.addEventListener("click", () => {
        window.gtag?.("event", "share_article", {
          method: item.dataset.shareAction,
          page_path: window.location.pathname
        });
      });
    });

    document.querySelectorAll("[data-copy-link]").forEach((button) => {
      button.addEventListener("click", async () => {
        const labels = articleShareLabels[currentLanguage] || articleShareLabels.es;
        const original = button.textContent;
        try {
          await navigator.clipboard.writeText(button.dataset.copyLink);
          button.textContent = labels.copied;
        } catch (error) {
          button.textContent = button.dataset.copyLink;
        }
        setTimeout(() => {
          button.textContent = original;
        }, 1800);
      });
    });
  }

  async function renderArticleListPage() {
    if (page !== "articles") return;
    const data = await articlesData();
    const text = pickTranslation(data.translations || {}, currentLanguage);
    const list = document.querySelector("[data-article-list]");

    setSeo(text.seo_title, text.seo_description, "assets/articulos-guias-costa-brava-hero.webp");
    document.querySelector("[data-articles-title]").textContent = text.title;
    document.querySelector("[data-articles-intro]").textContent = text.intro;

    if (list) {
      list.innerHTML = (data.articles || []).map((article) => {
        const item = articleText(article);
        const cardImage = articleHeroImages[article.id] || "assets/articulos-guias-costa-brava-hero.webp";
        return `
          <a class="article-card" href="${urlForPath(article.route)}">
            <figure class="article-card__media">
              ${responsiveImageMarkup(cardImage, item.title, "(max-width: 860px) 100vw, 360px")}
            </figure>
            <span>${item.category}</span>
            <h2>${item.title}</h2>
            <p>${item.excerpt}</p>
            <strong>${item.read_more}</strong>
          </a>
        `;
      }).join("");
    }
  }

  function ideaText(value) {
    if (!value || typeof value !== "object") return String(value || "");
    return value[currentLanguage] || value.es || Object.values(value)[0] || "";
  }

  function loadIdeaPoolState() {
    try {
      return JSON.parse(localStorage.getItem(ideaPoolStateKey) || "{}");
    } catch (error) {
      return {};
    }
  }

  function saveIdeaPoolState(state) {
    localStorage.setItem(ideaPoolStateKey, JSON.stringify(state));
  }

  function ideaPoolCardMarkup(idea, index, labels, state) {
    const itemState = state[idea.id] || {};
    const baseHeat = Number(idea.heat || 40);
    const likes = Math.max(0, baseHeat + Number(itemState.likes || 0) - Number(itemState.dislikes || 0));
    const glow = Math.min(1, Math.max(.32, likes / 100));
    const direction = index % 2 ? "reverse" : "normal";
    const duration = 24 + (index % 4) * 4;
    const delay = -1 * (index * 2.6);

    return `
      <article class="idea-card" data-idea-card="${escapeAttribute(idea.id)}" style="--idea-glow:${glow}; --idea-duration:${duration}s; --idea-delay:${delay}s; --idea-direction:${direction};">
        <span class="idea-card__category">${escapeAttribute(ideaText(idea.category))}</span>
        <h2>${escapeAttribute(ideaText(idea.title))}</h2>
        <p>${escapeAttribute(ideaText(idea.summary))}</p>
        <div class="idea-card__actions">
          <button type="button" data-idea-action="like" data-idea-id="${escapeAttribute(idea.id)}" aria-label="${escapeAttribute(labels.heart)}">♡ <span>${escapeAttribute(labels.heart)}</span></button>
          <button type="button" data-idea-action="dislike" data-idea-id="${escapeAttribute(idea.id)}" aria-label="${escapeAttribute(labels.dislike)}">− <span>${escapeAttribute(labels.dislike)}</span></button>
          <strong data-idea-count="${escapeAttribute(idea.id)}">${likes} ${escapeAttribute(labels.votes)}</strong>
        </div>
        <label class="idea-card__comment">
          <span>${escapeAttribute(labels.comment)}</span>
          <textarea data-idea-comment="${escapeAttribute(idea.id)}" rows="2" placeholder="${escapeAttribute(labels.comment_placeholder)}">${escapeAttribute(itemState.comment || "")}</textarea>
        </label>
        <button class="idea-card__save" type="button" data-idea-action="comment" data-idea-id="${escapeAttribute(idea.id)}">${escapeAttribute(labels.save_comment)}</button>
      </article>
    `;
  }

  function initIdeaPoolInteractions(data, labels) {
    const state = loadIdeaPoolState();
    document.querySelectorAll("[data-idea-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.ideaId;
        if (!id) return;
        state[id] = state[id] || {};

        if (button.dataset.ideaAction === "like") {
          state[id].likes = Number(state[id].likes || 0) + 1;
        } else if (button.dataset.ideaAction === "dislike") {
          state[id].dislikes = Number(state[id].dislikes || 0) + 1;
        } else if (button.dataset.ideaAction === "comment") {
          const textarea = document.querySelector(`[data-idea-comment="${CSS.escape(id)}"]`);
          state[id].comment = textarea ? textarea.value.trim() : "";
          button.textContent = labels.saved;
          setTimeout(() => { button.textContent = labels.save_comment; }, 1400);
        }

        saveIdeaPoolState(state);
        const idea = (data.ideas || []).find((item) => item.id === id);
        const count = document.querySelector(`[data-idea-count="${CSS.escape(id)}"]`);
        const card = document.querySelector(`[data-idea-card="${CSS.escape(id)}"]`);
        const baseHeat = Number(idea?.heat || 40);
        const likes = Math.max(0, baseHeat + Number(state[id].likes || 0) - Number(state[id].dislikes || 0));
        if (count) count.textContent = `${likes} ${labels.votes}`;
        if (card) card.style.setProperty("--idea-glow", String(Math.min(1, Math.max(.32, likes / 100))));
      });
    });
  }

  async function renderIdeaPoolPage() {
    if (page !== "ideas") return;
    const data = await loadJson("ideas-pool.json");
    const labels = pickTranslation(data.translations || {}, currentLanguage);
    const stage = document.querySelector("[data-idea-pool-stage]");
    const state = loadIdeaPoolState();

    setSeo(labels.seo_title, labels.seo_description, "assets/hero-principal.webp");
    const title = document.querySelector("[data-idea-title]");
    const kicker = document.querySelector("[data-idea-kicker]");
    const intro = document.querySelector("[data-idea-intro]");
    const note = document.querySelector("[data-idea-note]");
    if (title) title.textContent = labels.title;
    if (kicker) kicker.textContent = labels.kicker;
    if (intro) intro.textContent = labels.intro;
    if (note) note.textContent = labels.note;

    if (stage) {
      stage.innerHTML = (data.ideas || [])
        .map((idea, index) => ideaPoolCardMarkup(idea, index, labels, state))
        .join("");
      initIdeaPoolInteractions(data, labels);
    }
  }


  // ---- Artículos: cuerpo con resumen, índice, tablas, listas, preguntas y fuentes
  function articleBodyMarkup(text, images) {
    const labels = text.labels || {};
    const sections = text.sections || [];
    const sectionId = (index) => `seccion-${index + 1}`;
    const list = (items) => (items && items.length ? `<ul class="article-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : "");
    const table = (data) => {
      if (!data || !data.rows) return "";
      const head = data.head || [];
      return `
        <div class="article-table-wrap">
          <table class="article-table">
            <thead><tr>${head.map((cell) => `<th scope="col">${cell}</th>`).join("")}</tr></thead>
            <tbody>${data.rows.map((row) => `<tr>${row.map((cell, index) => (index === 0
              ? `<th scope="row">${cell}</th>`
              : `<td data-label="${escapeAttribute(head[index] || "")}">${cell}</td>`)).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>`;
    };
    const byline = text.labels ? `
      <div class="article-byline">
        <img src="${resolveAsset("assets/contacto-asesor-thumb.jpg")}" alt="Sergiu Crudu" width="56" height="56" loading="lazy">
        <div>
          <span>${labels.by} <a href="${absoluteRoute("agent")}">Sergiu Crudu</a></span>
          <small>${labels.role} · ${text.date || ""}</small>
        </div>
      </div>` : "";
    const summary = (text.summary || []).length ? `
      <aside class="article-summary">
        <h2>${labels.summary || ""}</h2>
        <ul>${text.summary.map((item) => `<li>${item}</li>`).join("")}</ul>
      </aside>` : "";
    const toc = text.labels && sections.length > 3 ? `
      <nav class="article-toc" aria-label="${escapeAttribute(labels.toc || "")}">
        <p class="article-toc__title">${labels.toc || ""}</p>
        <ol>
          ${sections.map((section, index) => `<li><a href="#${sectionId(index)}">${section.title}</a></li>`).join("")}
          ${(text.faq || []).length ? `<li><a href="#preguntas-frecuentes">${labels.faq || ""}</a></li>` : ""}
        </ol>
      </nav>` : "";
    const body = sections.map((section, index) => `
      <section id="${sectionId(index)}">
        <h2>${section.title}</h2>
        ${sectionImageMarkup(images[index], "content-section-image article-section-image")}
        ${renderParagraphs(section.paragraphs || [])}
        ${table(section.table)}
        ${list(section.list)}
        ${section.note ? `<p class="article-note">${section.note}</p>` : ""}
        ${renderParagraphs(section.after || [])}
      </section>`).join("");
    const faq = (text.faq || []).length ? `
      <section class="article-faq" id="preguntas-frecuentes">
        <h2>${labels.faq || ""}</h2>
        ${text.faq.map((item) => `<details><summary>${item.q}</summary><p>${item.a}</p></details>`).join("")}
      </section>` : "";
    const sources = (text.sources || []).length || text.disclaimer ? `
      <section class="article-sources">
        ${(text.sources || []).length ? `<h2>${labels.sources || ""}</h2>
        <ul>${text.sources.map((source) => `<li><a href="${escapeAttribute(source.url)}" target="_blank" rel="noopener">${source.label}</a></li>`).join("")}</ul>` : ""}
        ${text.disclaimer ? `<p class="article-disclaimer">${text.disclaimer}</p>` : ""}
      </section>` : "";
    return byline + summary + toc + body + faq + sources;
  }

  async function renderArticlePage() {
    if (page !== "article") return;
    const article = await articleData(document.body.dataset.articleId);
    if (!article) return;
    const text = articleText(article);

    const heroImage = articleHeroImages[article.id] || (articleSectionImages[article.id] || [])[0]?.src || "assets/articulos-guias-costa-brava-hero.webp";
    setSeo(text.seo_title, text.seo_description, heroImage);
    document.title = text.seo_title || `${text.title} | LacostaHaus`;
    const categoryEl = document.querySelector("[data-article-category]");
    const titleEl = document.querySelector("[data-article-title]");
    const excerptEl = document.querySelector("[data-article-excerpt]");
    const dateEl = document.querySelector("[data-article-date]");
    if (categoryEl) categoryEl.textContent = text.category;
    if (titleEl) titleEl.textContent = text.title;
    if (excerptEl) excerptEl.textContent = text.excerpt;
    if (dateEl) dateEl.textContent = text.date;

    const content = document.querySelector("[data-article-content]");
    const images = articleSectionImages[article.id] || [];
    if (content) {
      content.innerHTML = articleBodyMarkup(text, images) + articleShareMarkup(article, text);
      initArticleInteractions();
    }
    setJsonLd("articleStructuredData", {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: text.title,
      description: text.seo_description || text.excerpt,
      author: text.labels
        ? { "@type": "Person", name: "Sergiu Crudu", jobTitle: text.labels.role, url: productionUrlForPath(site.routes.agent || "agente-inmobiliario/", currentLanguage) }
        : { "@type": "Organization", name: site.brand || "LacostaHaus" },
      publisher: {
        "@type": "Organization",
        name: site.brand || "LacostaHaus",
        logo: { "@type": "ImageObject", url: productionAssetUrl(site.logo || "assets/logo-lacostahaus.webp") }
      },
      mainEntityOfPage: productionUrlForPath(article.route, currentLanguage),
      datePublished: article.published || "2026-06-18",
      dateModified: article.updated || article.published || "2026-06-18",
      inLanguage: document.documentElement.lang || currentLanguage,
      image: productionAssetUrl(heroImage)
    });
    if ((text.faq || []).length) {
      setJsonLd("articleFaqStructuredData", {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: text.faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a }
        }))
      });
    } else {
      document.getElementById("articleFaqStructuredData")?.remove();
    }
    setJsonLd("articleBreadcrumbStructuredData", {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.brand || "LacostaHaus", item: productionUrlForPath(site.routes.home, currentLanguage) },
        { "@type": "ListItem", position: 2, name: "Artículos", item: productionUrlForPath("articulos/", currentLanguage) },
        { "@type": "ListItem", position: 3, name: text.title, item: productionUrlForPath(article.route, currentLanguage) }
      ]
    });
  }

  function initCookies() {
    const banner = document.getElementById("cookieBanner");
    if (!banner) return;
    const accept = document.getElementById("cookieAccept");
    const reject = document.getElementById("cookieReject");
    const saved = readConsent();

    function updateConsent(granted) {
      window.gtag("consent", "update", {
        ad_storage: granted ? "granted" : "denied",
        analytics_storage: granted ? "granted" : "denied",
        ad_user_data: granted ? "granted" : "denied",
        ad_personalization: granted ? "granted" : "denied",
        functionality_storage: "granted",
        security_storage: "granted"
      });
    }

    function loadGtm() {
      if (!site.gtmId || window.__lacostahausGtmLoaded) return;
      window.__lacostahausGtmLoaded = true;
      window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      const firstScript = document.getElementsByTagName("script")[0];
      const gtmScript = document.createElement("script");
      gtmScript.async = true;
      gtmScript.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(site.gtmId);
      firstScript.parentNode.insertBefore(gtmScript, firstScript);
    }

    function close(value) {
      writeConsent(value);
      banner.hidden = true;
    }

    if (saved === "accepted") {
      updateConsent(true);
      loadGtm();
      banner.hidden = true;
    } else if (saved === "rejected") {
      updateConsent(false);
      banner.hidden = true;
    } else {
      banner.hidden = false;
    }

    if (accept) {
      accept.addEventListener("click", () => {
        updateConsent(true);
        loadGtm();
        close("accepted");
        document.querySelectorAll("iframe[data-consent-src]").forEach(loadConsentFrame);
      });
    }

    // Borra las cookies de medición de Google si el usuario retira el consentimiento
    function clearAnalyticsCookies() {
      const host = window.location.hostname;
      const domains = ["", host, "." + host.replace(/^www\./, "")];
      document.cookie.split(";").forEach((part) => {
        const name = part.split("=")[0].trim();
        if (!/^(_ga|_gid|_gat|_gcl)/.test(name)) return;
        domains.forEach((domain) => {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? "; domain=" + domain : ""}`;
        });
      });
    }

    if (reject) {
      reject.addEventListener("click", () => {
        const wasLoaded = window.__lacostahausGtmLoaded;
        updateConsent(false);
        close("rejected");
        clearAnalyticsCookies();
        if (wasLoaded) window.location.reload();
      });
    }

    // Enlace permanente «Configurar cookies» del pie: vuelve a mostrar el aviso para cambiar la decisión
    if (!window.__lacostahausCookieSettings) {
      window.__lacostahausCookieSettings = true;
      document.addEventListener("click", (event) => {
        const trigger = event.target.closest("[data-cookie-settings]");
        if (!trigger) return;
        event.preventDefault();
        banner.hidden = false;
        (readConsent() === "accepted" ? reject : accept)?.focus();
      });
    }
  }

  function analyticsAllowed() {
    return readConsent() === "accepted";
  }

  function trackEvent(name, params = {}) {
    if (!analyticsAllowed()) return;
    const payload = {
      page_path: window.location.pathname,
      page_language: currentLanguage,
      page_title: document.title,
      ...params
    };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...payload });
    window.gtag?.("event", name, payload);
  }

  function eventLabel(element) {
    return (element?.textContent || element?.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 90);
  }

  function initAnalyticsEvents() {
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a, button");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      // En los enlaces SVG (mapa) link.href no es texto
      const absoluteHref = String(typeof link.href === "string" ? link.href : (link.href?.baseVal || href || ""));
      const label = eventLabel(link);

      if (absoluteHref.includes("api.whatsapp.com") || absoluteHref.includes("wa.me")) {
        trackEvent("generate_lead", { method: "whatsapp", link_text: label, link_url: absoluteHref });
        trackEvent("contact_whatsapp_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (absoluteHref.includes("t.me")) {
        trackEvent("contact_telegram_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (href.startsWith("mailto:")) {
        trackEvent("generate_lead", { method: "email", link_text: label, link_url: href });
        trackEvent("contact_email_click", { link_text: label, link_url: href });
        return;
      }

      if (href.startsWith("tel:")) {
        trackEvent("generate_lead", { method: "phone", link_text: label, link_url: href });
        trackEvent("contact_phone_click", { link_text: label, link_url: href });
        return;
      }

      if (link.closest(".language-menu")) {
        trackEvent("language_change_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (link.closest(".site-nav")) {
        trackEvent("navigation_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (link.closest(".catalog-card")) {
        trackEvent("select_item", { item_list_name: "catalog", link_text: label, link_url: absoluteHref });
        trackEvent("property_catalog_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (link.closest(".coverflow-card")) {
        trackEvent("select_item", { item_list_name: "home_showcase", link_text: label, link_url: absoluteHref });
        trackEvent("property_showcase_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (link.closest(".hero-selection-card")) {
        trackEvent("property_selection_click", { link_text: label, link_url: absoluteHref });
        return;
      }

      if (link.matches(".btn-primary-home, .btn-secondary-home, .btn-outline, .btn-hover-effect") || link.closest(".service-card-home")) {
        trackEvent("cta_click", { link_text: label, link_url: absoluteHref });
      }
    });

    document.addEventListener("submit", (event) => {
      const form = event.target.closest("form");
      if (!form) return;
      trackEvent("form_submit_attempt", {
        method: "contact_form",
        form_id: form.id || "",
        form_name: form.getAttribute("name") || eventLabel(form)
      });

      if (form.classList.contains("contact-form-v2")) {
        event.preventDefault();
        const formData = new FormData(form);
        if ((formData.get("_honey") || "").trim()) return;

        const labels = contactFormStatusLabels[currentLanguage] || contactFormStatusLabels.es;
        const subject = formData.get("_subject") || "Nueva solicitud desde LacostaHaus";
        const property = formData.get("property");
        const lines = [
          `Nombre: ${formData.get("name") || ""}`,
          `Email: ${formData.get("email") || ""}`,
          `Telefono: ${formData.get("phone") || ""}`,
          property ? `Inmueble: ${property}` : "",
          "",
          "Mensaje:",
          formData.get("message") || ""
        ].filter((line, index) => line || index === 4);
        const submit = form.querySelector("[data-contact-submit]");
        const endpoint = site?.contact?.formEndpoint || "/api/telegram";
        const payload = {
          name: String(formData.get("name") || "").trim(),
          email: String(formData.get("email") || "").trim(),
          phone: String(formData.get("phone") || "").trim(),
          message: String(formData.get("message") || "").trim(),
          property: property ? String(property).trim() : "",
          subject: String(subject),
          language: currentLanguage,
          page_url: window.location.href
        };

        setContactStatus(form, labels.sending);
        if (submit) submit.disabled = true;

        fetch(new URL(endpoint, window.location.origin).href, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload)
        }).then((response) => {
          if (!response.ok) throw new Error("Contact endpoint " + response.status);
          trackEvent("generate_lead", { method: "contact_form", form_id: form.id || "" });
          form.reset();
          setContactStatus(form, labels.success, "success");
        }).catch(() => {
          const fallback = document.createElement("a");
          fallback.href = telegramShareUrl(lines.join("\n"));
          fallback.target = "_blank";
          fallback.rel = "noopener";
          fallback.textContent = labels.fallback;
          setContactStatus(form, "", "error");
          const status = form.querySelector("[data-contact-status]");
          if (status) {
            status.append(document.createTextNode(labels.error + " "), fallback);
            status.hidden = false;
          }
        }).finally(() => {
          if (submit) submit.disabled = false;
        });
      }
    });
  }

  function dropdownTrigger(dropdown) {
    return Array.from(dropdown.children).find((child) => child.tagName === "A");
  }

  function closeMobileDropdowns(nav, except = null) {
    nav.querySelectorAll(".dropdown.is-open").forEach((dropdown) => {
      if (dropdown === except) return;
      dropdown.classList.remove("is-open");
      const trigger = dropdownTrigger(dropdown);
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }

  function initMenuToggle() {
    const button = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".site-nav");
    if (!button || !nav) return;
    const mobileQuery = window.matchMedia("(max-width: 940px)");

    button.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      button.setAttribute("aria-expanded", String(isOpen));
      if (!isOpen) closeMobileDropdowns(nav);
    });

    nav.querySelectorAll(".dropdown").forEach((dropdown) => {
      const menu = dropdown.querySelector(".dropdown-menu");
      const trigger = dropdownTrigger(dropdown);
      if (!menu || !trigger) return;
      const isDirectMobileLink = trigger.dataset.route === "properties";
      trigger.setAttribute("aria-haspopup", "true");
      trigger.setAttribute("aria-expanded", "false");

      trigger.addEventListener("click", (event) => {
        if (!mobileQuery.matches) return;
        if (isDirectMobileLink) return;
        if (!dropdown.classList.contains("is-open")) {
          event.preventDefault();
          closeMobileDropdowns(nav, dropdown);
          dropdown.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
          return;
        }
        if (trigger.getAttribute("href") === "#") {
          event.preventDefault();
        }
      });
    });

    const resetDropdowns = () => {
      if (!mobileQuery.matches) closeMobileDropdowns(nav);
    };
    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener("change", resetDropdowns);
    } else if (mobileQuery.addListener) {
      mobileQuery.addListener(resetDropdowns);
    }
  }

  // ---- Mixto: textos y utilidades añadidas -------------------------------
  const mixtoText = {
    legalBar: {
      es: { aria: "Información legal", notice: "Aviso legal", privacy: "Privacidad", cookies: "Cookies", settings: "Configurar cookies" },
      ca: { aria: "Informació legal", notice: "Avís legal", privacy: "Privacitat", cookies: "Cookies", settings: "Configurar cookies" },
      en: { aria: "Legal information", notice: "Legal notice", privacy: "Privacy", cookies: "Cookies", settings: "Cookie settings" },
      fr: { aria: "Informations légales", notice: "Mentions légales", privacy: "Confidentialité", cookies: "Cookies", settings: "Paramètres des cookies" },
      de: { aria: "Rechtliches", notice: "Impressum", privacy: "Datenschutz", cookies: "Cookies", settings: "Cookie-Einstellungen" },
      ru: { aria: "Правовая информация", notice: "Правовая информация", privacy: "Конфиденциальность", cookies: "Файлы cookie", settings: "Настройки cookie" }
    },
    contact: {
      es: {
        seoTitle: "Contacto | Agente inmobiliario en la Costa Brava | LacostaHaus",
        seoDescription: "Habla directamente con Sergiu Crudu por WhatsApp, teléfono, email o Telegram para comprar, vender o valorar una propiedad en la Costa Brava.",
        subtitle: "Para comprar, vender o valorar una propiedad en la Costa Brava.",
        lead: "Elige cómo prefieres contactar. Todos los canales llegan directamente a Sergiu Crudu.",
        languages: "Idiomas de atención",
        call: "Llamar", email: "Email", whatsappDetail: "Mensaje directo", telegramDetail: "@sergiu_LacostaHaus",
        emailSubject: "Consulta desde lacostahaus.com",
        waHello: "Hola Sergiu, te escribo desde lacostahaus.com.", waAbout: "Me interesa este inmueble",
        askWhatsapp: "Preguntar por WhatsApp", otherWays: "Más formas de contacto"
      },
      ca: {
        seoTitle: "Contacte | Agent immobiliari a la Costa Brava | LacostaHaus",
        seoDescription: "Parla directament amb Sergiu Crudu per WhatsApp, telèfon, correu o Telegram per comprar, vendre o valorar una propietat a la Costa Brava.",
        subtitle: "Per comprar, vendre o valorar una propietat a la Costa Brava.",
        lead: "Tria com prefereixes contactar. Tots els canals arriben directament a Sergiu Crudu.",
        languages: "Idiomes d'atenció",
        call: "Trucar", email: "Correu", whatsappDetail: "Missatge directe", telegramDetail: "@sergiu_LacostaHaus",
        emailSubject: "Consulta des de lacostahaus.com",
        waHello: "Hola Sergiu, t'escric des de lacostahaus.com.", waAbout: "M'interessa aquest immoble",
        askWhatsapp: "Preguntar per WhatsApp", otherWays: "Més formes de contacte"
      },
      en: {
        seoTitle: "Contact | Real estate agent on the Costa Brava | LacostaHaus",
        seoDescription: "Talk directly to Sergiu Crudu on WhatsApp, by phone, email or Telegram to buy, sell or value a property on the Costa Brava.",
        subtitle: "To buy, sell or value a property on the Costa Brava.",
        lead: "Choose how you prefer to get in touch. Every channel goes straight to Sergiu Crudu.",
        languages: "Languages spoken",
        call: "Call", email: "Email", whatsappDetail: "Direct message", telegramDetail: "@sergiu_LacostaHaus",
        emailSubject: "Enquiry from lacostahaus.com",
        waHello: "Hello Sergiu, I'm writing from lacostahaus.com.", waAbout: "I'm interested in this property",
        askWhatsapp: "Ask on WhatsApp", otherWays: "Other ways to get in touch"
      },
      fr: {
        seoTitle: "Contact | Agent immobilier sur la Costa Brava | LacostaHaus",
        seoDescription: "Parlez directement avec Sergiu Crudu par WhatsApp, téléphone, e-mail ou Telegram pour acheter, vendre ou estimer un bien sur la Costa Brava.",
        subtitle: "Pour acheter, vendre ou estimer un bien sur la Costa Brava.",
        lead: "Choisissez votre moyen de contact. Tous les canaux arrivent directement à Sergiu Crudu.",
        languages: "Langues parlées",
        call: "Appeler", email: "E-mail", whatsappDetail: "Message direct", telegramDetail: "@sergiu_LacostaHaus",
        emailSubject: "Demande depuis lacostahaus.com",
        waHello: "Bonjour Sergiu, je vous écris depuis lacostahaus.com.", waAbout: "Ce bien m'intéresse",
        askWhatsapp: "Demander sur WhatsApp", otherWays: "Autres moyens de contact"
      },
      de: {
        seoTitle: "Kontakt | Immobilienmakler an der Costa Brava | LacostaHaus",
        seoDescription: "Sprechen Sie direkt mit Sergiu Crudu per WhatsApp, Telefon, E-Mail oder Telegram, um eine Immobilie an der Costa Brava zu kaufen, zu verkaufen oder bewerten zu lassen.",
        subtitle: "Für Kauf, Verkauf oder Bewertung einer Immobilie an der Costa Brava.",
        lead: "Wählen Sie Ihren Kontaktweg. Alle Kanäle gehen direkt an Sergiu Crudu.",
        languages: "Sprachen",
        call: "Anrufen", email: "E-Mail", whatsappDetail: "Direktnachricht", telegramDetail: "@sergiu_LacostaHaus",
        emailSubject: "Anfrage über lacostahaus.com",
        waHello: "Hallo Sergiu, ich schreibe Ihnen über lacostahaus.com.", waAbout: "Ich interessiere mich für diese Immobilie",
        askWhatsapp: "Per WhatsApp anfragen", otherWays: "Weitere Kontaktwege"
      },
      ru: {
        seoTitle: "Контакты | Агент по недвижимости на Коста-Браве | LacostaHaus",
        seoDescription: "Свяжитесь напрямую с Серджиу Круду через WhatsApp, по телефону, email или в Telegram, чтобы купить, продать или оценить недвижимость на Коста-Браве.",
        subtitle: "Покупка, продажа и оценка недвижимости на Коста-Браве.",
        lead: "Выберите удобный способ связи. Все каналы ведут напрямую к Серджиу Круду.",
        languages: "Языки общения",
        call: "Позвонить", email: "Email", whatsappDetail: "Личное сообщение", telegramDetail: "@sergiu_LacostaHaus",
        emailSubject: "Запрос с сайта lacostahaus.com",
        waHello: "Здравствуйте, Серджиу! Пишу с сайта lacostahaus.com.", waAbout: "Меня интересует этот объект",
        askWhatsapp: "Спросить в WhatsApp", otherWays: "Другие способы связи"
      }
    },
    map: {
      es: { kicker: "Zonas", title: "Dónde están nuestros inmuebles", intro: "Cada línea marca el límite de un municipio. Los resaltados tienen inmuebles publicados: pulsa uno para ver solo los de esa zona.", sea: "Mar Mediterráneo", one: "inmueble", many: "inmuebles", all: "Ver todos los inmuebles", source: "Límites: Instituto Geográfico Nacional (IGN) y Natural Earth" },
      ca: { kicker: "Zones", title: "On són els nostres immobles", intro: "Cada línia marca el límit d'un municipi. Els destacats tenen immobles publicats: prem-ne un per veure només els d'aquella zona.", sea: "Mar Mediterrània", one: "immoble", many: "immobles", all: "Veure tots els immobles", source: "Límits: Institut Geogràfic Nacional (IGN) i Natural Earth" },
      en: { kicker: "Areas", title: "Where our properties are", intro: "Each line marks a municipal boundary. Highlighted municipalities have listings: tap one to see only the properties there.", sea: "Mediterranean Sea", one: "property", many: "properties", all: "View all properties", source: "Boundaries: Spanish National Geographic Institute (IGN) and Natural Earth" },
      fr: { kicker: "Zones", title: "Où se trouvent nos biens", intro: "Chaque ligne marque la limite d'une commune. Les communes en surbrillance ont des biens en vente : touchez-en une pour ne voir que ceux de cette zone.", sea: "Mer Méditerranée", one: "bien", many: "biens", all: "Voir tous les biens", source: "Limites : Institut géographique national d'Espagne (IGN) et Natural Earth" },
      de: { kicker: "Gebiete", title: "Wo unsere Immobilien liegen", intro: "Jede Linie markiert eine Gemeindegrenze. Hervorgehobene Gemeinden haben Angebote: Tippen Sie darauf, um nur die Immobilien dort zu sehen.", sea: "Mittelmeer", one: "Immobilie", many: "Immobilien", all: "Alle Immobilien ansehen", source: "Grenzen: Spanisches Nationales Geographisches Institut (IGN) und Natural Earth" },
      ru: { kicker: "Районы", title: "Где находятся наши объекты", intro: "Линии обозначают границы муниципалитетов. В выделенных есть объекты в продаже: нажмите на любой, чтобы увидеть только их.", sea: "Средиземное море", one: "объект", few: "объекта", many: "объектов", all: "Все объекты", source: "Границы: Национальный географический институт Испании (IGN) и Natural Earth" }
    }
  };

  function mixtoLabels(section) {
    const table = mixtoText[section] || {};
    return table[currentLanguage] || table.es || {};
  }

  function normalizeSearch(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\u0400-\u04ff]+/g, " ")
      .trim();
  }

  function whatsappUrl(text) {
    const number = String(site.contact?.whatsapp || site.contact?.phone || "").replace(/[^\d]/g, "");
    const target = new URL("https://wa.me/" + number);
    if (text) target.searchParams.set("text", text);
    return target.href;
  }

  const contactIcons = {
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5.1 5.24-1.37A9.9 9.9 0 1 0 12.04 2Zm0 18.1c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.1.82.83-3.03-.2-.31a8.2 8.2 0 1 1 7.02 3.87Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.13-.16.24-.63.8-.78.96-.14.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.24-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3c-.22.25-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.17 1.73 2.64 4.2 3.7.58.26 1.04.41 1.4.52.59.19 1.12.16 1.55.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.17-.47-.29Z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v.5l8 5 8-5V7H4Zm16 2.85-7.47 4.67a1 1 0 0 1-1.06 0L4 9.85V17h16V9.85Z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.93 4.18 18.6 19.86c-.25 1.11-.9 1.38-1.82.86l-5.03-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.12 9.32-8.42c.4-.36-.09-.56-.63-.2L5.83 13.36.87 11.81c-1.08-.34-1.1-1.08.23-1.6L20.5 2.72c.9-.34 1.69.2 1.43 1.46Z"/></svg>'
  };

  async function renderLegalNoticePage() {
    if (page !== "legal") return;
    const legalData = await loadJson("legal-notice.json");
    const text = pickTranslation(legalData.translations, currentLanguage);
    const owner = legalData.owner || {};
    setSeo(text.seo_title, text.seo_description);
    const title = document.querySelector("[data-legal-title]");
    if (title) title.textContent = text.title;
    const updated = document.querySelector("[data-legal-updated]");
    if (updated) updated.textContent = text.updated;
    const back = document.querySelector("[data-legal-back]");
    if (back) back.textContent = text.back_home;
    const identity = (text.identity_fields || [])
      .filter((field) => owner[field.key])
      .map((field) => `<li><strong>${field.label}:</strong> ${owner[field.key]}</li>`)
      .join("");
    const content = document.querySelector("[data-legal-content]");
    if (content) {
      content.innerHTML = `
        <h2>${text.identity_title}</h2>
        <ul class="legal-identity">${identity}</ul>
        ${(text.sections || []).map((section) => `<h2>${section.title}</h2>${renderParagraphs(section.paragraphs)}`).join("")}
      `;
    }
  }

  async function renderHomeMap() {
    const section = document.querySelector("[data-home-map]");
    if (!section) return;
    const labels = mixtoLabels("map");
    const config = await loadOptionalJson("mapa-municipios.json");
    if (!config || !Array.isArray(config.municipalities)) {
      section.hidden = true;
      return;
    }
    const setText = (selector, value) => {
      const element = section.querySelector(selector);
      if (element && value) element.textContent = value;
    };
    setText("[data-map-kicker]", labels.kicker);
    setText("[data-map-title]", labels.title);
    setText("[data-map-intro]", labels.intro);
    setText("[data-map-source]", labels.source);
    const allLink = section.querySelector("[data-map-all]");
    if (allLink) {
      allLink.textContent = labels.all;
      allLink.href = absoluteRoute("properties");
    }

    const countLabel = (count) => {
      if (currentLanguage === "ru") {
        const mod10 = count % 10;
        const mod100 = count % 100;
        if (mod10 === 1 && mod100 !== 11) return `${count} ${labels.one}`;
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ${labels.few}`;
        return `${count} ${labels.many}`;
      }
      return `${count} ${count === 1 ? labels.one : labels.many}`;
    };

    const counts = new Map();
    orderedProperties(propertiesData.catalog).forEach((property) => {
      const es = (property.translations && property.translations.es) || {};
      const haystack = normalizeSearch([es.location, es.title, property.id].join(" ")).replace(/ /g, "");
      const municipality = config.municipalities.find((entry) => (entry.match || []).some((term) => haystack.includes(normalizeSearch(term).replace(/ /g, ""))));
      if (municipality) counts.set(municipality.code, (counts.get(municipality.code) || 0) + 1);
    });

    const catalogUrl = (name) => {
      const target = new URL(absoluteRoute("properties"));
      target.searchParams.set("q", name);
      return target.href;
    };

    const rows = config.municipalities
      .filter((entry) => counts.get(entry.code))
      .map((entry) => ({ entry, count: counts.get(entry.code) }))
      .sort((a, b) => b.count - a.count || a.entry.name.localeCompare(b.entry.name));
    const list = section.querySelector("[data-map-list]");
    if (list) {
      list.innerHTML = rows
        .map(({ entry, count }) => `<li><a href="${catalogUrl(entry.name)}" data-map-code="${entry.code}"><span>${entry.name}</span><small>${countLabel(count)}</small></a></li>`)
        .join("");
    }
    section.__mapState = { config, counts, rows, labels, countLabel, catalogUrl };
    // El mapa se muestra ampliado por defecto (en pantallas estrechas no cambia nada)
    if (!section.dataset.mapInit) section.classList.add("is-map-expanded");
    if (window.__LCH_PRERENDER__) return;
    initInteractiveMap(section);
  }

  // ---- Mapa interactivo: de Europa a los municipios -------------------------
  const mapUiText = {
    es: { zoomIn: "Acercar", zoomOut: "Alejar", europe: "Ver Europa", costa: "Volver a la Costa Brava", expand: "Ampliar mapa", collapse: "Reducir mapa", hintWheel: "Usa Ctrl + rueda para hacer zoom", hintWheelMac: "Usa ⌘ + rueda para hacer zoom", hintTouch: "Usa dos dedos para mover el mapa", mapLabel: "Mapa interactivo. Arrastra para moverte; usa los botones o las teclas + y − para acercar o alejar." },
    ca: { zoomIn: "Apropar", zoomOut: "Allunyar", europe: "Veure Europa", costa: "Tornar a la Costa Brava", expand: "Ampliar el mapa", collapse: "Reduir el mapa", hintWheel: "Fes servir Ctrl + roda per fer zoom", hintWheelMac: "Fes servir ⌘ + roda per fer zoom", hintTouch: "Fes servir dos dits per moure el mapa", mapLabel: "Mapa interactiu. Arrossega per moure't; fes servir els botons o les tecles + i − per apropar o allunyar." },
    en: { zoomIn: "Zoom in", zoomOut: "Zoom out", europe: "View Europe", costa: "Back to the Costa Brava", expand: "Enlarge map", collapse: "Shrink map", hintWheel: "Use Ctrl + scroll to zoom", hintWheelMac: "Use ⌘ + scroll to zoom", hintTouch: "Use two fingers to move the map", mapLabel: "Interactive map. Drag to move; use the buttons or the + and − keys to zoom." },
    fr: { zoomIn: "Zoom avant", zoomOut: "Zoom arrière", europe: "Voir l'Europe", costa: "Revenir à la Costa Brava", expand: "Agrandir la carte", collapse: "Réduire la carte", hintWheel: "Utilisez Ctrl + molette pour zoomer", hintWheelMac: "Utilisez ⌘ + molette pour zoomer", hintTouch: "Utilisez deux doigts pour déplacer la carte", mapLabel: "Carte interactive. Faites glisser pour vous déplacer ; utilisez les boutons ou les touches + et − pour zoomer." },
    de: { zoomIn: "Hineinzoomen", zoomOut: "Herauszoomen", europe: "Europa anzeigen", costa: "Zurück zur Costa Brava", expand: "Karte vergrößern", collapse: "Karte verkleinern", hintWheel: "Strg + Mausrad zum Zoomen", hintWheelMac: "⌘ + Mausrad zum Zoomen", hintTouch: "Mit zwei Fingern die Karte bewegen", mapLabel: "Interaktive Karte. Zum Bewegen ziehen; mit den Schaltflächen oder den Tasten + und − zoomen." },
    ru: { zoomIn: "Приблизить", zoomOut: "Отдалить", europe: "Показать Европу", costa: "Вернуться к Коста-Браве", expand: "Увеличить карту", collapse: "Уменьшить карту", hintWheel: "Используйте Ctrl + колесо мыши для масштаба", hintWheelMac: "Используйте ⌘ + колесо мыши для масштаба", hintTouch: "Перемещайте карту двумя пальцами", mapLabel: "Интерактивная карта. Перетаскивайте, чтобы двигаться; для масштаба используйте кнопки или клавиши + и −." }
  };

  const mapPlaceNames = {
    costa: { default: "Costa Brava", ru: "Коста-Брава" },
    barcelona: { default: "Barcelona", ru: "Барселона" },
    madrid: { default: "Madrid", ru: "Мадрид" },
    paris: { default: "Paris", es: "París", ca: "París", ru: "Париж" },
    london: { default: "London", es: "Londres", ca: "Londres", fr: "Londres", ru: "Лондон" },
    berlin: { default: "Berlin", es: "Berlín", ca: "Berlín", ru: "Берлин" },
    amsterdam: { default: "Amsterdam", es: "Ámsterdam", ru: "Амстердам" },
    brussels: { default: "Brussels", es: "Bruselas", ca: "Brussel·les", fr: "Bruxelles", de: "Brüssel", ru: "Брюссель" },
    bucharest: { default: "Bucharest", es: "Bucarest", ca: "Bucarest", fr: "Bucarest", de: "Bukarest", ru: "Бухарест" },
    moscow: { default: "Moscow", es: "Moscú", ca: "Moscou", fr: "Moscou", de: "Moskau", ru: "Москва" },
    girona: { default: "Girona", ru: "Жирона" },
    figueres: { default: "Figueres", ru: "Фигерас" }
  };

  const mapIcons = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 11h14v2H5z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8ZM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4ZM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4H4.3Zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16Zm3-8h-3a8 8 0 0 1 4.4-3.6A15.7 15.7 0 0 0 8.1 8ZM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4Zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4Zm.2 5.6a15.7 15.7 0 0 0 1.4-3.6h3a8 8 0 0 1-4.4 3.6Zm1.8-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4h-3.4Z"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 3h-2.1A7 7 0 0 0 13 5.1V3h-2v2.1A7 7 0 0 0 5.1 11H3v2h2.1a7 7 0 0 0 5.9 5.9V21h2v-2.1a7 7 0 0 0 5.9-5.9H21v-2Zm-9 6a5 5 0 1 1 0-10 5 5 0 0 1 0 10Z"/></svg>',
    expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h6v2H7.4l3.3 3.3-1.4 1.4L6 7.4V10H4V4Zm10 0h6v6h-2V7.4l-3.3 3.3-1.4-1.4L16.6 6H14V4ZM9.3 13.3l1.4 1.4L7.4 18H10v2H4v-6h2v2.6l3.3-3.3Zm5.4 0 3.3 3.3V14h2v6h-6v-2h2.6l-3.3-3.3 1.4-1.4Z"/></svg>',
    collapse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 4v6H4V8h2.6L3.3 4.7l1.4-1.4L8 6.6V4h2Zm4 0h2v2.6l3.3-3.3 1.4 1.4L17.4 8H20v2h-6V4ZM4 14h6v6H8v-2.6l-3.3 3.3-1.4-1.4L6.6 16H4v-2Zm10 0h6v2h-2.6l3.3 3.3-1.4 1.4-3.3-3.3V20h-2v-6Z"/></svg>'
  };

  // Cielo del mapa del mundo: constelaciones conocidas con posiciones reales (AR h, Dec °, magnitud)
  const mapConstellations = {
    ursa: {
      name: { es: "Osa Mayor", ca: "Óssa Major", en: "Big Dipper", fr: "Grande Ourse", de: "Großer Wagen", ru: "Большая Медведица" },
      stars: [[11.062, 61.75, 1.8], [11.031, 56.38, 2.4], [11.897, 53.69, 2.4], [12.257, 57.03, 3.3], [12.900, 55.96, 1.8], [13.399, 54.93, 2.2], [13.792, 49.31, 1.9]],
      lines: [[6, 5], [5, 4], [4, 3], [3, 0], [0, 1], [1, 2], [2, 3]]
    },
    orion: {
      name: { es: "Orión", ca: "Orió", en: "Orion", fr: "Orion", de: "Orion", ru: "Орион" },
      stars: [[5.919, 7.41, 0.5, "warm"], [5.419, 6.35, 1.6], [5.585, 9.93, 3.4], [5.533, -0.30, 2.2], [5.604, -1.20, 1.7], [5.679, -1.94, 1.7], [5.242, -8.20, 0.1, "cool"], [5.796, -9.67, 2.1]],
      lines: [[2, 0], [2, 1], [0, 1], [0, 5], [1, 3], [3, 4], [4, 5], [5, 7], [3, 6]]
    },
    cassiopeia: {
      name: { es: "Casiopea", ca: "Cassiopea", en: "Cassiopeia", fr: "Cassiopée", de: "Kassiopeia", ru: "Кассиопея" },
      stars: [[0.153, 59.15, 2.3], [0.675, 56.54, 2.2], [0.945, 60.72, 2.4], [1.430, 60.24, 2.7], [1.907, 63.67, 3.4]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4]]
    }
  };

  // Proyección estereográfica de cada constelación sobre su centro (norte arriba, este a la izquierda, en grados)
  const projectedConstellations = {};
  function projectConstellation(key) {
    if (projectedConstellations[key]) return projectedConstellations[key];
    const rad = Math.PI / 180;
    const { stars } = mapConstellations[key];
    const vec = stars.map(([ra, dec]) => {
      const a = ra * 15 * rad;
      const d = dec * rad;
      return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
    });
    const sum = vec.reduce((acc, v) => [acc[0] + v[0], acc[1] + v[1], acc[2] + v[2]], [0, 0, 0]);
    const a0 = Math.atan2(sum[1], sum[0]);
    const d0 = Math.atan2(sum[2], Math.hypot(sum[0], sum[1]));
    const points = stars.map(([ra, dec]) => {
      const a = ra * 15 * rad;
      const d = dec * rad;
      const c = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
      const f = 2 / (1 + c) / rad;
      const x = f * Math.cos(d) * Math.sin(a - a0);
      const y = f * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0));
      return [-x, -y];
    });
    const xs = points.map((pt) => pt[0]);
    const ys = points.map((pt) => pt[1]);
    projectedConstellations[key] = { points, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    return projectedConstellations[key];
  }

  function mapPlaceName(key) {
    const entry = mapPlaceNames[key] || {};
    return entry[currentLanguage] || entry.default || key;
  }

  // Interpolación de zoom suave (van Wijk y Nuij), la misma que usan los mapas web.
  function interpolateMapView(p0, p1) {
    const rho = Math.SQRT2;
    const [ux0, uy0, w0] = p0;
    const [ux1, uy1, w1] = p1;
    const dx = ux1 - ux0;
    const dy = uy1 - uy0;
    const d2 = dx * dx + dy * dy;
    let S;
    let interpolate;
    if (d2 < 1e-12) {
      S = Math.log(w1 / w0) / rho;
      interpolate = (t) => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)];
    } else {
      const d1 = Math.sqrt(d2);
      const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (2 * w0 * 2 * d1);
      const b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (2 * w1 * 2 * d1);
      const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
      const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
      S = (r1 - r0) / rho;
      interpolate = (t) => {
        const s = t * S;
        const coshr0 = Math.cosh(r0);
        const u = w0 / (2 * d1) * (coshr0 * Math.tanh(rho * s + r0) - Math.sinh(r0));
        return [ux0 + u * dx, uy0 + u * dy, w0 * coshr0 / Math.cosh(rho * s + r0)];
      };
    }
    interpolate.duration = Math.abs(S) * 1000;
    return interpolate;
  }

  function initInteractiveMap(section) {
    if (section.dataset.mapInit) return;
    section.dataset.mapInit = "true";
    const state = section.__mapState;
    const viewport = section.querySelector("[data-map-viewport]");
    const svg = section.querySelector("[data-map-svg]");
    if (!viewport || !svg || !state) return;
    const ui = mapUiText[currentLanguage] || mapUiText.es;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let started = false;
    const loadAndBuild = async () => {
      if (started) return;
      started = true;
      try {
        const response = await fetch(new URL("data/mapa-europa.json?v=" + DATA_VERSION, baseUrl));
        if (!response.ok) throw new Error("mapa " + response.status);
        build(await response.json());
      } catch (error) {
        console.warn("No se pudo cargar el mapa.", error);
      }
    };

    if ("IntersectionObserver" in window) {
      const nearObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          nearObserver.disconnect();
          loadAndBuild();
        }
      }, { rootMargin: "500px 0px" });
      nearObserver.observe(section);
    } else {
      loadAndBuild();
    }

    function build(data) {
      const { counts, config, countLabel, catalogUrl } = state;
      const listed = new Set(config.municipalities.filter((entry) => counts.get(entry.code)).map((entry) => entry.code));
      const muniMarkup = data.munis.map((muni) => {
        const has = listed.has(muni.code);
        const shape = `<path class="map-muni${has ? " has-listings" : ""}" data-code="${muni.code}" data-name="${escapeAttribute(muni.name)}" d="${muni.d}"/>`;
        if (!has) return shape;
        const entry = config.municipalities.find((item) => item.code === muni.code);
        return `<a href="${escapeAttribute(catalogUrl(entry.name))}" aria-label="${escapeAttribute(`${entry.name}: ${countLabel(counts.get(muni.code))}`)}">${shape}</a>`;
      }).join("");
      const cities = ["barcelona", "madrid", "paris", "london", "berlin", "bucharest", "moscow"];
      svg.innerHTML = `
        <defs>
          <radialGradient id="lch-map-halo">
            <stop offset="0" stop-color="#7cc8da" stop-opacity=".2"></stop>
            <stop offset=".95" stop-color="#7cc8da" stop-opacity=".2"></stop>
            <stop offset="1" stop-color="#7cc8da" stop-opacity="0"></stop>
          </radialGradient>
        </defs>
        <rect class="map-sea" x="0" y="0" width="100%" height="100%"></rect>
        <g class="map-sky" data-map-sky aria-hidden="true"></g>
        <g class="map-world" data-map-world>
          ${data.ocean ? `<circle class="map-halo" cx="${data.ocean[0]}" cy="${data.ocean[1]}" r="${Math.round(data.ocean[2] * 1.05)}" fill="url(#lch-map-halo)"></circle>` : ""}
          ${data.ocean ? `<circle class="map-ocean" cx="${data.ocean[0]}" cy="${data.ocean[1]}" r="${data.ocean[2]}"></circle>` : ""}
          ${data.graticule ? `<path class="map-graticule" d="${data.graticule}"></path>` : ""}
          ${data.farLand ? `<path class="map-land map-land--far" d="${data.farLand}"></path>` : ""}
          ${data.farBorders ? `<path class="map-line map-line--country map-line--far" d="${data.farBorders}"></path>` : ""}
          <path class="map-land" d="${data.land}"></path>
          <path class="map-line map-line--country" d="${data.countryBorders}"></path>
          <path class="map-land map-land--es" d="${data.spain}"></path>
          <path class="map-line map-line--province" d="${data.provinceBorders}"></path>
          <path class="map-line map-line--region" d="${data.regions}"></path>
          <g class="map-munis">${muniMarkup}</g>
          ${data.catMuniBorders ? `<path class="map-line map-line--muni map-line--muni-cat" d="${data.catMuniBorders}"></path>` : ""}
          <path class="map-line map-line--muni" d="${data.muniBorders}"></path>
          <path class="map-line map-line--shore" d="${data.spainShore || ""}"></path>
          <path class="map-line map-line--frontier" d="${data.spainBorder || ""}"></path>
          <path class="map-line map-line--coast" d="${data.gironaCoast}"></path>
        </g>
        <g class="map-overlay">
          <g class="map-cities">${cities.map((key) => `<g class="map-city${key === "barcelona" ? " map-city--near" : ""}" data-place="${key}"><circle r="3"></circle><text x="7" y="4">${mapPlaceName(key)}</text></g>`).join("")}</g>
          <g class="map-ref">
            <g data-place="girona"><circle r="3"></circle><text x="7" y="4">${mapPlaceName("girona")}</text></g>
            <g data-place="figueres"><circle r="3"></circle><text x="-7" y="4" text-anchor="end">${mapPlaceName("figueres")}</text></g>
          </g>
          <text class="map-sea-label" data-place="sea" text-anchor="middle">${state.labels.sea}</text>
          <g class="map-badges" data-map-badges></g>
          <g class="map-marker" data-map-marker role="button" tabindex="-1" aria-label="${escapeAttribute(ui.costa)}">
            <circle class="map-marker__pulse" r="20"></circle>
            <circle class="map-marker__dot" r="7"></circle>
            <text class="map-marker__label" x="15" y="5">${mapPlaceName("costa")}</text>
          </g>
        </g>`;
      svg.setAttribute("aria-label", ui.mapLabel);
      viewport.setAttribute("tabindex", "0");
      viewport.setAttribute("aria-label", ui.mapLabel);

      const world = svg.querySelector("[data-map-world]");
      const sky = svg.querySelector("[data-map-sky]");
      const marker = svg.querySelector("[data-map-marker]");
      const placeNodes = Array.from(svg.querySelectorAll("[data-place]"));
      const badges = svg.querySelector("[data-map-badges]");
      const badgeNodes = [];
      state.rows.forEach(({ entry, count }) => {
        const muni = data.munis.find((item) => item.code === entry.code);
        if (!muni) return;
        const anchor = entry.anchor || "start";
        const node = document.createElementNS("http://www.w3.org/2000/svg", "g");
        node.setAttribute("class", "map-badge");
        node.innerHTML = `<circle r="11"></circle><text class="map-badge__count" dy="4">${count}</text><text class="map-badge__name" x="${anchor === "end" ? -18 : 18}" dy="4" text-anchor="${anchor}">${entry.name}</text>`;
        badges.appendChild(node);
        const nameNode = node.querySelector(".map-badge__name");
        let width = 0;
        try { width = nameNode.getComputedTextLength(); } catch (error) { width = entry.name.length * 8; }
        badgeNodes.push({ node, at: muni.c, nameNode, width, preferred: anchor, anchor });
      });

      // Controles
      const controls = document.createElement("div");
      controls.className = "coast-map__controls";
      const button = (key, label, icon) => `<button type="button" data-map-action="${key}" aria-label="${escapeAttribute(label)}" title="${escapeAttribute(label)}">${mapIcons[icon]}</button>`;
      controls.innerHTML = `
        <div class="coast-map__control-group">${button("in", ui.zoomIn, "plus")}${button("out", ui.zoomOut, "minus")}</div>
        <div class="coast-map__control-group">${button("europe", ui.europe, "globe")}${button("costa", ui.costa, "target")}</div>
        <div class="coast-map__control-group coast-map__control-group--expand">${button("expand", ui.expand, "expand")}</div>`;
      viewport.appendChild(controls);
      const hint = document.createElement("div");
      hint.className = "coast-map__hint";
      hint.setAttribute("aria-hidden", "true");
      viewport.appendChild(hint);
      const tip = document.createElement("div");
      tip.className = "coast-map__tip";
      tip.hidden = true;
      viewport.appendChild(tip);

      // Estado de la vista: pantalla = mundo * k + t
      let W = viewport.clientWidth || 500;
      let H = viewport.clientHeight || 700;
      let k = 1;
      let tx = 0;
      let ty = 0;
      let animation = 0;
      let active = false;
      let userMoved = false;
      const limits = data.views.limits;
      const fit = (box, pad = 16) => {
        const [x0, y0, x1, y1] = box;
        const scale = Math.min((W - pad * 2) / (x1 - x0), (H - pad * 2) / (y1 - y0));
        return { k: scale, tx: W / 2 - (x0 + x1) / 2 * scale, ty: H / 2 - (y0 + y1) / 2 * scale };
      };
      const kCosta = () => fit(data.views.costa, 10).k;
      const kMin = () => fit(limits, 0).k * 0.9;
      const kMax = () => kCosta() * 4;
      const clampView = (view) => {
        const scale = Math.min(Math.max(view.k, kMin()), kMax());
        let x = view.tx;
        let y = view.ty;
        x = Math.min(Math.max(x, W / 2 - limits[2] * scale), W / 2 - limits[0] * scale);
        y = Math.min(Math.max(y, H / 2 - limits[3] * scale), H / 2 - limits[1] * scale);
        // Al alejar más allá del mundo entero, el globo se va centrando
        const kFit = fit(limits, 0).k;
        if (scale < kFit) {
          const t = Math.min(1, (kFit - scale) / (kFit - kMin()));
          x += (W / 2 - (limits[0] + limits[2]) / 2 * scale - x) * t;
          y += (H / 2 - (limits[1] + limits[3]) / 2 * scale - y) * t;
        }
        return { k: scale, tx: x, ty: y };
      };
      const toScreen = ([x, y]) => [x * k + tx, y * k + ty];

      // Cielo estrellado detrás del globo: solo se ve al alejar el mapa más allá de Europa
      function drawSky() {
        if (!sky || !data.ocean) return;
        let seed = 20261220;
        const rand = () => {
          seed = (seed + 0x6D2B79F5) | 0;
          let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const round = (value) => Math.round(value * 10) / 10;
        const dot = (x, y, r) => `M${round(x - r)} ${round(y)}a${r} ${r} 0 1 0 ${round(r * 2)} 0a${r} ${r} 0 1 0 ${round(-r * 2)} 0`;
        // Las constelaciones buscan sitio alrededor del globo tal como queda con el mapa totalmente alejado:
        // fuera del disco, dentro del recuadro, sin tapar los controles ni otra constelación.
        const diskRadius = data.ocean[2] * kMin();
        const disk = { x: W / 2, y: H / 2, r: diskRadius * 1.05 + 8 };
        const pad = 20;
        const controlsBox = [controls.offsetLeft - 8, controls.offsetTop - 8, controls.offsetLeft + controls.offsetWidth + 10, controls.offsetTop + controls.offsetHeight + 10];
        const placed = [];
        const keepOut = [];
        const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
        const outsideDisk = (x, y) => Math.hypot(x - disk.x, y - disk.y) > disk.r;
        const preferred = { ursa: [0.12, 0.18], orion: [0.9, 0.5], cassiopeia: [0.12, 0.85] };
        let constellations = "";
        ["ursa", "orion", "cassiopeia"].forEach((key) => {
          const shape = mapConstellations[key];
          const { points, box } = projectConstellation(key);
          const size = shape.stars.map(([, , mag]) => Math.max(0.9, 2.5 - mag * 0.5));
          const [px, py] = preferred[key];
          let best = null;
          for (let scale = 9; scale >= 3.6 && !best; scale -= 0.4) {
            const bw = (box[2] - box[0]) * scale;
            const bh = (box[3] - box[1]) * scale;
            if (Math.max(bw, bh) < 52) break;
            const stepX = Math.max(8, W / 28);
            const stepY = Math.max(8, H / 28);
            for (let cy = pad + bh / 2; cy <= H - pad - bh / 2; cy += stepY) {
              for (let cx = pad + bw / 2; cx <= W - pad - bw / 2; cx += stepX) {
                const ox = cx - (box[0] + box[2]) / 2 * scale;
                const oy = cy - (box[1] + box[3]) / 2 * scale;
                const at = points.map(([x, y]) => [x * scale + ox, y * scale + oy]);
                if (!at.every(([x, y]) => outsideDisk(x, y))) continue;
                if (!shape.lines.every(([a, b]) => [0.25, 0.5, 0.75].every((t) => outsideDisk(at[a][0] + (at[b][0] - at[a][0]) * t, at[a][1] + (at[b][1] - at[a][1]) * t)))) continue;
                const shapeBox = [cx - bw / 2 - 6, cy - bh / 2 - 6, cx + bw / 2 + 6, cy + bh / 2 + 6];
                const whole = shapeBox;
                if (overlaps(whole, controlsBox) || placed.some((other) => overlaps(whole, other))) continue;
                const distance = Math.hypot(cx / W - px, cy / H - py);
                if (!best || distance < best.distance) best = { distance, at, whole };
              }
            }
          }
          if (!best) return;
          placed.push([best.whole[0] - 14, best.whole[1] - 14, best.whole[2] + 14, best.whole[3] + 14]);
          best.at.forEach(([x, y]) => keepOut.push([x - 5, y - 5, x + 5, y + 5]));
          const { at } = best;
          // Las líneas se detienen antes de cada estrella, como en un atlas celeste
          const lines = shape.lines.map(([a, b]) => {
            const [ax, ay] = at[a];
            const [bx, by] = at[b];
            const len = Math.hypot(bx - ax, by - ay);
            const ga = (size[a] + 2.6) / len;
            const gb = (size[b] + 2.6) / len;
            if (ga + gb >= 1) return "";
            return `M${round(ax + (bx - ax) * ga)} ${round(ay + (by - ay) * ga)}L${round(bx - (bx - ax) * gb)} ${round(by - (by - ay) * gb)}`;
          }).join("");
          const stars = shape.stars.map(([, , mag, tone], i) => {
            const [x, y] = at[i];
            const glow = mag < 2 ? `<circle class="map-sky__glow" cx="${round(x)}" cy="${round(y)}" r="${round(size[i] * 3.2)}"></circle>` : "";
            return `${glow}<circle class="map-sky__star${tone ? ` map-sky__star--${tone}` : ""}" cx="${round(x)}" cy="${round(y)}" r="${round(size[i])}"></circle>`;
          }).join("");
          constellations += `<g class="map-sky__constellation" data-constellation="${key}"><path class="map-sky__lines" d="${lines}"></path>${stars}</g>`;
        });
        const clear = (x, y) => !keepOut.some(([x0, y0, x1, y1]) => x > x0 - 3 && x < x1 + 3 && y > y0 - 3 && y < y1 + 3);
        const field = ["", "", ""];
        const total = Math.min(760, Math.round(W * H / 2300));
        for (let i = 0; i < total; i += 1) {
          const r = 0.35 + 0.95 * Math.pow(rand(), 3);
          const x = rand() * W;
          const y = rand() * H;
          if (clear(x, y)) field[r < 0.55 ? 0 : (r < 0.85 ? 1 : 2)] += dot(x, y, round(r));
        }
        // Una franja más densa de estrellas tenues, como la Vía Láctea
        const [bx0, by0, bx1, by1] = [-W * 0.05, H * 0.95, W * 1.05, H * 0.02];
        const bl = Math.hypot(bx1 - bx0, by1 - by0);
        const [nx, ny] = [-(by1 - by0) / bl, (bx1 - bx0) / bl];
        for (let i = 0; i < total * 0.55; i += 1) {
          const t = rand();
          const spread = (rand() + rand() + rand() - 1.5) * Math.min(W, H) * 0.11;
          const x = bx0 + (bx1 - bx0) * t + nx * spread;
          const y = by0 + (by1 - by0) * t + ny * spread;
          if (x < 0 || y < 0 || x > W || y > H || !clear(x, y)) continue;
          field[0] += dot(x, y, round(0.3 + 0.35 * rand()));
        }
        sky.innerHTML = field.map((d, i) => `<path class="map-sky__field map-sky__field--${i}" d="${d}"></path>`).join("") + constellations;
      }

      // Solo se tocan los atributos data-* cuando cambian: cada cambio obliga a recalcular los estilos de todo el SVG
      const setData = (key, value) => {
        if (svg.dataset[key] !== value) svg.dataset[key] = value;
      };
      function render() {
        world.setAttribute("transform", `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(5)})`);
        const z = k / kCosta();
        setData("level", z < 0.09 ? "europe" : (z < 0.45 ? "region" : "local"));
        // Vista del mundo entero: se ocultan los nombres de ciudades para que no se amontonen
        setData("world", data.views.europe && k < fit(data.views.europe, 20).k * 0.5 ? "on" : "off");
        setData("labels", z >= 0.58 ? "on" : "off");
        if (svg.dataset.level !== "local") tip.hidden = true;
        const [mx, my] = toScreen(data.marker);
        marker.setAttribute("transform", `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);
        placeNodes.forEach((node) => {
          const at = data.places[node.dataset.place];
          if (!at) return;
          const [x, y] = toScreen(at);
          node.setAttribute("transform", node.dataset.place === "sea"
            ? `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(-52)`
            : `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        });
        badgeNodes.forEach((badge) => {
          const [x, y] = toScreen(badge.at);
          badge.node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
          // Si el nombre no cabe en el lado preferido, se coloca al otro lado del círculo
          let anchor = badge.preferred;
          if (anchor === "start" && x + 18 + badge.width > W - 8) anchor = "end";
          else if (anchor === "end" && x - 18 - badge.width < 8) anchor = "start";
          if (anchor !== badge.anchor) {
            badge.anchor = anchor;
            badge.nameNode.setAttribute("x", anchor === "end" ? -18 : 18);
            badge.nameNode.setAttribute("text-anchor", anchor);
          }
        });
      }

      function setView(view) {
        const next = clampView(view);
        k = next.k;
        tx = next.tx;
        ty = next.ty;
        if (fast) commitFast();
        else render();
      }

      // Durante un gesto táctil el mapa se mueve como una imagen ya pintada (transform CSS en la GPU)
      // y solo se vuelve a dibujar de verdad cada poco y al soltar. Es lo que hace fluido el pellizco en el móvil.
      let fast = null;
      let frameRequest = 0;
      let lastCommit = 0;
      function scheduleView(view) {
        const next = clampView(view);
        k = next.k;
        tx = next.tx;
        ty = next.ty;
        if (!frameRequest) frameRequest = requestAnimationFrame(paint);
      }
      function paint(now) {
        frameRequest = 0;
        if (!fast) {
          render();
          return;
        }
        const s = k / fast.k;
        const ox = tx - fast.tx * s;
        const oy = ty - fast.ty * s;
        if (now - lastCommit > 220 && (Math.abs(Math.log(s)) > 0.3 || Math.hypot(ox, oy) > Math.min(W, H) * 0.3)) {
          commitFast(now);
          return;
        }
        svg.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px) scale(${s.toFixed(4)})`;
      }
      function commitFast(now = performance.now()) {
        svg.style.transform = "";
        render();
        fast = { k, tx, ty };
        lastCommit = now;
      }
      function beginFast() {
        if (fast) return;
        svg.style.transformOrigin = "0 0";
        svg.style.willChange = "transform";
        fast = { k, tx, ty };
        lastCommit = performance.now();
      }
      function endFast() {
        if (!fast) return;
        if (frameRequest) cancelAnimationFrame(frameRequest);
        frameRequest = 0;
        fast = null;
        svg.style.transform = "";
        svg.style.willChange = "";
        render();
      }

      function stopAnimation() {
        if (animation) cancelAnimationFrame(animation);
        animation = 0;
      }

      let pendingFit = null;
      function flyToBox(box, pad, options = {}) {
        flyTo(fit(box, pad), options);
        pendingFit = { box, pad, options };
      }

      function flyTo(target, options = {}) {
        stopAnimation();
        pendingFit = null;
        const goal = clampView(target);
        if (reduceMotion || options.instant) {
          setView(goal);
          return;
        }
        const from = [(W / 2 - tx) / k, (H / 2 - ty) / k, W / k];
        const to = [(W / 2 - goal.tx) / goal.k, (H / 2 - goal.ty) / goal.k, W / goal.k];
        const interpolate = interpolateMapView(from, to);
        const duration = Math.min(Math.max(interpolate.duration * (options.speed || 1), 450), options.max || 2200);
        const start = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const step = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const [ux, uy, w] = interpolate(ease(t));
          k = W / w;
          tx = W / 2 - ux * k;
          ty = H / 2 - uy * k;
          render();
          animation = t < 1 ? requestAnimationFrame(step) : 0;
          if (!animation) {
            pendingFit = null;
            setView({ k, tx, ty });
          }
        };
        animation = requestAnimationFrame(step);
      }

      function zoomAround(factor, px = W / 2, py = H / 2, animate = false) {
        const nextK = Math.min(Math.max(k * factor, kMin()), kMax());
        const ratio = nextK / k;
        const target = { k: nextK, tx: px - (px - tx) * ratio, ty: py - (py - ty) * ratio };
        if (animate) flyTo(target, { max: 500, speed: 0.6 });
        else setView(target);
      }

      let hintTimer = 0;
      function showHint(text) {
        hint.textContent = text;
        hint.classList.add("is-visible");
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => hint.classList.remove("is-visible"), 1600);
      }

      const isExpanded = () => section.classList.contains("is-map-expanded");
      function syncExpandButton(expanded) {
        const expandButton = controls.querySelector('[data-map-action="expand"]');
        const label = expanded ? ui.collapse : ui.expand;
        expandButton.setAttribute("aria-label", label);
        expandButton.setAttribute("title", label);
        expandButton.setAttribute("aria-pressed", String(expanded));
        expandButton.innerHTML = mapIcons[expanded ? "collapse" : "expand"];
      }
      function toggleExpand() {
        const expanded = !isExpanded();
        section.classList.toggle("is-map-expanded", expanded);
        syncExpandButton(expanded);
        active = expanded;
      }
      syncExpandButton(isExpanded());

      controls.addEventListener("click", (event) => {
        const action = event.target.closest("[data-map-action]")?.dataset.mapAction;
        if (!action) return;
        userMoved = true;
        if (action === "in") zoomAround(2, W / 2, H / 2, true);
        if (action === "out") zoomAround(0.5, W / 2, H / 2, true);
        if (action === "europe") flyToBox(data.views.europe, 20, { max: 1800 });
        if (action === "costa") flyToBox(data.views.costa, 10, { max: 1800 });
        if (action === "expand") toggleExpand();
      });
      marker.addEventListener("click", () => {
        userMoved = true;
        flyToBox(data.views.costa, 10, { max: 1800 });
      });

      // Rueda: zoom con Ctrl/⌘, o directamente si el mapa ya está en uso o ampliado
      const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
      viewport.addEventListener("wheel", (event) => {
        if (!(event.ctrlKey || event.metaKey || active)) {
          showHint(isMac ? ui.hintWheelMac : ui.hintWheel);
          return;
        }
        event.preventDefault();
        stopAnimation();
        userMoved = true;
        const box = viewport.getBoundingClientRect();
        const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
        zoomAround(Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0022)), event.clientX - box.left, event.clientY - box.top);
      }, { passive: false });

      // Arrastrar (ratón) y pellizcar (dos dedos)
      const pointers = new Map();
      let drag = null;
      let pinch = null;
      let suppressClick = false;
      let touchHintShown = false;
      const point = (event) => {
        const box = viewport.getBoundingClientRect();
        return { x: event.clientX - box.left, y: event.clientY - box.top };
      };
      viewport.addEventListener("pointerdown", (event) => {
        if (event.target.closest(".coast-map__controls")) return;
        stopAnimation();
        // Los dedos se gestionan con eventos táctiles (más abajo); aquí solo se vigila el gesto de un dedo para el aviso
        if (event.pointerType === "touch") {
          const p = point(event);
          if (!touchPinch && !drag) drag = { x: p.x, y: p.y, tx, ty, moved: 0, id: event.pointerId, type: "touch" };
          return;
        }
        pointers.set(event.pointerId, { ...point(event), type: event.pointerType });
        if (event.pointerType !== "touch") active = true;
        if (pointers.size === 1) {
          const p = point(event);
          drag = { x: p.x, y: p.y, tx, ty, moved: 0, id: event.pointerId, type: event.pointerType };
          suppressClick = false;
        } else if (pointers.size === 2) {
          const [a, b] = Array.from(pointers.values());
          pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, k, tx, ty };
          drag = null;
          Array.from(pointers.keys()).forEach((id) => {
            try { viewport.setPointerCapture(id); } catch (error) { /* puntero ya liberado */ }
          });
        }
      });
      viewport.addEventListener("pointermove", (event) => {
        if (pointers.has(event.pointerId)) pointers.set(event.pointerId, { ...point(event), type: event.pointerType });
        if (pinch && pointers.size >= 2) {
          const [a, b] = Array.from(pointers.values());
          const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          const cx = (a.x + b.x) / 2;
          const cy = (a.y + b.y) / 2;
          const nextK = Math.min(Math.max(pinch.k * dist / pinch.dist, kMin()), kMax());
          const ratio = nextK / pinch.k;
          scheduleView({ k: nextK, tx: cx - (pinch.cx - pinch.tx) * ratio, ty: cy - (pinch.cy - pinch.ty) * ratio });
          suppressClick = true;
          userMoved = true;
          event.preventDefault();
          return;
        }
        if (!drag || drag.id !== event.pointerId) return;
        const p = point(event);
        const dx = p.x - drag.x;
        const dy = p.y - drag.y;
        if (drag.type === "touch") {
          if (!touchPinch && !touchHintShown && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) {
            touchHintShown = true;
            showHint(ui.hintTouch);
          }
          return;
        }
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        if (!drag.moved) {
          try { viewport.setPointerCapture(event.pointerId); } catch (error) { /* sin captura */ }
          viewport.classList.add("is-dragging");
        }
        drag.moved = Math.hypot(dx, dy);
        suppressClick = true;
        userMoved = true;
        tip.hidden = true;
        scheduleView({ k, tx: drag.tx + dx, ty: drag.ty + dy });
      });
      const release = (event) => {
        pointers.delete(event.pointerId);
        if (pointers.size < 2) pinch = null;
        if (drag && drag.id === event.pointerId) drag = null;
        viewport.classList.remove("is-dragging");
      };
      viewport.addEventListener("pointerup", release);
      viewport.addEventListener("pointercancel", release);

      // Dos dedos: zoom y desplazamiento del mapa. Con eventos táctiles el gesto sigue aunque el navegador
      // haya empezado a mover la página con el primer dedo (con eventos de puntero se cancelaba).
      // Un dedo solo sigue desplazando la página, como en Google Maps.
      let touchPinch = null;
      const touchAt = (touch) => {
        const box = viewport.getBoundingClientRect();
        return { x: touch.clientX - box.left, y: touch.clientY - box.top };
      };
      const twoFingers = (touches) => {
        const a = touchAt(touches[0]);
        const b = touchAt(touches[1]);
        return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      };
      viewport.addEventListener("touchstart", (event) => {
        if (event.touches.length < 2 || event.target.closest(".coast-map__controls")) return;
        if (event.cancelable) event.preventDefault();
        stopAnimation();
        drag = null;
        pinch = null;
        tip.hidden = true;
        touchPinch = { ...twoFingers(event.touches), k, tx, ty };
        beginFast();
      }, { passive: false });
      viewport.addEventListener("touchmove", (event) => {
        if (!touchPinch || event.touches.length < 2) return;
        if (event.cancelable) event.preventDefault();
        const now = twoFingers(event.touches);
        const nextK = Math.min(Math.max(touchPinch.k * now.dist / touchPinch.dist, kMin()), kMax());
        const ratio = nextK / touchPinch.k;
        scheduleView({ k: nextK, tx: now.cx - (touchPinch.cx - touchPinch.tx) * ratio, ty: now.cy - (touchPinch.cy - touchPinch.ty) * ratio });
        suppressClick = true;
        userMoved = true;
      }, { passive: false });
      const endTouches = (event) => {
        if (event.touches.length === 0) drag = null;
        if (!touchPinch || event.touches.length >= 2) return;
        touchPinch = null;
        endFast();
      };
      viewport.addEventListener("touchend", endTouches);
      viewport.addEventListener("touchcancel", endTouches);
      viewport.addEventListener("click", (event) => {
        if (suppressClick) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick = false;
        }
      }, true);
      viewport.addEventListener("dblclick", (event) => {
        if (event.target.closest(".coast-map__controls")) return;
        event.preventDefault();
        userMoved = true;
        const p = point(event);
        zoomAround(event.shiftKey ? 0.5 : 2, p.x, p.y, true);
      });
      viewport.addEventListener("pointerleave", () => {
        tip.hidden = true;
        if (!isExpanded()) active = false;
      });

      // Teclado
      viewport.addEventListener("keydown", (event) => {
        if (event.target !== viewport) return;
        const panStep = 80;
        const actions = {
          "+": () => zoomAround(2, W / 2, H / 2, true),
          "=": () => zoomAround(2, W / 2, H / 2, true),
          "-": () => zoomAround(0.5, W / 2, H / 2, true),
          "_": () => zoomAround(0.5, W / 2, H / 2, true),
          ArrowLeft: () => setView({ k, tx: tx + panStep, ty }),
          ArrowRight: () => setView({ k, tx: tx - panStep, ty }),
          ArrowUp: () => setView({ k, tx, ty: ty + panStep }),
          ArrowDown: () => setView({ k, tx, ty: ty - panStep }),
          "0": () => flyTo(fit(data.views.costa, 10)),
          Home: () => flyTo(fit(data.views.costa, 10))
        };
        const action = actions[event.key];
        if (!action) return;
        event.preventDefault();
        userMoved = true;
        stopAnimation();
        action();
      });

      // Nombre del municipio al pasar el cursor (vista cercana)
      svg.addEventListener("pointermove", (event) => {
        if (drag?.moved || pinch) return;
        const shape = event.target.closest("[data-code]");
        if (!shape || svg.dataset.level !== "local") {
          tip.hidden = true;
          return;
        }
        const p = point(event);
        const count = counts.get(shape.dataset.code) || 0;
        tip.textContent = shape.dataset.name + (count ? ` · ${countLabel(count)}` : "");
        tip.style.left = `${p.x}px`;
        tip.style.top = `${p.y}px`;
        tip.hidden = false;
      });

      // Al pulsar un municipio: el mapa se acerca a él, la página se funde y se abre el catálogo filtrado
      let travelling = false;
      function travelTo(code, href) {
        const shape = svg.querySelector(`[data-code="${code}"]`);
        const box = viewport.getBoundingClientRect();
        const mapVisible = box.bottom > 80 && box.top < window.innerHeight - 80;
        if (travelling) return;
        travelling = true;
        try { sessionStorage.setItem("lch_from_map", "1"); } catch (error) { /* sin sessionStorage */ }
        if (reduceMotion || !shape || !mapVisible) {
          window.location.href = href;
          return;
        }
        userMoved = true;
        shape.classList.add("is-hover");
        const b = shape.getBBox();
        const pad = Math.max(40, Math.min(W, H) * 0.24);
        flyTo(fit([b.x, b.y, b.x + b.width, b.y + b.height], pad), { max: 850, speed: 0.75 });
        setTimeout(() => document.documentElement.classList.add("is-leaving"), 620);
        setTimeout(() => { window.location.href = href; }, 900);
      }
      const wantsNewTab = (event) => event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1;
      svg.addEventListener("click", (event) => {
        if (event.defaultPrevented || wantsNewTab(event)) return;
        const link = event.target.closest(".map-munis a");
        const shape = link?.querySelector("[data-code]");
        if (!link || !shape) return;
        event.preventDefault();
        travelTo(shape.dataset.code, link.getAttribute("href"));
      });
      window.addEventListener("pageshow", () => { travelling = false; });

      // Lista ↔ mapa
      section.querySelectorAll("[data-map-code]").forEach((item) => {
        item.addEventListener("click", (event) => {
          if (wantsNewTab(event)) return;
          event.preventDefault();
          travelTo(item.dataset.mapCode, item.href);
        });
        const shape = svg.querySelector(`[data-code="${item.dataset.mapCode}"]`);
        if (!shape) return;
        item.addEventListener("mouseenter", () => shape.classList.add("is-hover"));
        item.addEventListener("mouseleave", () => shape.classList.remove("is-hover"));
        item.addEventListener("focus", () => shape.classList.add("is-hover"));
        item.addEventListener("blur", () => shape.classList.remove("is-hover"));
      });

      // Tamaño: al ampliar o cambiar la ventana se conserva el punto central
      const resize = () => {
        const nextW = viewport.clientWidth;
        const nextH = viewport.clientHeight;
        if (!nextW || !nextH || (nextW === W && nextH === H)) return;
        const resume = animation ? pendingFit : null;
        stopAnimation();
        const cx = (W / 2 - tx) / k;
        const cy = (H / 2 - ty) / k;
        W = nextW;
        H = nextH;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        drawSky();
        setView({ k, tx: W / 2 - cx * k, ty: H / 2 - cy * k });
        if (resume) flyToBox(resume.box, resume.pad, resume.options);
      };
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      drawSky();
      if ("ResizeObserver" in window) new ResizeObserver(resize).observe(viewport);
      else window.addEventListener("resize", resize);

      // Vista inicial: Europa y, cuando el mapa se ve, vuelo hasta la Costa Brava
      const costaView = fit(data.views.costa, 10);
      if (reduceMotion) {
        setView(costaView);
        return;
      }
      setView(fit(data.views.europe, 20));
      const flyIn = () => {
        if (!userMoved) flyToBox(data.views.costa, 10, { max: 2600, speed: 1.2 });
      };
      if ("IntersectionObserver" in window) {
        const seen = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.intersectionRatio >= 0.45)) {
            seen.disconnect();
            setTimeout(flyIn, 350);
          }
        }, { threshold: [0.45] });
        seen.observe(viewport);
      } else {
        setView(costaView);
      }
    }
  }


  // ---- Catálogo filtrado (desde el mapa o un enlace con ?q=): abrir ya en los resultados
  function scrollCatalogToResults() {
    const panel = document.querySelector("[data-catalog-filters]");
    if (!panel) return;
    const header = document.querySelector("header.site-header");
    const top = panel.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0) - 18;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    const root = document.documentElement;
    if (root.classList.contains("arrive-soft-pending")) {
      root.classList.remove("arrive-soft-pending");
      root.classList.add("arrive-soft");
    }
  }

  function earlyCatalogArrival() {
    if (page !== "catalog" || !new URLSearchParams(window.location.search).get("q")) return;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    try {
      if (sessionStorage.getItem("lch_from_map")) {
        sessionStorage.removeItem("lch_from_map");
        document.documentElement.classList.add("arrive-soft-pending");
      }
    } catch (error) { /* sin sessionStorage */ }
    scrollCatalogToResults();
  }

  window.addEventListener("pageshow", () => document.documentElement.classList.remove("is-leaving"));

  // ---- Movimiento al desplazarse ---------------------------------------------
  // Los bloques aparecen al entrar en pantalla: desde abajo al bajar y desde arriba
  // al subir. Lo que ya se ve al cargar no se oculta, y nada se toca en el HTML
  // estático (Google y quien no tenga JavaScript ven todo el contenido).
  const REVEAL_GROUPS = [
    { selector: ".home-theme-block .section-heading-home" },
    { selector: ".services-grid-home > .service-card-home", stagger: 110 },
    { selector: ".coverflow-property-slider" },
    { selector: ".coast-map__side" },
    { selector: ".coast-map__frame", delay: 120 },
    { selector: ".process-timeline-home > .process-step-home", stagger: 110 },
    { selector: ".agent-card-home" },
    { selector: ".valuation-panel-home__text" },
    { selector: ".valuation-report", delay: 140 },
    { selector: ".valuation-report__list > li", stagger: 70, delay: 260, nested: true },
    { selector: ".catalog-filters" },
    { selector: ".catalog-grid > .catalog-card", stagger: 90, perRow: 3 },
    { selector: ".articles-grid > *", stagger: 90, perRow: 3 },
    { selector: "[data-article-content] > *" },
    { selector: ".property-content-section" },
    { selector: ".property-details-panel" },
    { selector: ".service-detail-grid > *", stagger: 90 },
    { selector: ".contact-direct__channels > *", stagger: 80 },
    { selector: ".agent-profile-v2 > *", stagger: 90 },
    { selector: ".article-body-wrap > section" },
    { selector: ".footer-home-v2__grid > *", stagger: 90 }
  ];

  // Portada en escritorio: imán suave por secciones. Cuando el desplazamiento se detiene cerca del
  // inicio de la siguiente sección (en la dirección en que se iba), la página se coloca en ella.
  // No captura la rueda ni frena: nunca devuelve la página hacia atrás y solo actúa al parar.
  function initHomeSectionSettle() {
    if (window.__LCH_PRERENDER__ || page !== "home") return;
    const desktop = window.matchMedia("(min-width: 1024px) and (min-height: 700px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sections = Array.from(document.querySelectorAll("main .hero-home-v2, main .home-theme-block"));
    if (sections.length < 2) return;
    const header = document.querySelector(".site-header");
    let lastY = window.scrollY;
    let direction = 0;
    let settling = false;
    let pressed = false;
    let timer = 0;
    const settle = () => {
      if (!desktop.matches || settling || pressed || !direction) return;
      const y = window.scrollY;
      const offset = header ? header.offsetHeight : 0;
      const range = Math.min(240, window.innerHeight * 0.22);
      let target = null;
      sections.forEach((section) => {
        const top = Math.round(section.getBoundingClientRect().top + y - (section.classList.contains("hero-home-v2") ? 0 : offset));
        const distance = top - y;
        if (direction > 0 && distance > 2 && distance <= range) target = target === null ? top : Math.min(target, top);
        if (direction < 0 && distance < -2 && distance >= -range) target = target === null ? top : Math.max(target, top);
      });
      if (target === null) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (target > max) return;
      settling = true;
      window.scrollTo({ top: target, behavior: reduce.matches ? "auto" : "smooth" });
      setTimeout(() => {
        settling = false;
        lastY = window.scrollY;
        direction = 0;
      }, reduce.matches ? 50 : 700);
    };
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (!settling && Math.abs(y - lastY) > 1) direction = y > lastY ? 1 : -1;
      lastY = y;
      clearTimeout(timer);
      timer = setTimeout(settle, "onscrollend" in window ? 400 : 160);
    }, { passive: true });
    if ("onscrollend" in window) {
      window.addEventListener("scrollend", () => {
        clearTimeout(timer);
        settle();
      });
    }
    // Arrastrando la barra de desplazamiento no se ajusta nada
    window.addEventListener("pointerdown", () => { pressed = true; }, { passive: true });
    window.addEventListener("pointerup", () => { pressed = false; }, { passive: true });
  }

  function initScrollMotion() {
    if (window.__LCH_PRERENDER__ || !("IntersectionObserver" in window)) return;
    // Con "reducir movimiento" (p. ej. Windows con los efectos de animación apagados)
    // se mantiene un fundido corto, sin desplazamientos ni parallax
    const softMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    const seen = new Set();
    const items = [];
    const insideItem = (element) => {
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (seen.has(parent)) return true;
      }
      return false;
    };
    REVEAL_GROUPS.forEach((group) => {
      document.querySelectorAll(group.selector).forEach((element, index) => {
        if (seen.has(element) || !element.offsetParent || (!group.nested && insideItem(element))) return;
        seen.add(element);
        const position = group.perRow ? index % group.perRow : index;
        element.style.setProperty("--reveal-delay", `${(group.delay || 0) + (group.stagger ? Math.min(position, 6) * group.stagger : 0)}ms`);
        items.push(element);
      });
    });
    if (!items.length) return;

    // Lo que ya está en pantalla se queda visible, sin animación
    const viewportHeight = window.innerHeight;
    items.forEach((element) => {
      const box = element.getBoundingClientRect();
      element.dataset.reveal = box.top < viewportHeight * 0.92 && box.bottom > 0 ? "shown" : "hidden";
    });
    root.classList.add("motion-ready");
    if (softMotion) root.classList.add("motion-soft");

    let lastY = window.scrollY;
    let direction = "down";
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 2) direction = y > lastY ? "down" : "up";
      lastY = y;
    }, { passive: true });

    // Aparece al entrar en la zona visible (un poco antes del borde inferior)
    const showObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const element = entry.target;
        if (entry.isIntersecting && element.dataset.reveal !== "shown") {
          element.dataset.revealFrom = direction === "up" ? "above" : "below";
          element.dataset.reveal = "shown";
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    // Cuando sale del todo de la pantalla, se prepara para volver a aparecer
    const hideObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) return;
        entry.target.dataset.revealFrom = entry.boundingClientRect.top > 0 ? "below" : "above";
        entry.target.dataset.reveal = "hidden";
      });
    }, { threshold: 0 });
    items.forEach((element) => {
      showObserver.observe(element);
      hideObserver.observe(element);
    });

    // Fondos decorativos con un ligero desfase (parallax)
    if (softMotion) return;
    const layers = Array.from(document.querySelectorAll("[data-parallax]"));
    if (!layers.length) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      layers.forEach((layer) => {
        const box = layer.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        const progress = (box.top + box.height / 2 - vh / 2) / (vh + box.height);
        const strength = Number(layer.dataset.parallax) || 60;
        layer.style.setProperty("--parallax", `${(progress * strength).toFixed(1)}px`);
      });
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  async function init() {
    try {
      const onlineProperties = fetchBackendProperties();
      let localProperties;
      [site, homeData, localProperties, imageManifest] = await Promise.all([
        loadJson("site.json"),
        loadJson("home.json"),
        loadJson("properties.json"),
        loadOptionalJson("images.json").then((manifest) => manifest || {})
      ]);
      propertiesData = await loadBackendProperties(localProperties, onlineProperties);
      currentLanguage = detectLanguage();
      if (redirectLegacyPropertyPage()) return;
      currentText = pickTranslation(homeData.translations, currentLanguage);

      updateLanguageState();
      setSeo(currentText.seo.title, currentText.seo.description);
      setGlobalStructuredData();
      updateRoutes();
      renderDoubtsMenu();
      renderLanguageMenu();
      applyStaticTranslations();
      renderFooter();
      initMenuToggle();
      initAnalyticsEvents();

      if (page === "home") {
        renderStats();
        renderServices();
        renderHeroPropertyCard();
        renderFeaturedCoverflow();
        renderProcess();
        renderHomeValuation();
        await renderHomeAgentSection();
        await enhanceLanguageStat();
        initCoverflow();
        initHomeSectionSettle();
      }

      if (page === "catalog") renderCatalog();
      await renderPropertyPage();
      await renderContactPage();
      await renderCookiePolicyPage();
      await renderPrivacyPolicyPage();
      await renderAgentPage();
      await renderServicePage();
      await renderLocalLandingPage();
      await renderArticleListPage();
      await renderArticlePage();
      await renderIdeaPoolPage();
      await renderLegalNoticePage();
      if (page === "home") await renderHomeMap();
      preloadHeroImage();

      initCookies();
      document.body.classList.add("is-ready");
      document.documentElement.dataset.rendered = "true";
      const restoreScroll = sessionStorage.getItem(SCROLL_RESTORE_KEY);
      if (restoreScroll !== null) {
        sessionStorage.removeItem(SCROLL_RESTORE_KEY);
        requestAnimationFrame(() => window.scrollTo({ top: Number(restoreScroll) || 0, behavior: "auto" }));
      }
      requestAnimationFrame(() => requestAnimationFrame(initScrollMotion));
    } catch (error) {
      console.error(error);
      document.body.classList.add("is-ready");
      document.documentElement.dataset.rendered = "error";
    }
  }

  earlyCatalogArrival();
  init();
})();
