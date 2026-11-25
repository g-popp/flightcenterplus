import type { Metadata } from "next";
import { TrainingView } from "./view";

export const metadata: Metadata = { title: "Ausbildung" };

export default function Page() {
  return <TrainingView />;
}
