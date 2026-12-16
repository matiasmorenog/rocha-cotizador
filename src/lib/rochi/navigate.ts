/**
 * Admin section → href mapping for Rochi navigate tool.
 * Pure — tested without Next.js.
 */

export const ROCHI_ADMIN_SECTIONS = [
  "dashboard",
  "clientes",
  "productos",
  "listas-precios",
  "cotizaciones",
  "nueva-cotizacion",
  "stock",
  "usuarios",
  "configuracion",
  "plataforma",
  "desperdicios",
  "consumibles",
  "mermas",
] as const;

export type RochiAdminSection = (typeof ROCHI_ADMIN_SECTIONS)[number];

/** DOM targets marked with `data-rochi-target` for temporary emphasize. */
export const ROCHI_HIGHLIGHT_TARGETS = [
  "change-password",
  "change-email",
  "passkeys",
  "new-quote",
  "quote-from-text",
  "customers-search",
  "customers-create",
  "customers-excel",
  "products-search",
  "products-create",
  "products-excel",
  "quotes-filters",
  "quotes-search",
  "stock-filters",
  "price-lists-create",
  "dashboard-kpis",
  "users-create",
  "platform-payment",
] as const;

export type RochiHighlightTarget = (typeof ROCHI_HIGHLIGHT_TARGETS)[number];

export type RochiNavigateResult = {
  section: RochiAdminSection;
  href: string;
  label: string;
  /** Client should open the Nueva cotización draft modal instead of (or after) nav. */
  openNewQuoteModal: boolean;
  /** Optional control to pulse/shake after navigation. */
  highlightTarget: RochiHighlightTarget | null;
};

const SECTION_MAP: Record<
  RochiAdminSection,
  Omit<RochiNavigateResult, "section">
> = {
  dashboard: {
    href: "/admin",
    label: "Dashboard",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  clientes: {
    href: "/admin/clientes",
    label: "Clientes",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  productos: {
    href: "/admin/productos",
    label: "Productos",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  "listas-precios": {
    href: "/admin/listas-precios",
    label: "Listas de precios",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  cotizaciones: {
    href: "/admin/cotizaciones",
    label: "Cotizaciones",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  "nueva-cotizacion": {
    href: "/admin/cotizaciones",
    label: "Nueva cotización",
    openNewQuoteModal: true,
    highlightTarget: "new-quote",
  },
  stock: {
    href: "/admin/stock",
    label: "Stock",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  usuarios: {
    href: "/admin/usuarios",
    label: "Usuarios",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  configuracion: {
    href: "/admin/configuracion",
    label: "Configuración",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  plataforma: {
    href: "/admin/plataforma",
    label: "Pagos de plataforma",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  desperdicios: {
    href: "/admin/stock?tab=desperdicios",
    label: "Desperdicios",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  consumibles: {
    href: "/admin/stock?tab=consumibles",
    label: "Consumibles",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
  mermas: {
    href: "/admin/stock?tab=activos",
    label: "Activos",
    openNewQuoteModal: false,
    highlightTarget: null,
  },
};

type DeepTargetDef = {
  section: RochiAdminSection;
  /** Path+query override when the default section href is not enough. */
  href: string;
  highlightTarget: RochiHighlightTarget;
  label: string;
  openNewQuoteModal?: boolean;
};

/** Deep links that also emphasize a control on the destination page. */
const DEEP_TARGETS: Record<RochiHighlightTarget, DeepTargetDef> = {
  "change-password": {
    section: "configuracion",
    href: "/admin/configuracion?tab=cuenta",
    highlightTarget: "change-password",
    label: "Cambiar contraseña",
  },
  "change-email": {
    section: "configuracion",
    href: "/admin/configuracion?tab=cuenta",
    highlightTarget: "change-email",
    label: "Cambiar email",
  },
  passkeys: {
    section: "configuracion",
    href: "/admin/configuracion?tab=cuenta",
    highlightTarget: "passkeys",
    label: "Acceso biométrico",
  },
  "new-quote": {
    section: "nueva-cotizacion",
    href: "/admin/cotizaciones",
    highlightTarget: "new-quote",
    label: "Nueva cotización",
    openNewQuoteModal: true,
  },
  "quote-from-text": {
    section: "nueva-cotizacion",
    href: "/admin/cotizaciones",
    highlightTarget: "quote-from-text",
    label: "Cotización desde texto",
    openNewQuoteModal: true,
  },
  "customers-search": {
    section: "clientes",
    href: "/admin/clientes",
    highlightTarget: "customers-search",
    label: "Buscar clientes",
  },
  "customers-create": {
    section: "clientes",
    href: "/admin/clientes",
    highlightTarget: "customers-create",
    label: "Nuevo cliente",
  },
  "products-search": {
    section: "productos",
    href: "/admin/productos",
    highlightTarget: "products-search",
    label: "Buscar productos",
  },
  "products-create": {
    section: "productos",
    href: "/admin/productos",
    highlightTarget: "products-create",
    label: "Nuevo producto",
  },
  "customers-excel": {
    section: "clientes",
    href: "/admin/clientes",
    highlightTarget: "customers-excel",
    label: "Excel clientes",
  },
  "products-excel": {
    section: "productos",
    href: "/admin/productos",
    highlightTarget: "products-excel",
    label: "Excel productos",
  },
  "quotes-filters": {
    section: "cotizaciones",
    href: "/admin/cotizaciones",
    highlightTarget: "quotes-filters",
    label: "Filtrar cotizaciones",
  },
  "quotes-search": {
    section: "cotizaciones",
    href: "/admin/cotizaciones",
    highlightTarget: "quotes-search",
    label: "Buscar cotizaciones",
  },
  "stock-filters": {
    section: "stock",
    href: "/admin/stock",
    highlightTarget: "stock-filters",
    label: "Filtros de stock",
  },
  "price-lists-create": {
    section: "listas-precios",
    href: "/admin/listas-precios",
    highlightTarget: "price-lists-create",
    label: "Nueva lista de precios",
  },
  "dashboard-kpis": {
    section: "dashboard",
    href: "/admin",
    highlightTarget: "dashboard-kpis",
    label: "Métricas del dashboard",
  },
  "users-create": {
    section: "usuarios",
    href: "/admin/usuarios",
    highlightTarget: "users-create",
    label: "Nuevo usuario",
  },
  "platform-payment": {
    section: "plataforma",
    href: "/admin/plataforma",
    highlightTarget: "platform-payment",
    label: "Registrar pago",
  },
};

function normalizeAlias(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

/** Fold free-text aliases into a known section key. */
export function resolveRochiAdminSection(
  raw: string,
): RochiAdminSection | null {
  const t = normalizeAlias(raw);
  if (!t) return null;

  for (const key of ROCHI_ADMIN_SECTIONS) {
    if (key === t) return key;
  }

  const aliases: Array<[RegExp, RochiAdminSection]> = [
    [/^(home|inicio|dash|panel)$/, "dashboard"],
    [/^(cliente|clientes|customers?)$/, "clientes"],
    [/^(producto|productos|catalogo|sku)$/, "productos"],
    [/^(lista|listas|precios|price.?lists?)$/, "listas-precios"],
    [/^(cotizacion|cotizaciones|quotes?|pedidos?|remitos?)$/, "cotizaciones"],
    [
      /^(nueva.?cotizacion|nuevo.?pedido|crear.?cotizacion|new.?quote)$/,
      "nueva-cotizacion",
    ],
    [/^(stock|inventario|conteos?)$/, "stock"],
    [/^(usuario|usuarios|users?|admins?)$/, "usuarios"],
    [/^(config|configuracion|ajustes|settings?|cuenta)$/, "configuracion"],
    [/^(plataforma|pagos?|abono|billing)$/, "plataforma"],
    [/^(desperdicio|desperdicios)$/, "desperdicios"],
    [/^(consumible|consumibles)$/, "consumibles"],
    [/^(merma|mermas|activos)$/, "mermas"],
  ];

  for (const [re, section] of aliases) {
    if (re.test(t)) return section;
  }
  return null;
}

/** Resolve a highlight/deep-target alias (password form, email, passkeys…). */
export function resolveRochiHighlightTarget(
  raw: string,
): RochiHighlightTarget | null {
  const t = normalizeAlias(raw);
  if (!t) return null;

  for (const key of ROCHI_HIGHLIGHT_TARGETS) {
    if (key === t) return key;
  }

  const aliases: Array<[RegExp, RochiHighlightTarget]> = [
    [
      /^(change.?password|cambiar.?contrasena|contrasena|password|pin)$/,
      "change-password",
    ],
    [/^(change.?email|cambiar.?email|email|correo)$/, "change-email"],
    [
      /^(passkeys?|biometr(ia|ico)|huella|face.?id|acceso.?biometrico)$/,
      "passkeys",
    ],
    [
      /^(new.?quote|nueva.?cotizacion|abrir.?cotizacion|boton.?nueva.?cotizacion)$/,
      "new-quote",
    ],
    [
      /^(quote.?from.?text|pegar.?mensaje|texto.?a.?cotizacion|cotizacion.?desde.?texto|mensaje.?cliente)$/,
      "quote-from-text",
    ],
    [
      /^(customers?.?search|buscar.?clientes?|buscador.?clientes?)$/,
      "customers-search",
    ],
    [
      /^(customers?.?create|nuevo.?cliente|alta.?cliente|crear.?cliente)$/,
      "customers-create",
    ],
    [
      /^(products?.?search|buscar.?productos?|buscador.?productos?)$/,
      "products-search",
    ],
    [
      /^(products?.?create|nuevo.?producto|alta.?producto|crear.?producto)$/,
      "products-create",
    ],
    [
      /^(customers?.?excel|excel.?clientes?|importar.?clientes?|exportar.?clientes?)$/,
      "customers-excel",
    ],
    [
      /^(products?.?excel|excel.?productos?|importar.?productos?|exportar.?productos?)$/,
      "products-excel",
    ],
    [
      /^(quotes?.?filters?|filtrar.?cotizaciones?|filtro.?cotizaciones?|periodo.?cotizaciones?)$/,
      "quotes-filters",
    ],
    [
      /^(quotes?.?search|buscar.?cotizaciones?|buscador.?cotizaciones?|buscar.?remitos?)$/,
      "quotes-search",
    ],
    [
      /^(stock.?filters?|filtros?.?stock|filtrar.?stock|filtro.?inventario)$/,
      "stock-filters",
    ],
    [
      /^(price.?lists?.?create|nueva.?lista|crear.?lista|alta.?lista)$/,
      "price-lists-create",
    ],
    [
      /^(dashboard.?kpis?|metricas?|kpis?|metricas?.?dashboard)$/,
      "dashboard-kpis",
    ],
    [
      /^(users?.?create|nuevo.?usuario|alta.?usuario|crear.?usuario)$/,
      "users-create",
    ],
    [
      /^(platform.?payment|registrar.?pago|nuevo.?pago|cargar.?pago)$/,
      "platform-payment",
    ],
  ];

  for (const [re, target] of aliases) {
    if (re.test(t)) return target;
  }
  return null;
}

/**
 * Map section (and optional deep target) to href + highlight.
 * If `sectionOrAlias` itself is a deep-target alias (e.g. "cambiar contraseña"),
 * that wins even without an explicit `target`.
 */
export function mapRochiNavigate(
  sectionOrAlias: string,
  targetOrAlias?: string | null,
): RochiNavigateResult | { error: string } {
  const fromSectionAsTarget = resolveRochiHighlightTarget(sectionOrAlias);
  const explicitTarget = targetOrAlias
    ? resolveRochiHighlightTarget(targetOrAlias)
    : null;
  const deep = explicitTarget
    ? DEEP_TARGETS[explicitTarget]
    : fromSectionAsTarget
      ? DEEP_TARGETS[fromSectionAsTarget]
      : null;

  if (deep) {
    return {
      section: deep.section,
      href: deep.href,
      label: deep.label,
      openNewQuoteModal: deep.openNewQuoteModal ?? false,
      highlightTarget: deep.highlightTarget,
    };
  }

  const section = resolveRochiAdminSection(sectionOrAlias);
  if (!section) {
    return {
      error: `Sección desconocida: "${sectionOrAlias}". Opciones: ${ROCHI_ADMIN_SECTIONS.join(", ")}. Targets: ${ROCHI_HIGHLIGHT_TARGETS.join(", ")}`,
    };
  }

  if (targetOrAlias && !explicitTarget) {
    return {
      error: `Target desconocido: "${targetOrAlias}". Opciones: ${ROCHI_HIGHLIGHT_TARGETS.join(", ")}`,
    };
  }

  const mapped = SECTION_MAP[section];
  return { section, ...mapped };
}
