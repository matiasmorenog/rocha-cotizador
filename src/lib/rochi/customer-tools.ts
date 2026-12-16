/**
 * Rochi tool set for the customer side.
 * The customer context is bound by the route from the session — no tool
 * accepts a customerId, price list or any other scope from the model.
 */

import { tool } from "ai";
import { z } from "zod";
import { ROCHI_CUSTOMER_SECTIONS } from "@/lib/rochi/customer-navigate";
import {
  getRochiCustomerRemitos,
  prepareRochiCustomerQuoteDraft,
  searchRochiCustomerProducts,
  type RochiCustomerContext,
} from "@/lib/rochi/customer-scope";

export function createRochiCustomerTools(ctx: RochiCustomerContext) {
  return {
    navigateCustomer: tool({
      description:
        "Llevar al cliente a una sección de SU cuenta. El cliente ejecuta la navegación.",
      inputSchema: z.object({
        section: z
          .string()
          .describe(`Sección o alias. Claves: ${ROCHI_CUSTOMER_SECTIONS.join(", ")}`),
      }),
      // No execute — client handles via onToolCall (customer routes only).
    }),

    searchProducts: tool({
      description:
        "Buscar productos del catálogo del cliente por código o nombre. Devuelve SU precio (su lista asignada).",
      inputSchema: z.object({
        query: z.string().min(1).describe("Código o nombre parcial"),
        take: z.number().int().min(1).max(15).optional(),
      }),
      execute: async ({ query, take }) => ({
        results: await searchRochiCustomerProducts(ctx, query, take ?? 8),
      }),
    }),

    prepareQuoteDraft: tool({
      description:
        "Interpretar un pedido (texto o transcripto fiel de foto) y proponer un borrador de cotización para el cliente logueado. NO guarda: el cliente confirma y revisa en Cotizar.",
      inputSchema: z.object({
        text: z
          .string()
          .min(1)
          .describe("Pedido en texto libre o transcripto fiel de la foto"),
      }),
      execute: async ({ text }) => {
        try {
          return await prepareRochiCustomerQuoteDraft(ctx, text);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Error al preparar borrador";
          return { error: message };
        }
      },
    }),

    myRemitos: tool({
      description:
        "Remitos/cotizaciones del propio cliente (más recientes primero). Opcional: buscar por número.",
      inputSchema: z.object({
        number: z.string().nullable().optional().describe("Número de remito"),
        take: z.number().int().min(1).max(10).optional(),
      }),
      execute: async ({ number, take }) => ({
        remitos: await getRochiCustomerRemitos(ctx, { number, take }),
      }),
    }),
  };
}

export type RochiCustomerTools = ReturnType<typeof createRochiCustomerTools>;
