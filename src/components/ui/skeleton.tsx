import type { ReactNode } from "react";
import { BrandBackdrop } from "@/components/brand-backdrop";
import { cn } from "@/lib/utils";

type SkeletonProps = {
  className?: string;
};

/** Shimmer bone — brand-tinted via `.rocha-skeleton` (sage soft, not cold gray). */
export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn("rocha-skeleton rounded-md", className)} aria-hidden />;
}

export function SkeletonRegion({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={className}
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Soft auth/landing card — matches BrandBackdrop surfaces. */
const AUTH_CARD =
  "w-full space-y-6 rounded-xl border border-[var(--brand-primary)]/20 bg-[var(--brand-primary-soft)]/95 p-6 shadow-sm backdrop-blur-[2px]";

/** Customer/card surfaces — white fill on cream page. */
const SKELETON_CARD = "rounded-lg border border-neutral-200 bg-white";

/** Admin cards — match loaded Excel panels, tables, config sections. */
const ADMIN_SKELETON_CARD = cn(SKELETON_CARD, "shadow-sm");

const ADMIN_SKELETON_TABLE = cn(ADMIN_SKELETON_CARD, "data-table-scroll");

/** Segmented tab bar placeholder — matches SolapasTabList pill style. */
function SkeletonSolapasTabList({
  tabs = 3,
  size = "md",
}: {
  tabs?: number;
  size?: "sm" | "md";
}) {
  return (
    <div
      className={cn(
        "inline-flex gap-1 rounded-lg border border-neutral-200 p-1",
        size === "sm" ? "bg-neutral-50" : "bg-white",
      )}
      aria-hidden
    >
      {Array.from({ length: tabs }, (_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "rounded-md",
            size === "sm" ? "h-8 w-14 sm:w-16" : "h-9 w-20 sm:w-24",
            i === 0 && "bg-[var(--brand-primary-soft)]/50",
          )}
        />
      ))}
    </div>
  );
}

function SkeletonLogo({
  size = "xl",
}: {
  size?: "md" | "xl" | "2xl";
}) {
  // Square bones — matches circular brand mark + BrandLogo height tokens.
  const sizeClass =
    size === "2xl"
      ? "h-52 w-52 sm:h-64 sm:w-64"
      : size === "md"
        ? "h-20 w-20 sm:h-24 sm:w-24"
        : "h-44 w-44 sm:h-52 sm:w-52";
  return <Skeleton className={cn("rounded-2xl", sizeClass)} />;
}

function SkeletonPageHeader({
  titleWidth = "w-40",
  descriptionWidth,
}: {
  titleWidth?: string;
  descriptionWidth?: string | null;
}) {
  return (
    <div>
      <Skeleton className={cn("h-8", titleWidth)} />
      {descriptionWidth ? (
        <Skeleton className={cn("mt-2 h-4", descriptionWidth)} />
      ) : null}
    </div>
  );
}

function SkeletonTableRows({
  rows = 6,
  cols = 4,
  admin = false,
  tableMinWidth = "min-w-[36rem]",
}: {
  rows?: number;
  cols?: number;
  /** Admin list pages — table chrome on page bg, not a white card slab. */
  admin?: boolean;
  /** Match the loaded table's min-width (quotes list is 42rem / 6 cols). */
  tableMinWidth?: string;
}) {
  return (
    <div
      className={
        admin ? ADMIN_SKELETON_TABLE : cn(SKELETON_CARD, "data-table-scroll")
      }
    >
      <table className={cn("w-full text-sm", tableMinWidth)}>
        <thead className="bg-neutral-50 text-left text-neutral-600">
          <tr>
            {Array.from({ length: cols }, (_, i) => (
              <th key={i} className="px-3 py-2">
                <Skeleton className="h-4 w-full" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row} className="border-t border-neutral-100">
              {Array.from({ length: cols }, (_, col) => (
                <td key={col} className="px-3 py-2 align-middle">
                  <Skeleton className="h-4 w-full" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SkeletonExcelSyncPanel() {
  return (
    <div className={cn(ADMIN_SKELETON_CARD, "px-4 py-3")}>
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="size-4 shrink-0 rounded-sm" />
      </div>
    </div>
  );
}

/** Desktop sidebar — matches `CustomerNav` / `admin-desktop-sidebar`. */
export function SkeletonCustomerSidebar() {
  return (
    <div aria-hidden>
      <div className="mb-3 border-b border-neutral-200 pb-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-1.5 h-3 w-20" />
      </div>
      <div className="flex flex-col gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

type CustomerSkeletonShellProps = {
  /** False in segment `loading.tsx` — layout already renders the real sidebar. */
  withShell?: boolean;
};

function CustomerSkeletonFrame({
  withShell = true,
  children,
}: CustomerSkeletonShellProps & { children: ReactNode }) {
  if (!withShell) return <>{children}</>;
  return (
    <div className="admin-shell">
      <aside className="admin-desktop-sidebar rounded-lg border border-neutral-200 bg-white p-4 shadow-sm print:hidden">
        <SkeletonCustomerSidebar />
      </aside>
      <div className="min-w-0 w-full flex-1">{children}</div>
    </div>
  );
}

/** Logged-out `/` — logo + short copy + primary CTA + admin text link. */
export function SkeletonGuestHomePage() {
  return (
    <SkeletonRegion label="Cargando">
      <BrandBackdrop className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center py-4">
        <div className={AUTH_CARD}>
          <div className="flex flex-col items-center gap-4 text-center">
            <SkeletonLogo size="2xl" />
            <div className="flex w-full max-w-sm flex-col items-center gap-1.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-52 max-w-full" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-3">
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
      </BrandBackdrop>
    </SkeletonRegion>
  );
}

/** Home `/` — greeting card + action grid (no desktop sidebar). */
export function SkeletonHomePage() {
  return (
    <SkeletonRegion label="Cargando inicio">
      <BrandBackdrop className="flex w-full min-h-[min(calc(100vh-10rem),40rem)] flex-col items-center justify-start rounded-xl px-4 pb-10 pt-2 sm:pb-12 sm:pt-4">
        <div className="mx-auto w-full max-w-xl">
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex w-full justify-center sm:col-span-2">
              <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl bg-white/95 px-6 py-12 text-center shadow-sm backdrop-blur-[2px] sm:gap-6 sm:py-14">
                <SkeletonLogo size="xl" />
                <div className="flex w-full flex-col items-center gap-1.5">
                  <Skeleton className="h-7 w-44 max-w-full" />
                  <Skeleton className="h-4 w-52 max-w-full" />
                </div>
              </div>
            </div>
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="rounded-xl border border-[var(--brand-primary)]/20 bg-white/90 p-4 shadow-sm backdrop-blur-[2px]"
              >
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="mt-3 h-5 w-28" />
                <Skeleton className="mt-2 h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      </BrandBackdrop>
    </SkeletonRegion>
  );
}

/** `/entrar` — logo + title/copy + primary CTA + admin text link. */
export function SkeletonChooserPage() {
  return (
    <SkeletonRegion label="Cargando acceso">
      <BrandBackdrop className="mx-auto flex min-h-[60vh] max-w-md items-center py-4">
        <div className={AUTH_CARD}>
          <div className="flex flex-col items-center gap-4 text-center">
            <SkeletonLogo size="xl" />
            <div className="w-full space-y-1">
              <div className="flex justify-center">
                <Skeleton className="h-7 w-28" />
              </div>
              <div className="flex justify-center">
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3">
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
      </BrandBackdrop>
    </SkeletonRegion>
  );
}

/** Customer / admin login — BrandBackdrop card + rounded logo + form. */
export function SkeletonLoginPage({ title = "Cargando acceso" }: { title?: string }) {
  return (
    <SkeletonRegion label={title}>
      <BrandBackdrop className="mx-auto flex min-h-[60vh] max-w-md items-center py-4">
        <div className={AUTH_CARD}>
          <div className="flex flex-col items-center gap-4 text-center">
            <SkeletonLogo size="xl" />
            <div className="flex w-full flex-col items-center gap-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
          <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="flex justify-center">
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      </BrandBackdrop>
    </SkeletonRegion>
  );
}

export function SkeletonQuoteBuilderContent() {
  return (
    <div className="space-y-6">
      <div className={cn(SKELETON_CARD, "p-4 shadow-sm")}>
        <div className="grid gap-3 md:grid-cols-[1fr_120px_auto]">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="flex items-end">
            <Skeleton className="h-10 w-24 rounded-md" />
          </div>
        </div>
      </div>

      <div className={cn(SKELETON_CARD, "shadow-sm")}>
        <div className="data-table-scroll">
          <table className="quote-draft-table w-full min-w-[40rem] text-sm">
            <thead className="text-left text-neutral-600">
              <tr className="border-b border-neutral-200">
                {Array.from({ length: 7 }, (_, i) => (
                  <th key={i} className="px-3 py-2.5 font-medium">
                    <Skeleton className="h-4 w-full max-w-[4.5rem]" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 3 }, (_, row) => (
                <tr key={row} className="border-t border-neutral-100">
                  <td className="px-3 py-2">
                    <Skeleton className="h-4 w-12" />
                  </td>
                  <td className="px-3 py-2">
                    <Skeleton className="h-4 w-36" />
                  </td>
                  <td className="px-3 py-2">
                    <Skeleton className="h-8 w-24 rounded-md" />
                  </td>
                  <td className="px-3 py-2">
                    <Skeleton className="h-8 w-[7.5rem] rounded-md" />
                  </td>
                  <td className="px-3 py-2">
                    <Skeleton className="h-4 w-16" />
                  </td>
                  <td className="px-3 py-2">
                    <Skeleton className="h-4 w-16" />
                  </td>
                  <td className="px-3 py-2">
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-7 w-28" />
        </div>
      </div>

      <div className="space-y-1">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-full max-w-xs rounded-md" />
        <Skeleton className="h-3 w-full max-w-md" />
      </div>

      <div className="space-y-1">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-[4.75rem] w-full rounded-md" />
      </div>

      <div className="flex justify-end gap-2">
        <Skeleton className="h-10 w-20 rounded-md" />
        <Skeleton className="h-10 w-44 rounded-md" />
      </div>
    </div>
  );
}

export function SkeletonQuotePage({ withShell = true }: CustomerSkeletonShellProps = {}) {
  return (
    <CustomerSkeletonFrame withShell={withShell}>
      <SkeletonRegion label="Cargando cotizador" className="space-y-4">
        <SkeletonQuoteBuilderContent />
      </SkeletonRegion>
    </CustomerSkeletonFrame>
  );
}

export function SkeletonListPage({
  label = "Cargando listado",
  titleWidth = "w-36",
  cols = 4,
  descriptionWidth = null,
}: {
  label?: string;
  titleWidth?: string;
  cols?: number;
  descriptionWidth?: string | null;
}) {
  return (
    <SkeletonRegion label={label} className="space-y-4">
      <SkeletonPageHeader titleWidth={titleWidth} descriptionWidth={descriptionWidth} />
      <SkeletonTableRows rows={8} cols={cols} />
    </SkeletonRegion>
  );
}

export function SkeletonRemitoDetailPage({
  withShell = true,
}: CustomerSkeletonShellProps = {}) {
  return (
    <CustomerSkeletonFrame withShell={withShell}>
      <SkeletonRegion label="Cargando remito" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <SkeletonPageHeader titleWidth="w-44" descriptionWidth="w-36" />
          <div className="flex flex-wrap justify-end gap-2">
            <Skeleton className="h-10 w-20 rounded-md" />
            <Skeleton className="h-10 w-32 rounded-md" />
            <Skeleton className="h-10 w-28 rounded-md" />
          </div>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-4">
            <div className="space-y-3">
              <SkeletonLogo size="md" />
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <SkeletonTableRows rows={5} cols={5} />
          <div className="mt-6 flex justify-end">
            <Skeleton className="h-7 w-36" />
          </div>
        </div>
      </SkeletonRegion>
    </CustomerSkeletonFrame>
  );
}

/** Customer `/remitos` — date filter card, search, table (title above Suspense). */
export function SkeletonCustomerRemitosPanel() {
  return (
    <>
      <div className={cn(SKELETON_CARD, "space-y-4 p-4 shadow-sm")}>
        <div className="space-y-1">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3 w-72 max-w-full" />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-[12.75rem] shrink-0 space-y-1">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="w-[12.75rem] shrink-0 space-y-1">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <Skeleton className="h-10 w-24 rounded-md" />
        </div>
      </div>
      <Skeleton className="h-10 w-full rounded-md" />
      <SkeletonTableRows rows={8} cols={5} tableMinWidth="min-w-[32rem]" />
    </>
  );
}

/** Customer `/remitos` — title, date filter card, search, table. */
export function SkeletonCustomerRemitosPage({
  withShell = true,
}: CustomerSkeletonShellProps = {}) {
  return (
    <CustomerSkeletonFrame withShell={withShell}>
      <SkeletonRegion label="Cargando remitos" className="space-y-4">
        <SkeletonCustomerRemitosPanel />
      </SkeletonRegion>
    </CustomerSkeletonFrame>
  );
}

export function SkeletonCustomerCuentaPanel() {
  return (
    <section className={cn(SKELETON_CARD, "w-full max-w-lg p-5 shadow-sm")}>
      <Skeleton className="mb-1 h-3 w-24" />
      <Skeleton className="mb-4 h-4 w-56" />
      <SkeletonConfigNestedCard
        titleWidth="w-40"
        descLines={2}
        fields={3}
        submitButton
        fieldsFullWidth
      />
    </section>
  );
}

/** Customer `/cuenta` — panel only (title chrome outside Suspense/loading). */
export function SkeletonAccountPage({
  withShell = true,
}: CustomerSkeletonShellProps = {}) {
  return (
    <CustomerSkeletonFrame withShell={withShell}>
      <SkeletonRegion label="Cargando configuración" className="space-y-6">
        <SkeletonCustomerCuentaPanel />
      </SkeletonRegion>
    </CustomerSkeletonFrame>
  );
}

const ADMIN_CONFIG_SECTION = cn(ADMIN_SKELETON_CARD, "max-w-2xl p-5");
const ADMIN_CONFIG_CUENTA_SECTION = cn(ADMIN_SKELETON_CARD, "w-full max-w-lg p-5");

function SkeletonConfigFormField({ labelWidth = "w-28" }: { labelWidth?: string }) {
  return (
    <div className="space-y-1.5">
      <Skeleton className={cn("h-4", labelWidth)} />
      <Skeleton className="h-10 w-full rounded-md" />
    </div>
  );
}

/** Nested neutral-50 block — matches config cards (WhatsApp, email, push, etc.). */
export function SkeletonConfigNestedCard({
  titleWidth = "w-28",
  descLines = 1,
  fields = 0,
  submitButton = false,
  fieldsFullWidth = false,
  className,
}: {
  titleWidth?: string;
  descLines?: number;
  fields?: number;
  submitButton?: boolean;
  fieldsFullWidth?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-3 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-3",
        className,
      )}
    >
      <Skeleton className={cn("h-4", titleWidth)} />
      {Array.from({ length: descLines }, (_, i) => (
        <Skeleton
          key={i}
          className={cn("h-3", i === 0 ? "w-full" : "w-4/5")}
        />
      ))}
      {fields > 0 || submitButton ? (
        <div
          className={cn(
            "mt-3 space-y-4",
            fieldsFullWidth ? "w-full" : "max-w-md",
          )}
        >
          {Array.from({ length: fields }, (_, i) => (
            <SkeletonConfigFormField key={i} />
          ))}
          {submitButton ? <Skeleton className="h-10 w-full rounded-md" /> : null}
        </div>
      ) : null}
    </div>
  );
}

function SkeletonConfigNotificationBlock({ large = false }: { large?: boolean }) {
  return (
    <div className="space-y-3 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-3">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-4 w-52" />
      {large ? (
        <>
          <Skeleton className="h-8 w-64 max-w-full rounded-md" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-16 w-full rounded-md" />
        </>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-10 w-full rounded-md sm:w-56" />
        <Skeleton className="h-10 w-full rounded-md sm:w-56" />
      </div>
    </div>
  );
}

function SkeletonAdminConfigCuentaSection() {
  return (
    <section className={ADMIN_CONFIG_CUENTA_SECTION}>
      <Skeleton className="mb-1 h-3 w-24" />
      <Skeleton className="mb-4 h-4 w-56" />
      <div className="space-y-4">
        <SkeletonConfigNestedCard
          titleWidth="w-32"
          descLines={1}
          fields={2}
          submitButton
          fieldsFullWidth
        />
        <SkeletonConfigNestedCard
          titleWidth="w-40"
          descLines={1}
          fields={3}
          submitButton
          fieldsFullWidth
        />
        <SkeletonConfigNestedCard
          titleWidth="w-44"
          descLines={2}
          fields={1}
          submitButton
          fieldsFullWidth
        />
      </div>
    </section>
  );
}

function SkeletonAdminConfigAppSection() {
  return (
    <section className={ADMIN_CONFIG_CUENTA_SECTION}>
      <Skeleton className="mb-1 h-3 w-12" />
      <Skeleton className="mb-4 h-4 w-64" />
      <SkeletonConfigNestedCard
        titleWidth="w-40"
        descLines={1}
        fields={0}
        submitButton
        fieldsFullWidth
      />
    </section>
  );
}

function SkeletonAdminConfigCotizacionesSection() {
  return (
    <section className={ADMIN_CONFIG_SECTION}>
      <Skeleton className="mb-3 h-3 w-28" />
      <SkeletonConfigNestedCard
        titleWidth="w-36"
        descLines={2}
        fields={1}
        submitButton
      />
    </section>
  );
}

function SkeletonAdminConfigNotificacionesSection() {
  return (
    <section className={ADMIN_CONFIG_SECTION}>
      <Skeleton className="mb-3 h-3 w-32" />
      <div className="space-y-4">
        <SkeletonConfigNestedCard
          titleWidth="w-24"
          descLines={1}
          fields={1}
          submitButton
        />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <SkeletonConfigNotificationBlock />
        <SkeletonConfigNotificationBlock large />
      </div>
    </section>
  );
}

function SkeletonAdminConfigServicioSection() {
  return (
    <section className={ADMIN_CONFIG_SECTION}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-8 w-28 shrink-0 rounded-md" />
      </div>
      <SkeletonConfigNestedCard titleWidth="w-36" descLines={2} />
    </section>
  );
}

/** Cuenta tab panel — matches `AdminConfigPage` default tab. */
export function SkeletonAdminConfigCuentaPanel() {
  return (
    <SkeletonRegion label="Cargando cuenta">
      <SkeletonAdminConfigCuentaSection />
    </SkeletonRegion>
  );
}

/** App tab panel — PWA install. */
export function SkeletonAdminConfigAppPanel() {
  return (
    <SkeletonRegion label="Cargando app">
      <SkeletonAdminConfigAppSection />
    </SkeletonRegion>
  );
}

/** Customer `/cuenta/configuracion` — header + single cuenta section. */
export function SkeletonCustomerCuentaConfigPage({
  withShell = true,
}: CustomerSkeletonShellProps = {}) {
  return <SkeletonAccountPage withShell={withShell} />;
}

/** Customer stock historial block (header/tabs already painted). */
export function SkeletonCustomerStockHistoryPanel() {
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[12.75rem] shrink-0 space-y-1">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <div className="w-[12.75rem] shrink-0 space-y-1">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <Skeleton className="h-10 w-24 rounded-md" />
      </div>
      <div className="space-y-1">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={cn(SKELETON_CARD, "px-3 py-3 shadow-sm")}>
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Customer `/stock` — header, tabs, date filters, historial rows. */
export function SkeletonCustomerStockPage({
  withShell = true,
}: CustomerSkeletonShellProps = {}) {
  return (
    <CustomerSkeletonFrame withShell={withShell}>
      <SkeletonRegion label="Cargando stock" className="space-y-6">
        <div className="flex justify-end">
          <Skeleton className="h-10 w-40 shrink-0 rounded-md" />
        </div>
        <SkeletonCustomerStockHistoryPanel />
      </SkeletonRegion>
    </CustomerSkeletonFrame>
  );
}

/** Notificaciones tab panel. */
/** Cotizaciones tab — order cutoff hour. */
export function SkeletonAdminConfigCotizacionesPanel() {
  return (
    <SkeletonRegion label="Cargando cotizaciones">
      <SkeletonAdminConfigCotizacionesSection />
    </SkeletonRegion>
  );
}

export function SkeletonAdminConfigNotificacionesPanel() {
  return (
    <SkeletonRegion label="Cargando notificaciones">
      <SkeletonAdminConfigNotificacionesSection />
    </SkeletonRegion>
  );
}

/** Servicio tab panel. */
export function SkeletonAdminConfigServicioPanel() {
  return (
    <SkeletonRegion label="Cargando servicio">
      <SkeletonAdminConfigServicioSection />
    </SkeletonRegion>
  );
}

/** Active tab panel — default cuenta; prefer `ConfigPanelSkeleton` for `?tab=`. */
export function SkeletonAdminConfigPanel() {
  return <SkeletonAdminConfigCuentaPanel />;
}

/**
 * Admin `/admin/configuracion` — tab bar + active panel (default: first visible tab).
 */
export function SkeletonAdminConfigPage() {
  return (
    <SkeletonRegion
      label="Cargando configuración"
      className="space-y-6"
    >
      <SkeletonSolapasTabList tabs={5} />
      <SkeletonAdminConfigCuentaSection />
    </SkeletonRegion>
  );
}

/** Dashboard body only — title/CTA chrome stays outside pending/loading. */
export function SkeletonAdminDashboardPage() {
  return (
    <SkeletonRegion label="Cargando dashboard" className="space-y-6">
      <SkeletonAdminDashboardMetrics showChart />
    </SkeletonRegion>
  );
}

/** Clientes / productos body — Excel sync + search/CTA + table (title outside). */
export function SkeletonAdminListBody() {
  return (
    <div className="space-y-3">
      <SkeletonExcelSyncPanel />
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
          <Skeleton className="h-10 min-w-0 flex-1 rounded-md" />
          <Skeleton className="h-10 w-full shrink-0 rounded-md sm:w-36" />
        </div>
        <SkeletonTableRows rows={8} cols={5} admin />
      </div>
    </div>
  );
}

/** Clientes / productos — optional title bones; prefer real chrome + ListBody. */
export function SkeletonAdminListPage({
  label = "Cargando listado",
  titleWidth = "w-32",
  descriptionWidth = "w-80",
  showChrome = false,
}: {
  label?: string;
  titleWidth?: string;
  descriptionWidth?: string;
  /** When false (default), title/description stay outside as real text. */
  showChrome?: boolean;
}) {
  return (
    <SkeletonRegion label={label} className="space-y-6">
      {showChrome ? (
        <SkeletonPageHeader titleWidth={titleWidth} descriptionWidth={descriptionWidth} />
      ) : null}
      <SkeletonAdminListBody />
    </SkeletonRegion>
  );
}

/** Cotizaciones list — title + CTA, date export panel, search, table. */
export function SkeletonAdminQuotesPage() {
  return (
    <SkeletonRegion label="Cargando cotizaciones" className="space-y-6">
      <SkeletonAdminQuotesPanel />
    </SkeletonRegion>
  );
}

/** Cotizaciones filters + table (title already painted above Suspense). */
export function SkeletonAdminQuotesPanel() {
  return (
    <div className="space-y-3">
      <div className={cn(ADMIN_SKELETON_CARD, "p-4")}>
        <div className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-56" />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[14rem] shrink-0 flex-1 space-y-1">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
            <Skeleton className="h-10 w-28 rounded-md" />
            <Skeleton className="h-10 w-36 rounded-md" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
        <Skeleton className="h-10 min-w-0 flex-1 rounded-md" />
        <Skeleton className="h-10 w-40 shrink-0 rounded-md" />
      </div>
      <SkeletonTableRows rows={8} cols={6} admin tableMinWidth="min-w-[42rem]" />
    </div>
  );
}

/**
 * Full admin shell while `admin/layout` auth resolves (no real AdminNav yet).
 * Card surfaces = neutral white (match live nav); shimmer bars stay sage.
 */
export function SkeletonAdminShellPage() {
  return (
    <SkeletonRegion
      label="Cargando admin"
      className="admin-shell min-h-[min(70vh,36rem)]"
    >
      {/* Desktop sidebar bones — match live AdminNav (gap-1, h-8 / py-1.5 links) */}
      <div
        className="admin-desktop-sidebar rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
        aria-hidden
      >
        <div className="mb-3 border-b border-neutral-200 pb-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-1.5 h-3 w-36" />
        </div>
        <div className="flex flex-col gap-1">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded-md" />
          ))}
        </div>
      </div>

      {/* Mobile nav bar bone */}
      <div className="admin-mobile-only w-full items-center gap-3" aria-hidden>
        <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
        <Skeleton className="h-8 min-w-0 flex-1 rounded-md" />
      </div>

      {/* Content column — white cards; greenish only on .rocha-skeleton bars */}
      <div className="min-w-0 flex-1 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className={cn(ADMIN_SKELETON_CARD, "p-4 sm:p-5")}>
          <div className="mb-4 flex flex-wrap gap-3">
            <Skeleton className="h-16 w-28 rounded-lg" />
            <Skeleton className="h-16 w-28 rounded-lg" />
            <Skeleton className="h-16 w-32 rounded-lg" />
          </div>
          <Skeleton className="h-40 w-full rounded-lg sm:h-48" />
        </div>
        <div className={cn(ADMIN_SKELETON_CARD, "p-4")}>
          <Skeleton className="mb-3 h-5 w-40" />
          <SkeletonTableRows rows={5} cols={4} admin />
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** Dashboard quote-activity card only (KPIs + list already visible). */
export function SkeletonAdminQuoteActivityCard() {
  return (
    <div className={cn(ADMIN_SKELETON_CARD, "p-4 sm:p-5")}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <SkeletonSolapasTabList tabs={3} size="sm" />
      </div>
      <div className="mb-6 flex flex-wrap gap-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-14" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-28" />
        </div>
      </div>
      <Skeleton className="h-44 w-full rounded-md sm:h-48" />
      <div className="mt-3 flex justify-between gap-1">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-3 w-6" />
        ))}
      </div>
    </div>
  );
}

/**
 * KPI cards + optional chart bone + recent list — header/CTA already painted
 * above the Suspense boundary on `/admin`.
 *
 * No `SkeletonRegion` / role=status: same as chart bones so route settle +
 * `RouteViewEnter` are not blocked on streamed metrics (in-page Suspense).
 */
export function SkeletonAdminDashboardMetrics({
  showChart = true,
}: {
  showChart?: boolean;
}) {
  return (
    <div className="space-y-6" aria-hidden>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={cn(ADMIN_SKELETON_CARD, "p-4")}>
            <Skeleton className="h-3 w-40" />
            <Skeleton className="mt-2 h-9 w-16" />
            <Skeleton className="mt-2 h-3 w-36" />
          </div>
        ))}
      </div>
      {showChart ? <SkeletonAdminQuoteActivityCard /> : null}
      <div className={ADMIN_SKELETON_CARD}>
        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="divide-y divide-neutral-100">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center justify-between px-4 py-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-40" />
              </div>
              <div className="space-y-2 text-right">
                <Skeleton className="ml-auto h-4 w-20" />
                <Skeleton className="ml-auto h-3 w-28" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Listas de precios body — create card + table (title outside). */
export function SkeletonAdminPriceListsBody() {
  return (
    <div className="space-y-3">
      <div className={cn(ADMIN_SKELETON_CARD, "p-4")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-1">
            <Skeleton className="h-4 w-16" />
            <div className="flex h-10 items-center gap-2.5">
              <Skeleton className="h-6 w-11 rounded-full" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
          <Skeleton className="h-10 w-20 shrink-0 rounded-md" />
        </div>
      </div>
      <SkeletonTableRows rows={5} cols={6} admin />
    </div>
  );
}

/** Listas de precios — optional title bones; prefer real chrome + PriceListsBody. */
export function SkeletonAdminPriceListsPage() {
  return (
    <SkeletonRegion label="Cargando listas de precios" className="space-y-6">
      <SkeletonAdminPriceListsBody />
    </SkeletonRegion>
  );
}

/**
 * Stock resumen body (KPIs + Por producto + chart). First load / tab swap when
 * there is no stale payload — filter refetch keeps blur on existing data.
 * Wrap with SkeletonRegion when used alone (section does that).
 */
export function SkeletonAdminStockSummaryBody({
  className,
}: {
  className?: string;
} = {}) {
  return (
    <div className={cn("space-y-6", className)}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50/60 px-4 py-3"
          >
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-7 w-20" />
            {i === 2 ? <Skeleton className="h-3 w-28" /> : null}
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-52 max-w-full" />
        </div>
        <SkeletonTableRows rows={4} cols={4} admin tableMinWidth="min-w-[40rem]" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-44 w-full rounded-md sm:h-48" />
      </div>
    </div>
  );
}

/** Stock body — tabs/filters/summary/history (page header chrome outside). */
export function SkeletonAdminStockBody() {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Skeleton className="h-10 w-40 shrink-0 rounded-md" />
      </div>
      <SkeletonSolapasTabList tabs={3} />
      <div className="flex flex-wrap items-end gap-3">
        <Skeleton className="h-10 w-56 rounded-md" />
        <Skeleton className="h-10 w-44 rounded-md" />
        <Skeleton className="h-10 w-44 rounded-md" />
        <Skeleton className="h-10 w-28 rounded-md" />
      </div>
      <div className={cn(ADMIN_SKELETON_CARD, "space-y-6 p-4 sm:p-5")}>
        <div className="space-y-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <SkeletonAdminStockSummaryBody />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={cn(ADMIN_SKELETON_CARD, "px-3 py-3")}>
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Stock — body only; prefer real title/description chrome outside. */
export function SkeletonAdminStockPage() {
  return (
    <SkeletonRegion label="Cargando stock" className="space-y-6">
      <SkeletonAdminStockBody />
    </SkeletonRegion>
  );
}

export function SkeletonAdminNewQuoteBody() {
  return (
    <div className="space-y-3">
      <div className={cn(ADMIN_SKELETON_CARD, "p-4")}>
        <Skeleton className="h-4 w-16" />
        <Skeleton className="mt-2 h-10 w-full rounded-md" />
      </div>
      <Skeleton className="h-4 w-72" />
    </div>
  );
}

export function SkeletonAdminNewQuotePage() {
  return (
    <SkeletonRegion label="Cargando nueva cotización" className="space-y-6">
      <SkeletonAdminNewQuoteBody />
    </SkeletonRegion>
  );
}
