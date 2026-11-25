"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Bell, LayoutGrid, LogOut, Sunset, UserRound } from "lucide-react";
import { Logo, LogoMark } from "./logo";
import { adminNav, mainNav, tabNav, type NavItem } from "./nav";
import { useDemo } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Avatar } from "./ui/primitives";
import { Sheet } from "./ui/sheet";
import { ORG } from "@/lib/constants";
import { sunTimes, formatUtc } from "@/lib/sun";
import { formatTime, relativeDay, parseISO } from "@/lib/format";
import { byId } from "@/lib/selectors";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function SideLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "group flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors",
        active ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-text",
      )}
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} />
      {item.label}
    </Link>
  );
}

function ClockChip() {
  const now = useNow();
  if (!now) return <div className="h-9 w-56" />;
  const sun = sunTimes(now, ORG.lat, ORG.lon);
  const dark = now > sun.dusk || now < sun.dawn;
  return (
    <div className="hidden items-center gap-3 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs md:flex">
      <div className="tnum">
        <span className="font-semibold">{formatUtc(now)} UTC</span>
        <span className="text-muted"> · {formatTime(now)} LCL</span>
      </div>
      <span className="h-4 w-px bg-border" />
      <div className={clsx("tnum flex items-center gap-1.5", dark ? "text-warn" : "text-muted")} title="Bürgerliche Abenddämmerung in Egelsbach">
        <Sunset className="size-3.5" />
        {dark ? "Nacht" : `Dämmerung ${formatTime(sun.dusk)}`}
      </div>
    </div>
  );
}

function Notifications() {
  const { state, markNotificationsRead } = useDemo();
  const [open, setOpen] = useState(false);
  const unread = state?.notifications.filter((n) => !n.read).length ?? 0;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Benachrichtigungen${unread ? `, ${unread} ungelesen` : ""}`}
        className="relative inline-flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-text"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          markNotificationsRead();
        }}
        title="Benachrichtigungen"
      >
        <ul className="-mx-2 divide-y divide-border">
          {state?.notifications.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href ?? "#"}
                onClick={() => {
                  setOpen(false);
                  markNotificationsRead();
                }}
                className="flex items-start gap-3 rounded-xl px-2 py-3 hover:bg-surface-2"
              >
                <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-border" : "bg-accent")} />
                <span className="flex-1">
                  <span className="block text-[15px]">{n.text}</span>
                  <span className="text-xs text-muted">{relativeDay(parseISO(n.date))}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

function MoreSheet({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  const items = [...mainNav.slice(4), ...adminNav, { href: "/profil", label: "Mein Profil", icon: UserRound, description: "Lizenzen, Einstellungen" }];
  return (
    <Sheet open={open} onClose={onClose} title="Mehr">
      <div className="grid grid-cols-3 gap-2 pb-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={clsx(
                "flex flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-center text-[13px] font-medium",
                active ? "border-brand bg-brand-soft text-brand" : "border-border bg-surface-2/50 hover:bg-surface-2",
              )}
            >
              <Icon className="size-6" strokeWidth={1.8} />
              {item.label}
            </Link>
          );
        })}
      </div>
      <Link
        href="/"
        onClick={onClose}
        className="mt-2 flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-medium text-danger hover:bg-danger-soft"
      >
        <LogOut className="size-4" /> Abmelden
      </Link>
    </Sheet>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Lädt …">
      <div className="h-8 w-48 rounded-lg bg-surface-2" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-2xl bg-surface-2" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-surface-2" />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state } = useDemo();
  const [more, setMore] = useState(false);
  const me = state ? byId(state.people, state.meId) : undefined;
  const moreActive = ![...tabNav].some((t) => isActive(pathname, t.href));

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Sidebar (Desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/uebersicht" aria-label="Zur Übersicht">
            <Logo />
          </Link>
        </div>
        <div className="mx-3 mb-3 rounded-xl bg-surface-2 px-3 py-2.5">
          <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Flugschule</p>
          <p className="truncate text-sm font-semibold">{ORG.name}</p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Hauptnavigation">
          {mainNav.map((item) => (
            <SideLink key={item.href} item={item} pathname={pathname} />
          ))}
          <p className="px-3 pt-5 pb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">Flugschule</p>
          {adminNav.map((item) => (
            <SideLink key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
        <div className="border-t border-border p-3">
          <Link
            href="/profil"
            className={clsx(
              "flex items-center gap-3 rounded-xl p-2 hover:bg-surface-2",
              isActive(pathname, "/profil") && "bg-surface-2",
            )}
          >
            {me ? <Avatar first={me.firstName} last={me.lastName} hue={me.hue} size={36} /> : <span className="size-9 rounded-full bg-surface-2" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{me ? `${me.firstName} ${me.lastName}` : "…"}</span>
              <span className="block truncate text-xs text-muted">{me?.roles.join(" · ")}</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* Kopfzeile */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-bg/85 backdrop-blur-md supports-[backdrop-filter]:bg-bg/70">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:h-16 lg:px-8">
          <Link href="/uebersicht" className="flex items-center gap-2.5 lg:hidden" aria-label="Zur Übersicht">
            <LogoMark className="size-8" />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">
                FlightCenter<span className="text-accent">plus</span>
              </span>
              <span className="block text-[11px] text-muted">{ORG.name}</span>
            </span>
          </Link>
          <div className="flex-1" />
          <ClockChip />
          <Notifications />
          <Link href="/profil" className="rounded-full lg:hidden" aria-label="Mein Profil">
            {me ? <Avatar first={me.firstName} last={me.lastName} hue={me.hue} size={34} /> : <span className="block size-[34px] rounded-full bg-surface-2" />}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">{state ? children : <Skeleton />}</main>

      {/* Tab-Leiste (Mobil) */}
      <nav
        aria-label="Hauptnavigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {tabNav.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-brand" : "text-muted")}
              >
                <span className={clsx("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-brand-soft")}>
                  <Icon className="size-[21px]" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMore(true)}
            className={clsx("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", moreActive ? "text-brand" : "text-muted")}
          >
            <span className={clsx("flex h-7 w-12 items-center justify-center rounded-full", moreActive && "bg-brand-soft")}>
              <LayoutGrid className="size-[21px]" strokeWidth={moreActive ? 2.2 : 1.8} />
            </span>
            Mehr
          </button>
        </div>
      </nav>
      <MoreSheet open={more} onClose={() => setMore(false)} pathname={pathname} />
    </div>
  );
}
