import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { OrdersView } from "./orders-view";

export const metadata = { title: "Orders" };

export default function Page() {
  return <Suspense fallback={<Loading />}><OrdersView /></Suspense>;
}
