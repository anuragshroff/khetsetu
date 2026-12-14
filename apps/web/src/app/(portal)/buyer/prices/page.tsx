import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { PricesView } from "./prices-view";

export const metadata = { title: "Market prices" };

export default function Page() {
  return <Suspense fallback={<Loading />}><PricesView /></Suspense>;
}
