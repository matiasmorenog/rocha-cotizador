import { Suspense } from "react";
import { ExcelSyncPanel } from "@/components/admin/excel-sync-panel";
import { ProductAdminTable } from "@/components/admin/product-admin-table";
import { SkeletonAdminListBody } from "@/components/ui/skeleton";
import { getAdminProductosPageData } from "@/lib/admin-products-data";
import { requireStaffPermission } from "@/lib/session";

async function ProductosBody() {
  const { products: tableRows, priceLists: orderedLists, rubros } =
    await getAdminProductosPageData();
  return (
    <div className="space-y-6">
      <ExcelSyncPanel
        exportUrl="/api/admin/products/export"
        importUrl="/api/admin/products/import"
        entityLabel="productos"
        broadcastCatalogStale
        rochiTarget="products-excel"
      />
      <ProductAdminTable
        products={tableRows}
        priceLists={orderedLists}
        rubros={rubros}
      />
    </div>
  );
}

export default async function AdminProductosPage() {
  await requireStaffPermission("products");

  return (
    <Suspense fallback={<SkeletonAdminListBody />}>
      <ProductosBody />
    </Suspense>
  );
}
