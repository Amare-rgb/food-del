"use client";

import Image from "next/image";
import type { FormEvent } from "react";
import logo from "@/app/public/logo.jpeg";
import { ErrorBanner, Field, inputClass } from "./admin-ui";

type Props = {
  error: string;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function AdminLogin({ error, busy, onSubmit }: Props) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950">
      <main className="grid flex-1 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center overflow-hidden rounded-2xl bg-white p-1">
              <Image src={logo} alt="Food Delivery logo" width={44} height={44} priority />
            </div>
            <span className="text-lg font-bold tracking-tight">Food Delivery</span>
          </div>
          <div className="max-w-xl">
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em]">Administration</span>
            <h1 className="mt-6 text-5xl font-bold leading-tight">One place to keep every order moving.</h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-emerald-50/80">Manage the catalog, sellers, users, and orders from the same API used by the mobile app.</p>
          </div>
          <p className="text-sm text-emerald-50/60">Secure admin access · Shared live data</p>
        </section>
        <section className="flex items-center justify-center px-5 py-12">
          <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl sm:p-10">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand-600">Admin Portal</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Sign in</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Use your existing admin account. Access is confirmed by the backend role.</p>
            {error && <ErrorBanner message={error} />}
            <div className="mt-7 space-y-5">
              <Field label="Email"><input className={inputClass} name="email" type="email" autoComplete="username" required /></Field>
              <Field label="Password"><input className={inputClass} name="password" type="password" autoComplete="current-password" required /></Field>
            </div>
            <button type="submit" disabled={busy} className="mt-7 w-full rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-brand-700">
              {busy ? "Signing in…" : "Sign in to dashboard"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}