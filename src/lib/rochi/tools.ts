/**
 * Rochi tool set for streamText.
 * - navigateAdmin: client-side (no execute) — UI navigates
 * - search* / queryAppData / prepareQuoteDraft: server execute
 */

import { tool } from "ai";
import { z } from "zod";
import { db } from "@/lib/db";
import { getActiveProductsBase } from "@/lib/products-cache";
import {
  mapRochiNavigate,
  ROCHI_ADMIN_SECTIONS,
  ROCHI_HIGHLIGHT_TARGETS,
} from "@/lib/rochi/navigate";
import {
  prepareRochiQuoteDraft,
} from "@/lib/rochi/prepare-quote-draft";
import {
  rankRochiCustomers,
  rankRochiProducts,
  type RochiSearchCustomer,
  type RochiSearchProduct,
} from "@/lib/rochi/search";
import {
  rochiQueryIntentSchema,
  runRochiQuery,
} from "@/lib/rochi/query-data";
import {
  staffHasPermission,
  type StaffPermission,
} from "@/lib/staff-permissions";

export function createRochiTools(opts: {
  permissions: readonly StaffPermission[];
}) {
  const { permissions } = opts;

  function requirePerm(perm: StaffPermission): string | null {
    if (!staffHasPermission(permissions, perm)) {
      return `No tenés permiso para ${perm}`;
    }
    return null;
  }

  return {
    navigateAdmin: tool({
      description:
        "Navegar a una sección del admin y, opcionalmente, resaltar un control (pulse/shake). Ej: section=configuracion + target=change-password, o section='cambiar contraseña'. El cliente ejecuta la navegación.",
      inputSchema: z.object({
        section: z
          .string()
          .describe(
            `Sección, alias, o deep-target (ej. "cambiar contraseña"). Claves: ${ROCHI_ADMIN_SECTIONS.join(", ")}. Deep: ${ROCHI_HIGHLIGHT_TARGETS.join(", ")}`,
          ),
        target: z
          .string()
          .optional()
          .describe(
            `Control a enfatizar tras navegar. Claves: ${ROCHI_HIGHLIGHT_TARGETS.join(", ")} (aliases: contraseña, email, biometría)`,
          ),
      }),
      // No execute — client handles via onToolCall.
    }),

    searchCustomers: tool({
      description: "Buscar clientes activos por código o nombre.",
      inputSchema: z.object({
        query: z.string().min(1).describe("Código o nombre parcial"),
        take: z.number().int().min(1).max(15).optional(),
      }),
      execute: async ({ query, take }) => {
        const denied = requirePerm("customers");
        if (denied) return { error: denied };
        const rows = await db.customer.findMany({
          where: { active: true },
          orderBy: { code: "asc" },
          take: 300,
          select: {
            id: true,
            code: true,
            name: true,
            nameNote: true,
            active: true,
            priceList: { select: { name: true } },
          },
        });
        const mapped: RochiSearchCustomer[] = rows.map((c) => ({
          id: c.id,
          code: c.code,
          name: c.name,
          nameNote: c.nameNote,
          priceListName: c.priceList?.name ?? null,
          active: c.active,
        }));
        return {
          results: rankRochiCustomers(mapped, query, take ?? 8),
        };
      },
    }),

    searchProducts: tool({
      description: "Buscar productos del catálogo por código o nombre.",
      inputSchema: z.object({
        query: z.string().min(1).describe("Código o nombre parcial"),
        take: z.number().int().min(1).max(15).optional(),
      }),
      execute: async ({ query, take }) => {
        const denied = requirePerm("products");
        if (denied) return { error: denied };
        const products = await getActiveProductsBase();
        const mapped: RochiSearchProduct[] = products.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          rubro: p.rubro,
          basePrice: Number(p.basePrice),
          available: true,
        }));
        return {
          results: rankRochiProducts(mapped, query, take ?? 8),
        };
      },
    }),

    prepareQuoteDraft: tool({
      description:
        "Interpretar un pedido en lenguaje natural y proponer un borrador de cotización (ítems + cliente si se puede). NO guarda. El usuario debe confirmar en la UI antes de precargar el formulario. Si no hay cliente, la UI pedirá elegir/crear uno.",
      inputSchema: z.object({
        text: z
          .string()
          .min(1)
          .describe("Mensaje del cliente / pedido en texto libre"),
        customerId: z
          .string()
          .nullable()
          .optional()
          .describe("ID de cliente si ya se conoce; si no, null"),
      }),
      execute: async ({ text, customerId }) => {
        const denied = requirePerm("quotes");
        if (denied) return { error: denied };
        try {
          return await prepareRochiQuoteDraft({
            text,
            customerId: customerId ?? null,
          });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Error al preparar borrador";
          return { error: message };
        }
      },
    }),

    queryAppData: tool({
      description:
        "Consultas de solo lectura sobre cotizaciones/clientes. Intents fijos (quotes_count, customer_last_quote, quote_by_number, quotes_by_status). Nunca SQL.",
      inputSchema: z.object({
        query: rochiQueryIntentSchema,
      }),
      execute: async ({ query }) => {
        const denied = requirePerm("quotes");
        if (denied) return { error: denied };
        try {
          return await runRochiQuery(query);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Error en consulta";
          return { error: message };
        }
      },
    }),

    /** Resolve section mapping server-side when model asks for validation. */
    resolveAdminSection: tool({
      description:
        "Resolver un alias de sección admin a href (opcional; preferí navigateAdmin).",
      inputSchema: z.object({
        section: z.string(),
      }),
      execute: async ({ section }) => mapRochiNavigate(section),
    }),
  };
}

export type RochiTools = ReturnType<typeof createRochiTools>;
