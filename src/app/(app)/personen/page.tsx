import type { Metadata } from "next";
import { PeopleView } from "./view";

export const metadata: Metadata = { title: "Personen" };

export default function Page() {
  return <PeopleView />;
}
