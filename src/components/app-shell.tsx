"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { Bell, ChevronRight, Menu, UserRound } from "lucide-react";
import { Logo } from "./logo";
import { adminNav, mainNav, tabNav, type NavItem } from "./nav";
import { useDemo } from "@/lib/store";
import { useNow } from "@/lib/hooks";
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
        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
        active ? "bg-white/12 font-medium text-white" : "text-nav-text hover:bg-white/6 hover:text-white",
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.75} />
      {item.label}
    </Link>
  );
}

/** Uhrzeit und Dämmerung wie in der bisherigen Kopfzeile. */
function Clock() {
  const now = useNow();
  if (!now) return null;
  const sun = sunTimes(now, ORG.lat, ORG.lon);
  return (
    <dl className="tnum hidden items-center gap-x-5 text-xs text-muted md:flex">
      <div className="flex gap-1.5">
        <dt>Uhrzeit</dt>
        <dd className="font-medium text-text">
          {formatTime(now)} LCL · {formatUtc(now)} UTC
        </dd>
      </div>
      <div className="flex gap-1.5">
        <dt>Dämmerung</dt>
        <dd className="font-medium text-text">
          {formatTime(sun.dawn)} – {formatTime(sun.dusk)}
        </dd>
      </div>
    </dl>
  );
}

function Notifications({ onDark }: { onDark?: boolean }) {
  const { state, markNotificationsRead } = useDemo();
  const [open, setOpen] = useState(false);
  const unread = state?.notifications.filter((n) => !n.read).length ?? 0;
  const close = () => {
    setOpen(false);
    markNotificationsRead();
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Benachrichtigungen${unread ? `, ${unread} ungelesen` : ""}`}
        className={clsx(
          "relative inline-flex size-9 items-center justify-center rounded-md",
          onDark ? "text-white/85 hover:bg-white/10" : "text-muted hover:bg-surface-2 hover:text-text",
        )}
      >
        <Bell className="size-[18px]" strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-danger px-0.5 text-[10px] leading-none font-semibold text-white dark:text-[#12161b]">
            {unread}
          </span>
        )}
      </button>
      <Sheet open={open} onClose={close} title="Benachrichtigungen">
        <ul className="-mx-5 divide-y divide-border border-t border-border sm:-mx-6">
          {state?.notifications.map((n) => (
            <li key={n.id}>
              <Link href={n.href ?? "#"} onClick={close} className="flex items-start gap-3 px-5 py-3 hover:bg-surface-2 sm:px-6">
                <span className={clsx("mt-1.5 size-1.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-link")} />
                <span className="flex-1">
                  <span className={clsx("block text-sm", !n.read && "font-medium")}>{n.text}</span>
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
  const groups: { title: string; items: NavItem[] }[] = [
    { title: "Mein Bereich", items: [...mainNav.slice(4), { href: "/profil", label: "Mein Profil", icon: UserRound }] },
    { title: ORG.name, items: adminNav },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Menü">
      <div className="-mx-5 sm:-mx-6">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="border-y border-border bg-surface-2 px-5 py-1.5 text-xs font-medium text-muted">{g.title}</p>
            <ul className="divide-y divide-border">
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link href={item.href} onClick={onClose} className={clsx("flex h-12 items-center gap-3 px-5 text-[15px]", active && "font-medium text-brand")}>
                      <Icon className="size-[18px] text-muted" strokeWidth={1.75} />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight className="size-4 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <div className="border-t border-border px-5 py-3">
          <Link href="/" onClick={onClose} className="text-sm font-medium text-danger">
            Abmelden
          </Link>
        </div>
      </div>
    </Sheet>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4" aria-label="Lädt …">
      <div className="h-7 w-40 rounded-sm bg-surface-2" />
      <div className="h-40 rounded-md border border-border bg-surface" />
      <div className="h-64 rounded-md border border-border bg-surface" />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state } = useDemo();
  const [more, setMore] = useState(false);
  const me = state ? byId(state.people, state.meId) : undefined;
  const moreActive = !tabNav.some((t) => isActive(pathname, t.href));

  return (
    <div className="min-h-dvh lg:pl-60">
      {/* Seitenleiste (Desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-nav lg:flex">
        <div className="px-5 pt-5 pb-4">
          <Link href="/uebersicht" aria-label="Zur Übersicht">
            <Logo onDark />
          </Link>
          <p className="mt-1.5 text-xs text-nav-text">{ORG.name}</p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5" aria-label="Hauptnavigation">
          {mainNav.map((item) => (
            <SideLink key={item.href} item={item} pathname={pathname} />
          ))}
          <p className="px-2.5 pt-5 pb-1 text-xs text-nav-text/70">Flugschule</p>
          {adminNav.map((item) => (
            <SideLink key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
        <div className="border-t border-white/10 p-2.5">
          <Link href="/profil" className={clsx("block rounded-md px-2.5 py-2 hover:bg-white/6", isActive(pathname, "/profil") && "bg-white/12")}>
            <span className="block truncate text-sm font-medium text-white">{me ? `${me.firstName} ${me.lastName}` : " "}</span>
            <span className="block truncate text-xs text-nav-text">{me?.roles.join(", ")}</span>
          </Link>
          <Link href="/" className="block rounded-md px-2.5 py-1.5 text-xs text-nav-text hover:text-white">
            Abmelden
          </Link>
        </div>
      </aside>

      {/* Kopfzeile mobil */}
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between bg-nav px-4 lg:hidden">
        <Link href="/uebersicht" aria-label="Zur Übersicht">
          <Logo onDark className="text-[15px]" />
        </Link>
        <div className="flex items-center gap-1">
          <Notifications onDark />
          <Link
            href="/profil"
            aria-label="Mein Profil"
            className="inline-flex size-8 items-center justify-center rounded-full bg-white/15 text-xs font-medium text-white"
          >
            {me ? `${me.firstName[0]}${me.lastName[0]}` : ""}
          </Link>
        </div>
      </header>

      {/* Kopfzeile Desktop */}
      <header className="sticky top-0 z-20 hidden h-12 items-center justify-end gap-4 border-b border-border bg-surface px-8 lg:flex">
        <Clock />
        <Notifications />
      </header>

      <main className="mx-auto max-w-[1200px] px-4 pt-4 pb-24 sm:px-6 lg:px-8 lg:pt-6 lg:pb-10">{state ? children : <Skeleton />}</main>

      {/* Tab-Leiste (mobil) */}
      <nav aria-label="Hauptnavigation" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {tabNav.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "-mt-px flex h-14 flex-col items-center justify-center gap-1 border-t-2 text-[11px]",
                  active ? "border-brand font-medium text-brand" : "border-transparent text-muted",
                )}
              >
                <Icon className="size-5" strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMore(true)}
            className={clsx(
              "-mt-px flex h-14 flex-col items-center justify-center gap-1 border-t-2 text-[11px]",
              moreActive ? "border-brand font-medium text-brand" : "border-transparent text-muted",
            )}
          >
            <Menu className="size-5" strokeWidth={1.75} />
            Menü
          </button>
        </div>
      </nav>
      <MoreSheet open={more} onClose={() => setMore(false)} pathname={pathname} />
    </div>
  );
}
