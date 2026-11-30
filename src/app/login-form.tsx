"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input, linkClass } from "@/components/ui/primitives";

export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState("max.mustermann@example.de");
  const [pw, setPw] = useState("demo1234");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Demo: keine echte Anmeldung, direkt in den Mitgliederbereich.
    setTimeout(() => router.push("/uebersicht"), 300);
  };

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <Field label="Benutzer oder E-Mail">
        <Input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" inputMode="email" required />
      </Field>
      <Field label="Passwort">
        <div className="relative">
          <Input type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" className="pr-24" required />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-link">
            {show ? "Verbergen" : "Anzeigen"}
          </button>
        </div>
      </Field>
      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" defaultChecked className="size-4 accent-[var(--brand)]" /> Angemeldet bleiben
        </label>
        <a href="#" className={linkClass}>
          Passwort vergessen?
        </a>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? "Anmeldung läuft …" : "Anmelden"}
      </Button>
      <p className="border-t border-border pt-3 text-xs text-muted">Die Zugangsdaten der Demo sind bereits eingetragen.</p>
    </form>
  );
}
