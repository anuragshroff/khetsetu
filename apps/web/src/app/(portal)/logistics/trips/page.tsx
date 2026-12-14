import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { TripsView } from "./trips-view";

export const metadata = { title: "Trips & delivery" };

export default function Page() {
  return <Suspense fallback={<Loading />}><TripsView /></Suspense>;
}
