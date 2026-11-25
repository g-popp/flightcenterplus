import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";
import { CalendarCheck, GraduationCap, Smartphone, Wallet } from "lucide-react";

export const metadata: Metadata = { title: "Anmelden" };

const features = [
  { icon: CalendarCheck, title: "In Sekunden buchen", text: "Freie Zeiten sehen, antippen, fertig – mit Live-Prüfung." },
  { icon: GraduationCap, title: "Ausbildung im Blick", text: "Lehrplan, Theorie und Mindeststunden auf einen Blick." },
  { icon: Wallet, title: "Kosten transparent", text: "Kontostand, Rechnungen und Flugkosten ohne Suchen." },
  { icon: Smartphone, title: "Für das Smartphone gemacht", text: "Am Flugplatz genauso gut wie am Schreibtisch." },
];

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[#0d2240] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(1200px 600px at 10% 110%, rgba(242,107,29,0.35), transparent 60%), radial-gradient(900px 500px at 100% 0%, rgba(91,156,240,0.45), transparent 60%), linear-gradient(160deg, #0d2240 0%, #163a68 55%, #1f4f8b 100%)",
          }}
        />
        <svg aria-hidden viewBox="0 0 800 400" className="absolute right-[-60px] bottom-24 w-[110%] opacity-15">
          <path d="M0 330 C 200 300, 360 120, 800 60" stroke="white" strokeWidth="2" fill="none" strokeDasharray="6 10" />
        </svg>
        <div className="relative">
          <span className="inline-flex items-center gap-2.5">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                <path d="M21.5 15.2v-1.7L13.6 8.6V3.9a1.6 1.6 0 1 0-3.2 0v4.7l-7.9 4.9v1.7l7.9-2.4v4.5l-2.1 1.6v1.3l3.7-1.1 3.7 1.1v-1.3l-2.1-1.6v-4.5z" />
              </svg>
            </span>
            <span className="text-lg font-semibold tracking-tight">
              FlightCenter<span className="text-[#ff9a5c]">plus</span>
            </span>
          </span>
        </div>
        <div className="relative max-w-lg">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight">
            Deine Flugschule.
            <br />
            Klar und einfach.
          </h1>
          <p className="mt-4 text-lg text-white/75">Reservieren, Flüge erfassen, Ausbildung verfolgen – alles an einem Ort.</p>
          <ul className="mt-10 grid grid-cols-2 gap-5">
            {features.map((f) => (
              <li key={f.title} className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10 backdrop-blur-sm">
                <f.icon className="size-5 text-[#ff9a5c]" />
                <p className="mt-3 font-medium">{f.title}</p>
                <p className="mt-1 text-sm text-white/65">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/50">Demo-Version · Design-Entwurf für die Motorflugschule Egelsbach</p>
      </section>

      <section className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Willkommen zurück</h2>
          <p className="mt-1.5 text-muted">Melde dich mit deinem FlightCenterPlus-Zugang an.</p>
          <LoginForm />
        </div>
      </section>
    </div>
  );
}
