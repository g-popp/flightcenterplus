import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Anmelden" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-12 items-center bg-nav px-4 sm:px-8">
        <Logo onDark />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-10 pb-10 sm:pt-20">
        <div className="w-full max-w-sm">
          <div className="rounded-md border border-border bg-surface p-5 sm:p-6">
            <h1 className="text-lg font-semibold">Anmeldung</h1>
            <p className="mt-1 text-sm text-muted">Mitgliederbereich der Motorflugschule Egelsbach</p>
            <LoginForm />
          </div>
          <p className="mt-4 text-center text-xs text-muted">
            Demo-Version. Es werden keine echten Daten übertragen.
          </p>
        </div>
      </main>
      <footer className="border-t border-border px-4 py-3 text-xs text-muted sm:px-8">
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>Impressum</li>
          <li>Datenschutz</li>
          <li>Kontakt</li>
          <li>Öffentlicher Terminkalender</li>
        </ul>
      </footer>
    </div>
  );
}
