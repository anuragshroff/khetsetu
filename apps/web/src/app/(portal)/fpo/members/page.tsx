import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { MembersView } from "./members-view";

export const metadata = { title: "Members & forecasts" };

export default function Page() {
  return <Suspense fallback={<Loading />}><MembersView /></Suspense>;
}
