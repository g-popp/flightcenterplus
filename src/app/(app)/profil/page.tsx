import type { Metadata } from "next";
import { ProfileView } from "./view";

export const metadata: Metadata = { title: "Mein Profil" };

export default function Page() {
  return <ProfileView />;
}
