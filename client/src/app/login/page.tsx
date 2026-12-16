"use client";

// Sign In & Customer Registration page (/login).
// Redirects admins straight to /admin and customers to the storefront.

import { AlertCircle, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";

export default function LoginPage() {
  const router = useRouter();
  const { login, register, loading } = useAuthStore();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const user =
        mode === "login"
          ? await login(email, password)
          : await register(name, email, password);
      router.push(user.role === "ADMIN" ? "/admin" : "/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="vision-glass rounded-[2rem] p-7 sm:p-9">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400 ring-1 ring-blue-400/30">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="mt-5 text-2xl font-black tracking-tight text-white">
          {mode === "login" ? "Sign in to SynlonTek" : "Create Account"}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Secured with HttpOnly JWT sessions &amp; bcrypt encryption.
        </p>

        <div className="mt-6 flex rounded-full bg-white/5 p-1 text-xs font-bold ring-1 ring-white/10">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 rounded-full py-2.5 transition-all ${
              mode === "login" ? "bg-blue-500 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 rounded-full py-2.5 transition-all ${
              mode === "register" ? "bg-blue-500 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-300 ring-1 ring-rose-500/30">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold text-slate-300">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="vision-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="vision-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="vision-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="vision-btn-primary mt-2 w-full rounded-full py-3.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? "Authenticating..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}