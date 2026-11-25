import type { Metadata } from "next";
import { MaintenanceView } from "./view";

export const metadata: Metadata = { title: "Instandhaltung" };

export default function Page() {
  return <MaintenanceView />;
}
