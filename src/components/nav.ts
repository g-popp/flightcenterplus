import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  FileText,
  GraduationCap,
  House,
  Plane,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
}

export const mainNav: NavItem[] = [
  { href: "/uebersicht", label: "Übersicht", icon: House, description: "Dein Tag auf einen Blick" },
  { href: "/reservierung", label: "Reservierung", icon: CalendarDays, description: "Flugzeuge buchen" },
  { href: "/flugbuch", label: "Flugbuch", icon: BookOpen, description: "Flüge erfassen & auswerten" },
  { href: "/flotte", label: "Flotte", icon: Plane, description: "Flugzeuge, Status, Mängel" },
  { href: "/ausbildung", label: "Ausbildung", icon: GraduationCap, description: "Lehrplan & Fortschritt" },
  { href: "/finanzen", label: "Finanzen", icon: Wallet, description: "Konto & Abrechnung" },
  { href: "/termine", label: "Termine", icon: CalendarRange, description: "Theorie, Dienste, Events" },
];

export const adminNav: NavItem[] = [
  { href: "/personen", label: "Personen", icon: Users, description: "Mitglieder & Lizenzen" },
  { href: "/instandhaltung", label: "Instandhaltung", icon: Wrench, description: "Wartung & Mängelbuch" },
  { href: "/dokumente", label: "Dokumente", icon: FileText, description: "Handbücher, Checklisten" },
];

/** Die vier wichtigsten Ziele für die mobile Tab-Leiste; Rest unter „Mehr“. */
export const tabNav = mainNav.slice(0, 4);
