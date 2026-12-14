import { Suspense } from "react";
import { AdminNewQuoteForm } from "@/components/admin/admin-new-quote-form";
import { getOrderCutoffHourAr } from "@/lib/business-settings";
import { isQuoteFromTextEnabled } from "@/lib/quote-from-text/flag";
import { requireStaffPermission } from "@/lib/session";

export default async function AdminNuevaCotizacionPage() {
  await requireStaffPermission("quotes");
  const orderCutoffHourAr = await getOrderCutoffHourAr();
  const quoteFromTextEnabled = isQuoteFromTextEnabled();

  return (
    <Suspense fallback={<p className="text-sm text-neutral-500">Cargando…</p>}>
      <AdminNewQuoteForm
        orderCutoffHourAr={orderCutoffHourAr}
        quoteFromTextEnabled={quoteFromTextEnabled}
      />
    </Suspense>
  );
}
