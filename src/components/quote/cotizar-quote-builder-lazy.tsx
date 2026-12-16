"use client";

import dynamic from "next/dynamic";
import { SkeletonQuoteBuilderContent } from "@/components/ui/skeleton";
import { useCustomerQuotePreloadStore } from "@/stores/customer-quote-preload-store";

const QuoteBuilder = dynamic(
  () =>
    import("@/components/quote/quote-builder").then((m) => m.QuoteBuilder),
  {
    loading: () => <SkeletonQuoteBuilderContent />,
  },
);

export function CotizarQuoteBuilder() {
  // Rochi preload bumps the token → remount picks up date/notes.
  const preloadToken = useCustomerQuotePreloadStore((s) => s.token);
  return <QuoteBuilder key={preloadToken} />;
}
