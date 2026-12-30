"use client";

import { Headset, KeyRound, Plus, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { FormDialog } from "@/components/dialog";
import { Checkbox, FieldRow, SelectField, TextArea, TextField } from "@/components/form";
import { ActionsCell, ActiveBadge, Cell, DataView, EditButton, PageHeader, Table } from "@/components/list";
import { Tag } from "@/components/tag";
import { useUser } from "@/components/user-context";
import { api } from "@/lib/api";
import { isChecked, textOrNull } from "@/lib/form-data";
import type { User } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function UsersPage() {
  const me = useUser();
  const users = useApi<User[]>(me.isAdmin ? "/users" : null);
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const [resetting, setResetting] = useState<User | null>(null);

  const user = editing === "new" ? null : editing;
  const isSelf = user?.id === me.id;

  if (!me.isAdmin) return <PageHeader title="Users" description="Only an admin can open this page." />;

  async function save(data: FormData) {
    const details = {
      name: data.get("name"),
      email: data.get("email"),
      phone: data.get("phone"),
      address: textOrNull(data, "address"),
    };
    // Your own role and status cannot be changed, so they are not sent
    const access = { role: data.get("role"), isActive: isChecked(data, "isActive") };

    if (!user) {
      await api("/users", { method: "POST", body: { ...details, role: access.role, password: data.get("password") } });
    } else {
      await api(`/users/${user.id}`, { method: "PATCH", body: isSelf ? details : { ...details, ...access } });
    }
    setEditing(null);
    users.reload();
  }

  async function resetPassword(data: FormData) {
    await api(`/users/${resetting?.id}/reset-password`, { method: "POST", body: { newPassword: data.get("newPassword") } });
    setResetting(null);
  }

  return (
    <>
      <PageHeader title="Users" description="Switch someone off when they leave. They are logged out at once.">
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus aria-hidden className="size-4" /> Add user
        </Button>
      </PageHeader>

      <DataView state={users}>
        {(rows) => (
          <Table head={["Name", "Email", "Phone", "Role", "Status", ""]}>
            {rows.map((row) => (
              <tr key={row.id}>
                <Cell>
                  <div className="flex items-center gap-3 font-medium whitespace-nowrap">
                    <Avatar name={row.name} size="size-10 text-sm" />
                    <span>
                      {row.name} {row.id === me.id && <span className="font-normal text-muted">(you)</span>}
                    </span>
                  </div>
                </Cell>
                <Cell>{row.email}</Cell>
                <Cell>{row.phone}</Cell>
                <Cell>
                  <Tag color={row.role === "admin" ? "ink" : "mist"} icon={row.role === "admin" ? ShieldCheck : Headset}>
                    {row.role === "admin" ? "Admin" : "Sales"}
                  </Tag>
                </Cell>
                <Cell>
                  <ActiveBadge isActive={row.isActive} />
                </Cell>
                <ActionsCell>
                  <EditButton name={row.name} onClick={() => setEditing(row)} />
                  {/* Your own password is changed on the Password page */}
                  {row.id !== me.id && (
                    <Button onClick={() => setResetting(row)} className="min-h-10! px-4!">
                      <KeyRound aria-hidden className="size-4" /> Reset password
                    </Button>
                  )}
                </ActionsCell>
              </tr>
            ))}
          </Table>
        )}
      </DataView>

      {editing && (
        <FormDialog title={user ? "Change user" : "Add user"} submitLabel="Save" onSubmit={save} onClose={() => setEditing(null)}>
          <FieldRow>
            <TextField label="Name" name="name" defaultValue={user?.name} required />
            <TextField label="Phone" name="phone" type="tel" defaultValue={user?.phone} hint="Shown on quotes" required />
          </FieldRow>
          <TextField label="Email" name="email" type="email" autoComplete="off" defaultValue={user?.email} hint="Used to log in" required />
          {!user && (
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              hint="At least 10 characters"
              required
            />
          )}
          <SelectField
            label="Role"
            name="role"
            defaultValue={user?.role ?? "sales"}
            disabled={isSelf}
            hint={isSelf ? "You cannot change your own role" : "An admin can change prices and users"}
          >
            <option value="sales">Sales</option>
            <option value="admin">Admin</option>
          </SelectField>
          <TextArea label="Address" name="address" defaultValue={user?.address ?? ""} />
          {user && !isSelf && <Checkbox label="Can log in" name="isActive" defaultChecked={user.isActive} />}
        </FormDialog>
      )}
      {resetting && (
        <FormDialog
          title={`New password for ${resetting.name}`}
          submitLabel="Reset password"
          onSubmit={resetPassword}
          onClose={() => setResetting(null)}
        >
          <TextField
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            hint="At least 10 characters. They are logged out everywhere."
            required
          />
        </FormDialog>
      )}
    </>
  );
}
