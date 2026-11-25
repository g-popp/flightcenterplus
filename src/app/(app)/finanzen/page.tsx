import type { Metadata } from "next";
import { FinanceView } from "./view";

export const metadata: Metadata = { title: "Finanzen" };

export default function Page() {
  return <FinanceView />;
}
