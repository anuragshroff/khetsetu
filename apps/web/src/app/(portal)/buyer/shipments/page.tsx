import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { ShipmentsView } from "./shipments-view";

export const metadata = { title: "Shipments" };

export default function Page() {
  return <Suspense fallback={<Loading />}><ShipmentsView /></Suspense>;
}
