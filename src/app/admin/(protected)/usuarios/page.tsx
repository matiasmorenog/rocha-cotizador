import { Suspense } from "react";
import { StaffUsersPanel } from "@/components/admin/staff-users-panel";
import { SkeletonAdminListBody } from "@/components/ui/skeleton";
import { getAdminUsuariosPageData } from "@/lib/admin-usuarios-data";
import { requireStaffPermission } from "@/lib/session";

async function UsuariosBody({ currentUserId }: { currentUserId: string }) {
  const users = await getAdminUsuariosPageData();
  return <StaffUsersPanel users={users} currentUserId={currentUserId} />;
}

export default async function AdminUsuariosPage() {
  const session = await requireStaffPermission("users");

  return (
    <Suspense fallback={<SkeletonAdminListBody />}>
      <UsuariosBody currentUserId={session.user.id} />
    </Suspense>
  );
}
