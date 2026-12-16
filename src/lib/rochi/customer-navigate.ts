/**
 * Rochi (customer side) — map natural-language section names to customer routes.
 * Pure + client-safe. Only customer UI routes; never /admin. Stock tabs are
 * gated by the customer's enabled modules.
 */

import { foldSearchText } from "@/lib/search-fold";
import type { CustomerModuleSession } from "@/types/auth";

export const ROCHI_CUSTOMER_SECTIONS = [
  "inicio",
  "cotizar",
  "remitos",
  "stock",
  "desperdicios",
  "consumibles",
  "activos",
  "cuenta",
] as const;

export type RochiCustomerSection = (typeof ROCHI_CUSTOMER_SECTIONS)[number];

const STOCK_TAB_MODULE: Record<
  "desperdicios" | "consumibles" | "activos",
  CustomerModuleSession
> = {
  desperdicios: "DESPERDICIOS",
  consumibles: "CONSUMABLES",
  activos: "ACTIVOS",
};

const ALIASES: Record<string, RochiCustomerSection> = {
  inicio: "inicio",
  home: "inicio",
  principal: "inicio",
  cotizar: "cotizar",
  cotizacion: "cotizar",
  "nueva cotizacion": "cotizar",
  pedido: "cotizar",
  "hacer pedido": "cotizar",
  "nuevo pedido": "cotizar",
  remitos: "remitos",
  "mis remitos": "remitos",
  cotizaciones: "remitos",
  "mis cotizaciones": "remitos",
  "mis pedidos": "remitos",
  pedidos: "remitos",
  historial: "remitos",
  stock: "stock",
  desperdicios: "desperdicios",
  mermas: "desperdicios",
  consumibles: "consumibles",
  insumos: "consumibles",
  activos: "activos",
  "activos del local": "activos",
  cuenta: "cuenta",
  "mi cuenta": "cuenta",
  configuracion: "cuenta",
  config: "cuenta",
  ajustes: "cuenta",
  contrasena: "cuenta",
  "contraseña": "cuenta",
  "cambiar contrasena": "cuenta",
  "cambiar contraseña": "cuenta",
  password: "cuenta",
  huella: "cuenta",
  passkey: "cuenta",
};

export function resolveRochiCustomerSection(
  raw: string,
): RochiCustomerSection | null {
  const key = foldSearchText(raw.trim()).replace(/[-_/]+/g, " ").trim();
  if (!key) return null;
  return ALIASES[key] ?? null;
}

export type RochiCustomerNavigateResult =
  | { href: string; label: string }
  | { error: string };

export function mapRochiCustomerNavigate(
  section: string,
  modules: readonly CustomerModuleSession[],
): RochiCustomerNavigateResult {
  const resolved = resolveRochiCustomerSection(section);
  if (!resolved) {
    return {
      error: `Sección desconocida. Opciones: ${ROCHI_CUSTOMER_SECTIONS.join(", ")}`,
    };
  }

  switch (resolved) {
    case "inicio":
      return { href: "/", label: "Inicio" };
    case "cotizar":
      return { href: "/cotizar", label: "Cotizar" };
    case "remitos":
      return { href: "/remitos", label: "Mis remitos" };
    case "cuenta":
      return { href: "/cuenta/configuracion", label: "Mi cuenta" };
    case "stock": {
      const enabled = (["desperdicios", "consumibles", "activos"] as const).filter(
        (tab) => modules.includes(STOCK_TAB_MODULE[tab]),
      );
      if (enabled.length === 0) {
        return { error: "Tu cuenta no tiene el módulo de stock habilitado" };
      }
      return {
        href: enabled.length === 1 ? `/stock?tab=${enabled[0]}` : "/stock",
        label: "Stock",
      };
    }
    default: {
      if (!modules.includes(STOCK_TAB_MODULE[resolved])) {
        return { error: `Tu cuenta no tiene ${resolved} habilitado` };
      }
      return { href: `/stock?tab=${resolved}`, label: resolved };
    }
  }
}
