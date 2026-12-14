import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { TransportView } from "./transport-view";

export const metadata = { title: "Transport quotes" };

export default function Page() {
  return <Suspense fallback={<Loading />}><TransportView /></Suspense>;
}
