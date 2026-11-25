import type { Metadata } from "next";
import { ReservationsView } from "./view";

export const metadata: Metadata = { title: "Reservierung" };

export default function Page() {
  return <ReservationsView />;
}
