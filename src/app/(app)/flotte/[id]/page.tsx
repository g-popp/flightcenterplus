import type { Metadata } from "next";
import { fleet } from "@/lib/seed";
import { AircraftView } from "./view";

export function generateStaticParams() {
  return fleet.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/flotte/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: decodeURIComponent(id) };
}

export default async function Page({ params }: PageProps<"/flotte/[id]">) {
  const { id } = await params;
  return <AircraftView id={decodeURIComponent(id)} />;
}
