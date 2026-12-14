import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { FindProduceView } from "./find-produce-view";

export const metadata = { title: "Find produce" };

export default function Page() {
  return <Suspense fallback={<Loading />}><FindProduceView /></Suspense>;
}
