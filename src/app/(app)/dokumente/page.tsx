import type { Metadata } from "next";
import { DocumentsView } from "./view";

export const metadata: Metadata = { title: "Dokumente" };

export default function Page() {
  return <DocumentsView />;
}
