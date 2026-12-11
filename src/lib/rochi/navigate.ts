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

export type RochiNavigateResult = {
  section: RochiAdminSection;
  href: string;
  label: string;
  /** Client should open the Nueva cotización draft modal instead of (or after) nav. */
  openNewQuoteModal: boolean;
};

const SECTION_MAP: Record<
  RochiAdminSection,
  Omit<RochiNavigateResult, "section">
> = {
  dashboard: {
    href: "/admin",
    label: "Dashboard",
    openNewQuoteModal: false,
  },
  clientes: {
    href: "/admin/clientes",
    label: "Clientes",
    openNewQuoteModal: false,
  },
  productos: {
    href: "/admin/productos",
    label: "Productos",
    openNewQuoteModal: false,
  },
  "listas-precios": {
    href: "/admin/listas-precios",
    label: "Listas de precios",
    openNewQuoteModal: false,
  },
  cotizaciones: {
    href: "/admin/cotizaciones",
    label: "Cotizaciones",
    openNewQuoteModal: false,
  },
  "nueva-cotizacion": {
    href: "/admin/cotizaciones",
    label: "Nueva cotización",
    openNewQuoteModal: true,
  },
  stock: {
    href: "/admin/stock",
    label: "Stock",
    openNewQuoteModal: false,
  },
  usuarios: {
    href: "/admin/usuarios",
    label: "Usuarios",
    openNewQuoteModal: false,
  },
  configuracion: {
    href: "/admin/configuracion",
    label: "Configuración",
    openNewQuoteModal: false,
  },
  plataforma: {
    href: "/admin/plataforma",
    label: "Pagos de plataforma",
    openNewQuoteModal: false,
  },
  desperdicios: {
    href: "/admin/desperdicios",
    label: "Desperdicios",
    openNewQuoteModal: false,
  },
  consumibles: {
    href: "/admin/consumibles",
    label: "Consumibles",
    openNewQuoteModal: false,
  },
  mermas: {
    href: "/admin/mermas",
    label: "Activos",
    openNewQuoteModal: false,
  },
};

/** Fold free-text aliases into a known section key. */
export function resolveRochiAdminSection(
  raw: string,
): RochiAdminSection | null {
  const t = raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

  if (!t) return null;

  for (const key of ROCHI_ADMIN_SECTIONS) {
    if (key === t) return key;
  }

  const aliases: Array<[RegExp, RochiAdminSection]> = [
    [/^(home|inicio|dash|panel)$/, "dashboard"],
    [/^(cliente|clientes|customers?)$/, "clientes"],
    [/^(producto|productos|catalogo|sku)$/, "productos"],
    [/^(lista|listas|precios|price.?lists?)$/, "listas-precios"],
    [/^(cotizacion|cotizaciones|quotes?|pedidos?)$/, "cotizaciones"],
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

export function mapRochiNavigate(
  sectionOrAlias: string,
): RochiNavigateResult | { error: string } {
  const section = resolveRochiAdminSection(sectionOrAlias);
  if (!section) {
    return {
      error: `Sección desconocida: "${sectionOrAlias}". Opciones: ${ROCHI_ADMIN_SECTIONS.join(", ")}`,
    };
  }
  const mapped = SECTION_MAP[section];
  return { section, ...mapped };
}
