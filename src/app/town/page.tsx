// Prototipo del rediseño. No está enlazado desde el sitio ni se indexa.
import type { Metadata } from "next";
import Town from "@/components/town/Town";

export const metadata: Metadata = { title: "Marcos Zamora — Town (prototype)", robots: { index: false, follow: false } };

export default function TownPage(): React.ReactElement {
  return <Town />;
}
