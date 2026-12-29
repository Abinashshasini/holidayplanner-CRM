"use client";

import { useRouter } from "next/navigation";
import { Form, TextField } from "@/components/form";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  async function login(data: FormData) {
    await api("/auth/login", {
      method: "POST",
      body: { email: data.get("email"), password: data.get("password") },
    });
    router.replace("/enquiries");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-lagoon-dark p-4">
      <div className="w-full max-w-sm rounded-xl border-t-4 border-marigold bg-white p-7">
        <h1 className="text-2xl font-bold tracking-tight">Holiday CRM</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Log in with the account your admin gave you.</p>
        <Form onSubmit={login} submitLabel="Log in">
          <TextField label="Email" name="email" type="email" autoComplete="username" required autoFocus />
          <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
        </Form>
      </div>
    </main>
  );
}
