import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { AgreementsView } from "./agreements-view";

export const metadata = { title: "Agreements" };

export default function Page() {
  return <Suspense fallback={<Loading />}><AgreementsView /></Suspense>;
}
