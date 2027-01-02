"use client";

import { useRouter } from "next/navigation";
import { Form, PasswordField, TextField } from "@/components/form";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  async function login(data: FormData) {
    await api("/auth/login", {
      method: "POST",
      body: { email: data.get("email"), password: data.get("password") },
    });
    router.replace("/home");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ink p-4">
      <div className="w-full max-w-md rounded-box bg-white p-7 shadow-menu sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element -- an SVG needs no resizing */}
        <img src="/logo.svg" alt="Holiday Planner" width={170} height={54} />
        <h1 className="mt-10 text-3xl leading-none">Welcome back</h1>
        <p className="mt-3 mb-8 text-sm text-muted">Log in with the account your admin gave you.</p>
        <Form onSubmit={login} submitLabel="Log in" footer="wide">
          <TextField label="Email" name="email" type="email" autoComplete="username" required autoFocus />
          <PasswordField label="Password" name="password" autoComplete="current-password" required />
        </Form>
      </div>
    </main>
  );
}
