import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { MatchesView } from "./matches-view";

export const metadata = { title: "Matches & pooling" };

export default function Page() {
  return <Suspense fallback={<Loading />}><MatchesView /></Suspense>;
}
