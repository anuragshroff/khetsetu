import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { NewRequirementView } from "./new-requirement-view";

export const metadata = { title: "Post requirement" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <NewRequirementView />
    </Suspense>
  );
}
