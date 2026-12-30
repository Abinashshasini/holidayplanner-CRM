"use client";

import { Form, TextField } from "@/components/form";
import { PageHeader } from "@/components/list";
import { api, goToLogin } from "@/lib/api";

export default function AccountPage() {
  async function changePassword(data: FormData) {
    await api("/auth/change-password", {
      method: "POST",
      body: { currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword") },
    });
    goToLogin(); // the API has logged out every device
  }

  return (
    <>
      <PageHeader title="Change password" description="You will be logged out on every device and log in again with the new password." />
      <div className="max-w-md rounded-box border border-line bg-white p-5">
        <Form onSubmit={changePassword} submitLabel="Change password">
          <TextField label="Current password" name="currentPassword" type="password" autoComplete="current-password" required />
          <TextField
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            hint="At least 10 characters"
            required
          />
        </Form>
      </div>
    </>
  );
}
