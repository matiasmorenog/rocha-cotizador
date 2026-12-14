import { Suspense } from "react";
import { PriceListCreateForm } from "@/components/admin/price-list-create-form";
import { PriceListsTable } from "@/components/admin/price-lists-table";
import { SkeletonAdminPriceListsBody } from "@/components/ui/skeleton";
import { getAdminPriceListsPageData } from "@/lib/admin-price-lists-data";
import { requireStaffPermission } from "@/lib/session";

async function ListasBody() {
  const lists = await getAdminPriceListsPageData();
  return (
    <>
      <PriceListCreateForm />
      <PriceListsTable lists={lists} />
    </>
  );
}

export default async function AdminListasPreciosPage() {
  await requireStaffPermission("priceLists");

  return (
    <Suspense fallback={<SkeletonAdminPriceListsBody />}>
      <ListasBody />
    </Suspense>
  );
}
