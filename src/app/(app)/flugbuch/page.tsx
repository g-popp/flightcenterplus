import type { Metadata } from "next";
import { FlightlogView } from "./view";

export const metadata: Metadata = { title: "Flugbuch" };

export default function Page() {
  return <FlightlogView />;
}
