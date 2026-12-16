"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, UserCog } from "lucide-react";
import {
  AdminTableActions,
  AdminTableIconAction,
} from "@/components/admin/admin-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SortableTh } from "@/components/ui/sortable-th";
import { useExitPresence } from "@/hooks/use-exit-presence";
import { sortRows, useTableSort } from "@/hooks/use-table-sort";
import {
  formatStaffPermissionLabels,
  staffSwitchesFromProfile,
} from "@/lib/staff-permissions";
import { ENTITY_ENABLED_LABELS } from "@/lib/entity-status-labels";
import { cn } from "@/lib/utils";
import type { StaffRole } from "@/types/auth";

type StaffSortKey = "email" | "name" | "permisos" | "estado";

type StaffUser = {
  id: string;
  email: string;
  name: string | null;
  role: StaffRole;
  canQuotes: boolean;
  canStock: boolean;
  active: boolean;
};

export function StaffUsersPanel({
  users: initial,
  currentUserId,
}: {
  users: StaffUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const editing = useMemo(
    () => users.find((u) => u.id === editingId) ?? null,
    [users, editingId],
  );
  const { sort, toggle } = useTableSort<StaffSortKey>();
  const visibleUsers = useMemo(
    () =>
      sortRows(users, sort, {
        email: (u) => u.email,
        name: (u) => u.name,
        permisos: (u) => formatStaffPermissionLabels(u),
        estado: (u) => (u.active ? 1 : 0),
      }),
    [users, sort],
  );
  const showForm = Boolean(editing) || creating;
  const { present, exiting, animKey } = useExitPresence(showForm, 250, {
    sound: "form",
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-neutral-600">
          Alta de administradores del equipo. El acceso de stock de sucursales es
          por cliente (módulos), no por usuario staff.
        </p>
        {!showForm ? (
          <span data-rochi-target="users-create" className="inline-flex">
            <Button
              type="button"
              onClick={() => {
                setCreating(true);
                setEditingId(null);
              }}
            >
              <UserCog className="mr-1.5 h-4 w-4" aria-hidden />
              Nuevo usuario
            </Button>
          </span>
        ) : null}
      </div>

      <div
        className="grid transition-[grid-template-rows] duration-[250ms] ease-in"
        style={{ gridTemplateRows: present && !exiting ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden">
          {present ? (
            <div
              key={`${animKey}-${editing?.id ?? "new"}`}
              className={cn(exiting ? "payment-form-exit" : "payment-form-enter")}
            >
              <StaffUserForm
                user={editing ?? undefined}
                currentUserId={currentUserId}
                onCancel={() => {
                  setCreating(false);
                  setEditingId(null);
                }}
                onSaved={(saved) => {
                  setUsers((prev) => {
                    const idx = prev.findIndex((u) => u.id === saved.id);
                    if (idx >= 0) {
                      const next = [...prev];
                      next[idx] = saved;
                      return next;
                    }
                    return [saved, ...prev];
                  });
                  setCreating(false);
                  setEditingId(null);
                  router.refresh();
                }}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <SortableTh
                label="Email"
                sortKey="email"
                activeKey={sort?.key}
                dir={sort?.dir}
                onToggle={toggle}
                className="text-xs uppercase tracking-wide"
              />
              <SortableTh
                label="Nombre"
                sortKey="name"
                activeKey={sort?.key}
                dir={sort?.dir}
                onToggle={toggle}
                className="text-xs uppercase tracking-wide"
              />
              <SortableTh
                label="Permisos"
                sortKey="permisos"
                activeKey={sort?.key}
                dir={sort?.dir}
                onToggle={toggle}
                className="text-xs uppercase tracking-wide"
              />
              <SortableTh
                label="Estado"
                sortKey="estado"
                activeKey={sort?.key}
                dir={sort?.dir}
                onToggle={toggle}
                className="text-xs uppercase tracking-wide"
              />
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((u) => (
              <tr key={u.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-3 py-2">{u.email}</td>
                <td className="px-3 py-2">{u.name ?? "—"}</td>
                <td className="px-3 py-2">
                  {formatStaffPermissionLabels(u)}
                </td>
                <td className="px-3 py-2">
                  {u.active
                    ? ENTITY_ENABLED_LABELS.enabled
                    : ENTITY_ENABLED_LABELS.disabled}
                </td>
                <td className="px-3 py-2 text-right">
                  <AdminTableActions className="justify-end">
                    <AdminTableIconAction
                      label="Editar"
                      icon={Pencil}
                      onClick={() => {
                        setCreating(false);
                        setEditingId(u.id);
                      }}
                    />
                  </AdminTableActions>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PermissionSwitch({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2">
      <div>
        <p className="text-sm font-medium text-neutral-800">{label}</p>
        <p className="text-xs text-neutral-500">{description}</p>
      </div>
      <Switch
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
    </div>
  );
}

function StaffUserForm({
  user,
  currentUserId,
  onCancel,
  onSaved,
}: {
  user?: StaffUser;
  currentUserId: string;
  onCancel: () => void;
  onSaved: (user: StaffUser) => void;
}) {
  const isEdit = Boolean(user);
  const isLegacyStaff =
    isEdit && user!.role !== "ADMIN" && !staffSwitchesFromProfile(user!).isAdmin;
  const initialSwitches = user
    ? staffSwitchesFromProfile(user)
    : { isAdmin: true, canQuotes: true, canStock: true };

  const [email, setEmail] = useState(user?.email ?? "");
  const [name, setName] = useState(user?.name ?? "");
  const [isAdmin, setIsAdmin] = useState(initialSwitches.isAdmin);
  const [canQuotes, setCanQuotes] = useState(initialSwitches.canQuotes);
  const [canStock, setCanStock] = useState(initialSwitches.canStock);
  const [active, setActive] = useState(user?.active ?? true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function onAdminChange(checked: boolean) {
    setIsAdmin(checked);
    if (checked) {
      setCanQuotes(true);
      setCanStock(true);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (isLegacyStaff && !isAdmin && !canQuotes && !canStock) {
      setError("Elegí al menos un permiso (Cotización o Stock)");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: user?.id,
        email,
        name: name || null,
        isAdmin: isEdit ? isAdmin : true,
        canQuotes: isEdit ? (isAdmin ? true : canQuotes) : true,
        canStock: isEdit ? (isAdmin ? true : canStock) : true,
        active,
        ...(password ? { password } : {}),
      }),
    });
    setLoading(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Error al guardar");
      return;
    }
    onSaved(data.user as StaffUser);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
    >
      <p className="text-sm font-medium text-neutral-800">
        {isEdit ? "Editar usuario" : "Nuevo administrador"}
      </p>
      {!isEdit ? (
        <p className="text-xs text-neutral-600">
          Los usuarios nuevos tienen acceso completo al panel de administración.
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Email</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <Label>Nombre</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label>
            {isEdit ? "Nueva contraseña (opcional)" : "Contraseña"}
          </Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required={!isEdit}
            autoComplete="new-password"
          />
        </div>
      </div>

      {isLegacyStaff ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-neutral-800">Permisos</p>
          <p className="text-xs text-neutral-500">
            Usuario con rol heredado (Cotización/Stock). Podés promoverlo a
            administración o ajustar permisos.
          </p>
          <PermissionSwitch
            label="Administración"
            description="Acceso completo al panel (usuarios, configuración, etc.)"
            checked={isAdmin}
            onChange={onAdminChange}
          />
          <PermissionSwitch
            label="Cotización"
            description="Productos, listas de precios y cotizaciones"
            checked={canQuotes}
            onChange={setCanQuotes}
            disabled={isAdmin}
          />
          <PermissionSwitch
            label="Stock"
            description="Desperdicios, consumibles y activos del local"
            checked={canStock}
            onChange={setCanStock}
            disabled={isAdmin}
          />
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2">
        <div>
          <p className="text-sm font-medium text-neutral-800">
            {ENTITY_ENABLED_LABELS.enabled}
          </p>
          <p className="text-xs text-neutral-500">
            {user?.id === currentUserId
              ? "No podés deshabilitar tu propia cuenta"
              : "Los usuarios deshabilitados no pueden ingresar"}
          </p>
        </div>
        <Switch
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          disabled={user?.id === currentUserId}
        />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Guardando…" : "Guardar"}
        </Button>
      </div>
    </form>
  );
}
