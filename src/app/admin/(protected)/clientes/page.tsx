import { Suspense } from "react";
import { ExcelSyncPanel } from "@/components/admin/excel-sync-panel";
import { CustomersAdminPanel } from "@/components/admin/customers-admin-panel";
import { SkeletonAdminListBody } from "@/components/ui/skeleton";
import { getAdminClientesPageData } from "@/lib/admin-customers-data";
import { requireStaffPermission } from "@/lib/session";

async function ClientesBody({ edit }: { edit: string | null }) {
  const { customers: rows, priceLists } = await getAdminClientesPageData();
  return (
    <div className="space-y-6">
      <ExcelSyncPanel
        exportUrl="/api/admin/customers/export"
        importUrl="/api/admin/customers/import"
        entityLabel="clientes"
        rochiTarget="customers-excel"
      />
      <CustomersAdminPanel
        customers={rows}
        priceLists={priceLists}
        initialEditId={edit}
      />
    </div>
  );
}

export default async function AdminClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requireStaffPermission("customers");
  const { edit } = await searchParams;

  return (
    <Suspense fallback={<SkeletonAdminListBody />}>
      <ClientesBody edit={edit ?? null} />
    </Suspense>
  );
}
