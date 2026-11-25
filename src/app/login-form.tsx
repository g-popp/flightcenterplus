"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { Button, Field, Input } from "@/components/ui/primitives";

export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState("max.mustermann@example.de");
  const [pw, setPw] = useState("demo1234");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Demo: keine echte Anmeldung – direkt in den Mitgliederbereich.
    setTimeout(() => router.push("/uebersicht"), 450);
  };

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <Field label="Benutzer oder E-Mail">
        <Input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" inputMode="email" required />
      </Field>
      <Field label="Passwort">
        <div className="relative">
          <Input
            type={show ? "text" : "password"}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="current-password"
            className="pr-11"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Passwort verbergen" : "Passwort anzeigen"}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-text"
          >
            {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        </div>
      </Field>
      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" defaultChecked className="size-4 rounded accent-[var(--brand)]" /> Angemeldet bleiben
        </label>
        <a href="#" className="font-medium text-brand hover:underline">
          Passwort vergessen?
        </a>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="size-5 animate-spin" /> : null}
        Anmelden
      </Button>
      <div className="relative py-2 text-center text-xs text-muted">
        <span className="relative z-10 bg-bg px-2">oder</span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
      </div>
      <Button variant="secondary" size="lg" className="w-full" onClick={submit as never}>
        <KeyRound className="size-[18px]" /> Mit Passkey anmelden
      </Button>
      <p className="rounded-xl bg-info-soft px-3 py-2.5 text-sm text-info">
        Demo: Die Zugangsdaten sind vorausgefüllt – einfach auf „Anmelden“ tippen.
      </p>
    </form>
  );
}
