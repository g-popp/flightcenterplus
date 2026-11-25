import type { Metadata } from "next";
import { EventsView } from "./view";

export const metadata: Metadata = { title: "Termine" };

export default function Page() {
  return <EventsView />;
}
