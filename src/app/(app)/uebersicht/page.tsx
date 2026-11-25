import type { Metadata } from "next";
import { DashboardView } from "./view";

export const metadata: Metadata = { title: "Übersicht" };

export default function Page() {
  return <DashboardView />;
}
