import { Suspense } from "react";
import { Workspace } from "@/components/workspace/workspace";

export default function WorkspacePage() {
  // ?company=<id> はクライアント側で useSearchParams から読む
  return (
    <Suspense>
      <Workspace />
    </Suspense>
  );
}
