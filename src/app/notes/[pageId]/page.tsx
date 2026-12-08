import { Suspense } from "react";
import { NotesApp } from "@/components/notes/notes-app";

/** ページは localStorage に保存されているため、描画はすべてクライアントで行う */
export default function NotePage() {
  return (
    <Suspense>
      <NotesApp />
    </Suspense>
  );
}
