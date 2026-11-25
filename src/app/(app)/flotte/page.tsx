import type { Metadata } from "next";
import { FleetView } from "./view";

export const metadata: Metadata = { title: "Flotte" };

export default function Page() {
  return <FleetView />;
}
