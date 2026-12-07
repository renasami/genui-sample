"use client";

import { useRouter } from "next/navigation";
import { SampleCards } from "@/components/chat/sample-list";

export function LandingSamples() {
  const router = useRouter();
  return <SampleCards columns={3} onPick={(s) => router.push(`/chat?scenario=${s.id}`)} />;
}
