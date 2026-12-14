import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { LoadBoardView } from "./load-board-view";

export const metadata = { title: "Load board" };

export default function Page() {
  return <Suspense fallback={<Loading />}><LoadBoardView /></Suspense>;
}
