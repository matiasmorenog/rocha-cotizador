/**
 * Small local eval set — expected catalog matches for sample customer texts.
 * Run: npm run test:quote-from-text
 */

export type EvalCase = {
  id: string;
  label: string;
  text: string;
  /** Expected product codes that must appear after mapping (subset). */
  expectCodes: string[];
  /** At least this many unmatched allowed (upper bound). */
  maxUnmatched?: number;
  /** Optional customer code expected from extraction mock. */
  expectCustomerCode?: string | null;
};

/** Catalog fixture shared by unit tests + eval runner (no DB). */
export const EVAL_CATALOG = [
  { id: "p-jamon", code: "101", name: "Jamón crudo", basePrice: 12000, allowsUnitOrder: false },
  { id: "p-cocido", code: "102", name: "Jamón cocido", basePrice: 9000, allowsUnitOrder: false },
  { id: "p-tybo", code: "205", name: "Queso tybo", basePrice: 8000, allowsUnitOrder: false },
  { id: "p-danbo", code: "206", name: "Queso danbo", basePrice: 7500, allowsUnitOrder: false },
  { id: "p-pan", code: "301", name: "Pan francés", basePrice: 500, allowsUnitOrder: true },
  { id: "p-facturas", code: "310", name: "Facturas surtidas", basePrice: 4500, allowsUnitOrder: false },
] as const;

export const EVAL_CUSTOMERS = [
  {
    id: "c-pepe",
    code: "042",
    name: "Almacén Don Pepe",
    nameNote: null as string | null,
    priceListName: "Precio base",
    active: true,
  },
  {
    id: "c-rocha",
    code: "108",
    name: "Panadería Rocha",
    nameNote: "Centro",
    priceListName: "Lista 10% dto",
    active: true,
  },
] as const;

/**
 * Deterministic “extraction” stubs — what a well-behaved model should return.
 * Eval checks catalog mapping, not live LLM calls.
 */
export const EVAL_CASES: Array<
  EvalCase & {
    extraction: {
      customerCode: string | null;
      customerName: string | null;
      deliveryDate: string | null;
      notes: string | null;
      parseNotes: string | null;
      items: Array<{
        productQuery: string;
        productCode: string | null;
        qty: number | null;
        orderByUnit: boolean | null;
        confidence: number | null;
        note: string | null;
      }>;
    };
  }
> = [
  {
    id: "formal-email",
    label: "Formal email",
    text: `Buenos días,

Somos Almacén Don Pepe (cliente 042).
Necesitamos para el viernes:
- 5 kg de Jamón crudo
- 2 kg de Queso tybo

Saludos cordiales.`,
    expectCodes: ["101", "205"],
    maxUnmatched: 0,
    expectCustomerCode: "042",
    extraction: {
      customerCode: "042",
      customerName: "Almacén Don Pepe",
      deliveryDate: null,
      notes: null,
      parseNotes: null,
      items: [
        {
          productQuery: "Jamón crudo",
          productCode: null,
          qty: 5,
          orderByUnit: false,
          confidence: 0.9,
          note: null,
        },
        {
          productQuery: "Queso tybo",
          productCode: null,
          qty: 2,
          orderByUnit: false,
          confidence: 0.9,
          note: null,
        },
      ],
    },
  },
  {
    id: "whatsapp-informal",
    label: "Informal WhatsApp",
    text: `hola!! me pasas 3 de jamon cocido y 20 panes frances x unidad? gracias`,
    expectCodes: ["102", "301"],
    maxUnmatched: 0,
    extraction: {
      customerCode: null,
      customerName: null,
      deliveryDate: null,
      notes: null,
      parseNotes: "Tono informal; cantidades claras.",
      items: [
        {
          productQuery: "jamon cocido",
          productCode: null,
          qty: 3,
          orderByUnit: false,
          confidence: 0.85,
          note: null,
        },
        {
          productQuery: "panes frances",
          productCode: null,
          qty: 20,
          orderByUnit: true,
          confidence: 0.8,
          note: null,
        },
      ],
    },
  },
  {
    id: "incomplete",
    label: "Incomplete message",
    text: `mandame facturas y ese queso que siempre pido, no se el nombre`,
    expectCodes: ["310"],
    maxUnmatched: 1,
    extraction: {
      customerCode: null,
      customerName: null,
      deliveryDate: null,
      notes: null,
      parseNotes: "Queso sin nombre — no inventar.",
      items: [
        {
          productQuery: "facturas",
          productCode: null,
          qty: null,
          orderByUnit: null,
          confidence: 0.7,
          note: null,
        },
        {
          productQuery: "ese queso que siempre pido",
          productCode: null,
          qty: null,
          orderByUnit: null,
          confidence: 0.2,
          note: "Ambiguo; no mapear a un SKU concreto",
        },
      ],
    },
  },
];
