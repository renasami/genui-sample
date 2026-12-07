import { Suspense } from "react";
import { FullPageChat } from "@/components/fullpage/full-page-chat";

export default function ChatPage() {
  // ?scenario=<id> / ?q=<質問> はクライアント側で useSearchParams から読む
  return (
    <Suspense>
      <FullPageChat />
    </Suspense>
  );
}
