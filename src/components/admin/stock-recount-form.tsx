"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ClipboardPlus, Trash2 } from "lucide-react";
import { ProductPicker } from "@/components/quote/product-picker";
import type { CatalogSearchProduct } from "@/components/quote/product-picker";
import {
  AdminDraftModal,
  AdminDraftModalBody,
  AdminDraftModalFooter,
  AdminDraftModalHeader,
  AdminDraftTrigger,
} from "@/components/ui/admin-draft-modal";
import { AppSelect } from "@/components/ui/app-select";
import { Button } from "@/components/ui/button";
import { DataTableScroll } from "@/components/ui/data-table";
import { DatetimeLocalPicker } from "@/components/ui/datetime-local-picker";
import { Label } from "@/components/ui/label";
import { ArNumberValueInput } from "@/components/ui/ar-number-input";
import { useDraftSession } from "@/hooks/use-draft-session";
import { FOCUS_BRAND_BORDER } from "@/lib/focus-styles";
import {
  coerceStockUnitForProduct,
  defaultStockUnitForProduct,
  stockUnitsForProduct,
  type ProductMeasureUnit,
} from "@/lib/stock-units";
import { cn } from "@/lib/utils";
import { dispatchAdminStockSummaryRefresh } from "@/lib/admin-stock-summary-refresh";
import type { StockModuleKey } from "@/lib/stock-product-kind-shared";
import { productMatchesStockModule } from "@/lib/stock-rubros-shared";
import {
  emptyStockRecountDraft,
  useModalDraftStore,
  type StockRecountLineDraft,
} from "@/stores/modal-draft-store";

export type StockRecountCustomer = {
  id: string;
  code: string;
  name: string;
};

type RecountLine = StockRecountLineDraft;

const EMPTY_LINES: RecountLine[] = [];

function pickerValueToYmd(value: string): string {
  return value.slice(0, 10);
}

export function StockRecountForm({
  title,
  description,
  apiPath,
  customers,
  stockModule,
  draftKey,
  fixedCustomerId,
  refreshAdminSummary = true,
  customerStockModule,
  open: openProp,
  onOpenChange,
  onDraftChange,
}: {
  title: string;
  description: string;
  apiPath: string;
  customers: StockRecountCustomer[];
  stockModule: StockModuleKey;
  /** Zustand key — survives admin/customer module navigation. */
  draftKey: string;
  /** Hide branch picker — customer self-service stock. */
  fixedCustomerId?: string;
  /** Admin summary chart/cards refresh after save. */
  refreshAdminSummary?: boolean;
  /** Use customer stock product search API in the picker. */
  customerStockModule?: StockModuleKey;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  /** Header button: draft minimized (session alive, modal closed). */
  onDraftChange?: (draft: { pending: boolean; itemCount: number }) => void;
}) {
  const router = useRouter();
  const sessionActiveStored = useModalDraftStore(
    (s) => s.stock[draftKey]?.sessionActive ?? false,
  );
  const customerIdStored = useModalDraftStore(
    (s) => s.stock[draftKey]?.customerId ?? "",
  );
  const dateValueStored = useModalDraftStore(
    (s) => s.stock[draftKey]?.dateValue,
  );
  const notes = useModalDraftStore((s) => s.stock[draftKey]?.notes ?? "");
  const linesRaw = useModalDraftStore((s) => s.stock[draftKey]?.lines);
  const lines = linesRaw ?? EMPTY_LINES;
  const patchStock = useModalDraftStore((s) => s.patchStock);
  const clearStock = useModalDraftStore((s) => s.clearStock);

  const customerId = customerIdStored || (customers[0]?.id ?? "");
  const dateValue = dateValueStored ?? emptyStockRecountDraft().dateValue;
  const activeCustomerId = fixedCustomerId ?? customerId;
  const date = pickerValueToYmd(dateValue);

  const setCustomerId = useCallback(
    (id: string) => patchStock(draftKey, { customerId: id }),
    [draftKey, patchStock],
  );
  const setDateValue = useCallback(
    (v: string) => patchStock(draftKey, { dateValue: v }),
    [draftKey, patchStock],
  );
  const setNotes = useCallback(
    (v: string) => patchStock(draftKey, { notes: v }),
    [draftKey, patchStock],
  );
  const setLines = useCallback(
    (updater: RecountLine[] | ((prev: RecountLine[]) => RecountLine[])) => {
      const prev =
        useModalDraftStore.getState().stock[draftKey]?.lines ?? [];
      const next = typeof updater === "function" ? updater(prev) : updater;
      patchStock(draftKey, { lines: next });
    },
    [draftKey, patchStock],
  );

  const [picked, setPicked] = useState<CatalogSearchProduct | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Seed default customer once when empty (store may outlive remount).
  useEffect(() => {
    const currentId =
      useModalDraftStore.getState().stock[draftKey]?.customerId ?? "";
    if (fixedCustomerId) {
      if (currentId !== fixedCustomerId) {
        patchStock(draftKey, { customerId: fixedCustomerId });
      }
      return;
    }
    if (!currentId && customers[0]?.id) {
      patchStock(draftKey, { customerId: customers[0].id });
    }
  }, [customers, draftKey, fixedCustomerId, patchStock]);

  const {
    open,
    setOpen,
    sessionActive,
    minimize,
    endSession,
    discardSession,
    showShell,
    showChip,
    exiting,
    animKey,
  } = useDraftSession({
    open: openProp,
    onOpenChange,
    itemCount: lines.length,
    onDraftChange,
    sessionActive: sessionActiveStored,
    onSessionActiveChange: (active) =>
      patchStock(draftKey, { sessionActive: active }),
  });

  function discardDraft() {
    clearStock(draftKey, fixedCustomerId ?? customers[0]?.id ?? "");
    setPicked(null);
    setError(null);
    setMessage(null);
    discardSession();
  }

  useEffect(() => {
    if (!activeCustomerId || !date || !sessionActive) return;

    const current = useModalDraftStore.getState().getStock(draftKey);
    if (current.skipEntryLoad) {
      patchStock(draftKey, { skipEntryLoad: false });
      return;
    }

    let cancelled = false;

    async function load() {
      setLoadingEntry(true);
      setError(null);
      setMessage(null);
      const params = new URLSearchParams({
        date,
        entryOnly: "1",
      });
      if (!fixedCustomerId) {
        params.set("customerId", activeCustomerId);
      }
      const res = await fetch(`${apiPath}?${params}`);
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        entry?: {
          notes: string | null;
          lines: Array<{
            productId: string;
            unit: string;
            qty: number;
            product: {
              code: string;
              name: string;
              rubro: string | null;
              allowsUnitOrder: boolean;
            };
          }>;
        } | null;
      };
      if (cancelled) return;
      setLoadingEntry(false);
      if (!res.ok) {
        setError(data.error ?? "No se pudo cargar");
        return;
      }
      patchStock(draftKey, {
        notes: data.entry?.notes ?? "",
        lines: (data.entry?.lines ?? []).map((l) => ({
          productId: l.productId,
          code: l.product.code,
          name: l.product.name,
          rubro: l.product.rubro,
          allowsUnitOrder: l.product.allowsUnitOrder,
          unit: coerceStockUnitForProduct(l.unit, l.product.allowsUnitOrder),
          qty: l.qty,
        })),
      });
    }

    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });

    return () => {
      cancelled = true;
    };
  }, [
    apiPath,
    activeCustomerId,
    date,
    draftKey,
    fixedCustomerId,
    patchStock,
    sessionActive,
  ]);

  // On unmount, skip one entry hydrate so restored draft lines survive remount.
  useEffect(() => {
    return () => {
      const current = useModalDraftStore.getState().getStock(draftKey);
      if (
        current.sessionActive &&
        (current.lines.length > 0 || current.notes.trim())
      ) {
        useModalDraftStore
          .getState()
          .patchStock(draftKey, { skipEntryLoad: true });
      }
    };
  }, [draftKey]);

  const sortedLines = useMemo(
    () =>
      [...lines].sort((a, b) => {
        const ra = (a.rubro ?? "").localeCompare(b.rubro ?? "", "es", {
          sensitivity: "base",
        });
        if (ra !== 0) return ra;
        return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
      }),
    [lines],
  );

  const filterProduct = useCallback(
    (product: CatalogSearchProduct) =>
      productMatchesStockModule(
        product.rubro,
        stockModule,
        product.stockKind,
      ),
    [stockModule],
  );

  const moduleMismatchMessage =
    stockModule === "DESPERDICIOS"
      ? "Ese producto es insumo/consumible — cargalo en Consumibles"
      : stockModule === "CONSUMABLES"
        ? "Ese producto no es consumible — cargalo en Desperdicios o Activos"
        : "Ese producto no es un activo del local — revisá el tipo de stock del producto";

  function addProduct(product: CatalogSearchProduct) {
    if (
      !productMatchesStockModule(
        product.rubro,
        stockModule,
        product.stockKind,
      )
    ) {
      setError(moduleMismatchMessage);
      return;
    }
    if (lines.some((l) => l.productId === product.id)) {
      setError("Ese producto ya está en la lista");
      return;
    }
    setError(null);
    setLines((prev) => [
      ...prev,
      {
        productId: product.id,
        code: product.code,
        name: product.name,
        rubro: product.rubro,
        allowsUnitOrder: product.allowsUnitOrder === true,
        unit: defaultStockUnitForProduct(product.allowsUnitOrder === true),
        qty: 0,
      },
    ]);
    setPicked(null);
  }

  function updateLine(
    productId: string,
    patch: Partial<Pick<RecountLine, "qty" | "unit">>,
  ) {
    setLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, ...patch } : l)),
    );
  }

  function removeLine(productId: string) {
    setLines((prev) => prev.filter((l) => l.productId !== productId));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeCustomerId) {
      setError("Elegí una sucursal / cliente");
      return;
    }
    const positive = lines.filter((l) => l.qty > 0);
    if (positive.length < 1) {
      setError("Ingresá al menos una cantidad mayor a 0");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: activeCustomerId,
        entryDate: date,
        notes,
        lines: positive.map((l) => ({
          productId: l.productId,
          qty: l.qty,
          unit: l.unit,
        })),
      }),
    });
    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Error al guardar");
      return;
    }
    setMessage("Guardado");
    if (refreshAdminSummary) {
      dispatchAdminStockSummaryRefresh();
    }
    clearStock(draftKey, fixedCustomerId ?? customers[0]?.id ?? "");
    endSession();
    router.refresh();
  }

  const itemCount = lines.length;
  const titleId = "stock-recount-title";

  return (
    <AdminDraftModal
      open={open}
      showShell={showShell}
      showChip={showChip}
      exiting={exiting}
      animKey={animKey}
      labelledBy={titleId}
      onMinimize={minimize}
      onResume={() => setOpen(true)}
      chip={{
        title: "Recuento en curso",
        subtitle: `${itemCount === 1 ? "1 ítem" : `${itemCount} ítems`}${date ? ` · ${date}` : ""}`,
        icon: ClipboardPlus,
      }}
    >
      <form
        onSubmit={onSubmit}
        className="flex max-h-[min(90vh,52rem)] flex-col"
      >
        <AdminDraftModalHeader
          titleId={titleId}
          title={title}
          description={description}
        />

        <AdminDraftModalBody>
        <div
          className={cn("grid gap-3", fixedCustomerId ? "" : "sm:grid-cols-2")}
        >
          {!fixedCustomerId ? (
            <div className="space-y-1">
              <Label>Sucursal / cliente</Label>
              <AppSelect
                value={customerId}
                onChange={setCustomerId}
                required
                searchable
                searchPlaceholder="Buscar sucursal…"
                aria-label="Sucursal / cliente"
                options={
                  customers.length === 0
                    ? [{ value: "", label: "Sin clientes con módulo" }]
                    : customers.map((c) => ({
                        value: c.id,
                        label: `${c.code} · ${c.name}`,
                      }))
                }
              />
            </div>
          ) : null}
          <div className="space-y-1">
            <Label>Fecha</Label>
            <DatetimeLocalPicker
              value={dateValue}
              onChange={setDateValue}
              aria-label="Fecha de carga"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label>Observaciones</Label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={cn(
              "flex w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm",
              FOCUS_BRAND_BORDER,
            )}
          />
        </div>

        <div className="space-y-2">
          <Label>Agregar producto</Label>
          <ProductPicker
            value={picked}
            adminStockModule={customerStockModule ? undefined : stockModule}
            customerStockModule={customerStockModule}
            filterProduct={filterProduct}
            onChange={(p) => {
              if (p) addProduct(p);
              else setPicked(null);
            }}
          />
          <p className="text-xs text-neutral-500">
            {stockModule === "DESPERDICIOS"
              ? "Solo panes, masas y rubros de desperdicio (no insumos ni regalo)."
              : stockModule === "CONSUMABLES"
                ? "Solo insumos y regalo (gaseosas, etc.) — no son bajas del día."
                : "Solo productos marcados como activo del local (carritos, bandejas, etc.)."}
          </p>
        </div>

        {loadingEntry ? (
          <p className="text-sm text-neutral-500">Cargando carga del día…</p>
        ) : lines.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Buscá productos y agregalos a la lista. Solo se guardan líneas con
            cantidad &gt; 0.
          </p>
        ) : (
          <DataTableScroll>
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-3 py-2">Producto</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Unidad</th>
                  <th className="px-3 py-2">Cantidad</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {sortedLines.map((l) => (
                  <tr key={l.productId} className="border-t border-neutral-100">
                    <td className="px-3 py-2">
                      <span className="font-mono text-xs text-neutral-500">
                        {l.code}
                      </span>{" "}
                      {l.name}
                    </td>
                    <td className="px-3 py-2 text-neutral-600">
                      {l.rubro ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      {l.allowsUnitOrder ? (
                        <AppSelect
                          value={l.unit}
                          onChange={(unit) =>
                            updateLine(l.productId, {
                              unit: unit as ProductMeasureUnit,
                            })
                          }
                          size="sm"
                          aria-label={`Unidad de ${l.name}`}
                          options={stockUnitsForProduct(l.allowsUnitOrder).map(
                            (u) => ({
                              value: u,
                              label: u === "kg" ? "Kg" : "Unidades",
                            }),
                          )}
                        />
                      ) : (
                        <span className="text-neutral-700">unid.</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <ArNumberValueInput
                        value={l.qty}
                        onValueChange={(qty) =>
                          updateLine(l.productId, { qty })
                        }
                        min={0}
                        className="w-28"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        className="rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-red-600"
                        aria-label="Quitar"
                        onClick={() => removeLine(l.productId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableScroll>
        )}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {message ? <p className="text-sm text-green-700">{message}</p> : null}
        </AdminDraftModalBody>

        <AdminDraftModalFooter>
          <Button
            type="button"
            variant="outline"
            onClick={minimize}
            disabled={saving}
          >
            Minimizar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={discardDraft}
            disabled={saving}
          >
            Descartar
          </Button>
          <Button type="submit" disabled={saving || customers.length === 0}>
            {saving ? "Guardando…" : "Guardar carga"}
          </Button>
        </AdminDraftModalFooter>
      </form>
    </AdminDraftModal>
  );
}

export function StockRecountTrigger({
  onClick,
  pending = false,
  itemCount = 0,
}: {
  onClick: () => void;
  /** Minimized draft — label + badge so header shows pending work. */
  pending?: boolean;
  itemCount?: number;
}) {
  return (
    <AdminDraftTrigger
      onClick={onClick}
      pending={pending}
      itemCount={itemCount}
      idleLabel="Registrar stock"
      pendingLabel="Continuar recuento"
      icon={ClipboardPlus}
    />
  );
}
